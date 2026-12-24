/**
 * The surface V(|φ|) of the Mexican hat, shaded per pixel with WebGL2 into an offscreen canvas that the widget copies
 * into its 2D canvas. The projection is the one of `view3d.ts`. The constructor throws where WebGL2 is not available;
 * the widget then paints the coarser mesh of `polarMesh`.
 */
import type { RGB } from './canvas';

export interface HatView {
  az: number;
  el: number;
  /** CSS pixels per world unit, and the position of the world's origin in CSS pixels. */
  sc: number;
  ox: number;
  oy: number;
}

const VS = `#version 300 es
layout(location=0) in vec2 aRT;
uniform vec2 uAz, uEl, uSize, uO; uniform float uSc, uS, uH, uR, uSpan;
out vec3 vPos; out vec3 vN; out vec2 vRT;
void main() {
  float r = aRT.x * uR, r2 = r * r;
  vec2 d = vec2(cos(aRT.y), sin(aRT.y));
  float z = uH * (0.25 * r2 * r2 - 0.5 * uS * r2);
  float slope = uH * (r2 * r - uS * r);
  vPos = vec3(r * d, z);
  vN = normalize(vec3(-slope * d, 1.0));
  vRT = vec2(r, aRT.y);
  float xr = vPos.x * uAz.x - vPos.y * uAz.y, yr = vPos.x * uAz.y + vPos.y * uAz.x;
  vec2 s = vec2(uO.x + uSc * xr, uO.y - uSc * (z * uEl.x + yr * uEl.y));
  gl_Position = vec4(s.x / uSize.x * 2.0 - 1.0, 1.0 - s.y / uSize.y * 2.0, -(-yr * uEl.x + z * uEl.y) / uSpan, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vN; in vec2 vRT;
uniform vec2 uAz, uEl, uZ; uniform vec3 uLow, uTop, uBg, uRim; uniform float uS, uUnder;
out vec4 o;
float line(float x, float px) { float w = max(fwidth(x), 1e-4); return (1.0 - smoothstep(0.35 * px * w, (0.35 * px + 1.0) * w, abs(x - floor(x + 0.5)))) * (1.0 - smoothstep(0.25, 0.6, w)); }
void main() {
  // the direction to the viewer (orthographic), and a lamp up and to the left of them
  vec3 v = normalize(vec3(-uEl.x * uAz.y, -uEl.x * uAz.x, uEl.y));
  vec3 side = vec3(uAz.x, -uAz.y, 0.0);
  vec3 l = normalize(v * 0.5 - side * 0.65 + vec3(0.0, 0.0, 1.0));
  vec3 n = normalize(vN);
  bool under = dot(n, v) < 0.0;
  if (under != (uUnder > 0.5)) discard;
  if (under) n = -n;
  float t = clamp((vPos.z - uZ.x) / max(uZ.y - uZ.x, 1e-4), 0.0, 1.0);
  vec3 c = mix(uLow, uTop, smoothstep(0.0, 1.0, pow(t, 0.7)));
  float d = max(dot(n, l), 0.0);
  float valley = 0.72 + 0.28 * smoothstep(0.0, 0.35, t);      // less sky is visible from the bottom of the trough
  c = pow(c, vec3(2.2)) * (0.42 * valley + 0.78 * d);
  c += 0.16 * pow(max(dot(n, normalize(l + v)), 0.0), 40.0);
  // level lines of V, and the directions of φ
  float lv = line(t * 9.0, 1.0) * smoothstep(0.1, 0.3, vRT.x), sp = line(vRT.y / 6.2831853 * 24.0, 1.0) * smoothstep(0.15, 0.4, vRT.x);
  c *= 1.0 - 0.34 * lv - 0.16 * sp;
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  if (uS > 0.0) {
    // the circle of minima
    float w = fwidth(vRT.x), q = abs(vRT.x - sqrt(uS));
    c = mix(c, uRim, 1.0 - smoothstep(1.2 * w, 2.2 * w, q));
  }
  float a = under ? 0.42 : 1.0;                               // the outside of the near wall is glass, so that the trough shows
  if (under) c = mix(uBg, c, 0.75);
  o = vec4(c * a, a);
}`;

const NR = 120, NT = 192;

export class HatGL {
  readonly canvas = document.createElement('canvas');
  private gl: WebGL2RenderingContext;
  private p: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private count = 0;

  constructor() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('hat: ' + gl.getProgramInfoLog(p));
    this.p = p;
    for (const n of ['uAz', 'uEl', 'uSize', 'uO', 'uSc', 'uS', 'uH', 'uR', 'uSpan', 'uZ', 'uLow', 'uTop', 'uBg', 'uRim', 'uUnder']) this.u[n] = gl.getUniformLocation(p, n);
    const pos = new Float32Array((NR + 1) * (NT + 1) * 2);
    const idx = new Uint32Array(NR * NT * 6);
    for (let i = 0, k = 0; i <= NR; i++) for (let j = 0; j <= NT; j++) {
      pos[k++] = i / NR;
      pos[k++] = (j / NT) * 2 * Math.PI;
    }
    for (let i = 0, k = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
      const a = i * (NT + 1) + j, b = a + NT + 1;
      for (const v of [a, b, a + 1, a + 1, b, b + 1]) idx[k++] = v;
    }
    this.count = idx.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  }

  /** Draw V = `hScale`·(r⁴/4 − s r²/2) for r ≤ `rMax`; `z` is its range. Returns the canvas to copy. */
  render(w: number, h: number, dpr: number, view: HatView, s: number, hScale: number, rMax: number, z: [number, number], col: { low: RGB; top: RGB; bg: RGB; rim: RGB }): HTMLCanvasElement {
    const { gl, u } = this;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.p);
    gl.uniform2f(u.uAz!, Math.cos(view.az), Math.sin(view.az));
    gl.uniform2f(u.uEl!, Math.cos(view.el), Math.sin(view.el));
    gl.uniform2f(u.uSize!, w, h);
    gl.uniform2f(u.uO!, view.ox, view.oy);
    gl.uniform1f(u.uSc!, view.sc);
    gl.uniform1f(u.uS!, s);
    gl.uniform1f(u.uH!, hScale);
    gl.uniform1f(u.uR!, rMax);
    gl.uniform1f(u.uSpan!, 2 * (rMax + Math.abs(z[0]) + Math.abs(z[1])));
    gl.uniform2f(u.uZ!, z[0], z[1]);
    const rgb = (n: string, c: RGB) => gl.uniform3f(u[n]!, c[0] / 255, c[1] / 255, c[2] / 255);
    rgb('uLow', col.low);
    rgb('uTop', col.top);
    rgb('uBg', col.bg);
    rgb('uRim', col.rim);
    // First the side that faces up, opaque; then the underside of the near wall as glass over it.
    gl.disable(gl.BLEND);
    gl.uniform1f(u.uUnder!, 0);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(u.uUnder!, 1);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    return this.canvas;
  }

  destroy(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
