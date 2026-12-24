// Shared HDR post-processing for the GPU sims: draw the scene (additively) into `post.view`, then call
// `post.resolve(...)` to add bloom, tonemap, and write to the canvas.
//
//   const post = new PostFX(device, format);
//   stage.onResize(() => post.resize(stage.canvas.width, stage.canvas.height));
//   … render pass into post.view (format PostFX.HDR) …
//   post.resolve(enc, ctx.getCurrentTexture().createView(), { exposure: 1.4, bloom: 0.5, bg: [0.05, 0.05, 0.08] });
//
// Bloom is a pyramid of half-size copies blurred on the way down and up (dual filtering), so a wide, smooth
// glow costs about as much as reading every pixel twice. Real cameras and eyes scatter light the same way; it
// is what tells a viewer that a white pixel is bright rather than merely white.

const WGSL = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;

struct VO { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> VO {
  let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VO;
  o.p = vec4f(q * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2f(q.x, 1.0 - q.y);
  return o;
}
fn tap(uv: vec2f) -> vec3f { return min(textureSampleLevel(src, smp, uv, 0.0).rgb, vec3f(200.0)); }

@fragment fn down(i: VO) -> @location(0) vec4f {
  let h = 1.0 / vec2f(textureDimensions(src));
  let c = tap(i.uv) * 4.0 + tap(i.uv - h) + tap(i.uv + h) + tap(i.uv + vec2f(h.x, -h.y)) + tap(i.uv + vec2f(-h.x, h.y));
  return vec4f(c / 8.0, 1.0);
}
@fragment fn up(i: VO) -> @location(0) vec4f {
  let h = 0.5 / vec2f(textureDimensions(src));
  var c = tap(i.uv + vec2f(-2.0, 0.0) * h) + tap(i.uv + vec2f(2.0, 0.0) * h) + tap(i.uv + vec2f(0.0, -2.0) * h) + tap(i.uv + vec2f(0.0, 2.0) * h);
  c += 2.0 * (tap(i.uv + vec2f(-1.0, 1.0) * h) + tap(i.uv + h) + tap(i.uv + vec2f(1.0, -1.0) * h) + tap(i.uv - h));
  return vec4f(c / 12.0, 1.0);
}

struct Look { a: vec4f, bg: vec4f }; // a: exposure, bloom, output exponent, vignette
@group(0) @binding(2) var bloomTex: texture_2d<f32>;
@group(0) @binding(3) var<uniform> L: Look;

@fragment fn tone(i: VO) -> @location(0) vec4f {
  let sharp = textureLoad(src, vec2i(i.p.xy), 0).rgb;
  let glow = textureSampleLevel(bloomTex, smp, i.uv, 0.0).rgb;
  let x = max(sharp + glow * L.a.y, vec3f(0.0)) * L.a.x;
  var m = vec3f(1.0) - exp(-x);
  // The brightest cores drift towards white instead of clipping to a pure hue.
  let l = dot(m, vec3f(0.2126, 0.7152, 0.0722));
  m = mix(m, vec3f(l), smoothstep(0.7, 1.0, l) * 0.5);
  var c = L.bg.rgb + pow(m, vec3f(L.a.z)) * (1.0 - L.bg.rgb);
  let q = i.uv - 0.5;
  c *= 1.0 - L.a.w * dot(q, q);
  // Dither: 8-bit output would otherwise show bands in the wide, dark gradients of the glow.
  let n = fract(52.9829189 * fract(dot(i.p.xy, vec2f(0.06711056, 0.00583715))));
  return vec4f(c + (n - 0.5) / 255.0, 1.0);
}
`;

export interface PostLook {
  exposure?: number;
  /** How much of the blurred light is added back (0 = none, 0.5 = strong). */
  bloom?: number;
  /** Exponent of the display encoding: 1/2.2 for scenes lit in linear light (default), 1 for scenes tuned by eye. */
  gamma?: number;
  /** Colour of empty space, as displayed. */
  bg?: ArrayLike<number>;
  /** Darkening of the corners. */
  vignette?: number;
}

const LEVELS = 6;

export class PostFX {
  static readonly HDR: GPUTextureFormat = 'rgba16float';
  width = 0;
  height = 0;
  /** Render the scene here. */
  view!: GPUTextureView;
  private hdr: GPUTexture | null = null;
  private pyramid: GPUTexture | null = null;
  private mips: GPUTextureView[] = [];
  private downBG: GPUBindGroup[] = [];
  private upBG: GPUBindGroup[] = [];
  private toneBG!: GPUBindGroup;
  private down: GPURenderPipeline;
  private up: GPURenderPipeline;
  private tone: GPURenderPipeline;
  private smp: GPUSampler;
  private ubo: GPUBuffer;
  private data = new Float32Array(8);

  constructor(private device: GPUDevice, format: GPUTextureFormat) {
    const module = device.createShaderModule({ code: WGSL, label: 'post' });
    const pipe = (entryPoint: string, target: GPUColorTargetState) =>
      device.createRenderPipeline({ label: `post-${entryPoint}`, layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint, targets: [target] } });
    const add: GPUBlendComponent = { srcFactor: 'one', dstFactor: 'one' };
    this.down = pipe('down', { format: PostFX.HDR });
    this.up = pipe('up', { format: PostFX.HDR, blend: { color: add, alpha: add } });
    this.tone = pipe('tone', { format });
    this.smp = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.ubo = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  }

  resize(w: number, h: number) {
    w = Math.max(1, w); h = Math.max(1, h);
    if (w === this.width && h === this.height) return;
    this.width = w; this.height = h;
    this.hdr?.destroy();
    this.pyramid?.destroy();
    const d = this.device;
    const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
    this.hdr = d.createTexture({ size: [w, h], format: PostFX.HDR, usage });
    this.view = this.hdr.createView();
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    const n = Math.max(1, Math.min(LEVELS, Math.floor(Math.log2(Math.min(hw, hh))) - 1));
    this.pyramid = d.createTexture({ size: [hw, hh], mipLevelCount: n, format: PostFX.HDR, usage });
    this.mips = Array.from({ length: n }, (_, k) => this.pyramid!.createView({ baseMipLevel: k, mipLevelCount: 1 }));
    const bg = (p: GPURenderPipeline, v: GPUTextureView) =>
      d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: v }, { binding: 1, resource: this.smp }] });
    this.downBG = this.mips.map((_, k) => bg(this.down, k ? this.mips[k - 1] : this.view));
    this.upBG = this.mips.slice(1).map((v) => bg(this.up, v));
    this.toneBG = d.createBindGroup({
      layout: this.tone.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: this.view }, { binding: 1, resource: this.smp }, { binding: 2, resource: this.mips[0] }, { binding: 3, resource: { buffer: this.ubo } }],
    });
  }

  private pass(enc: GPUCommandEncoder, view: GPUTextureView, loadOp: GPULoadOp, p: GPURenderPipeline, bg: GPUBindGroup) {
    const rp = enc.beginRenderPass({ colorAttachments: [{ view, loadOp, storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
    rp.setPipeline(p);
    rp.setBindGroup(0, bg);
    rp.draw(3);
    rp.end();
  }

  /** Add bloom, tonemap, and write to `target` (the canvas). */
  resolve(enc: GPUCommandEncoder, target: GPUTextureView, o: PostLook = {}) {
    const bloom = o.bloom ?? 0.35, n = this.mips.length, bg = o.bg;
    this.data.set([o.exposure ?? 1, bloom / n, o.gamma ?? 1 / 2.2, o.vignette ?? 0, bg ? bg[0] : 0, bg ? bg[1] : 0, bg ? bg[2] : 0, 0]);
    this.device.queue.writeBuffer(this.ubo, 0, this.data);
    if (bloom > 0) {
      for (let k = 0; k < n; k++) this.pass(enc, this.mips[k], 'clear', this.down, this.downBG[k]);
      for (let k = n - 2; k >= 0; k--) this.pass(enc, this.mips[k], 'load', this.up, this.upBG[k]);
    }
    this.pass(enc, target, 'clear', this.tone, this.toneBG);
  }

  destroy() {
    this.hdr?.destroy();
    this.pyramid?.destroy();
    this.ubo.destroy();
  }
}
