/**
 * A minimal WebGL2 3D renderer: lit triangle meshes, tubes for curves, and *painted* surfaces, whose colour
 * is a complex function evaluated in the fragment shader (so a phase portrait on a sphere is as sharp as one
 * in the plane). Landscapes compute their height in the vertex shader and their normals and cut-off per pixel.
 */
import { COLOUR_GLSL, COMPLEX_GLSL } from '$lib/cx/glsl';
import type { Scheme } from '$lib/plane/colour';
import type { C } from '$lib/complex/complex';

export type Mat4 = Float32Array;

export function perspective(fovy: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovy / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + j]! * b[i * 4 + k]!;
    o[i * 4 + j] = s;
  }
  return o;
}

/** Camera looking at `target` from spherical angles (yaw about z, pitch above the xy-plane), z up. */
export function orbit(yaw: number, pitch: number, dist: number, target: [number, number, number] = [0, 0, 0]): { view: Mat4; eye: [number, number, number] } {
  const eye: [number, number, number] = [
    target[0] + dist * Math.cos(pitch) * Math.cos(yaw),
    target[1] + dist * Math.cos(pitch) * Math.sin(yaw),
    target[2] + dist * Math.sin(pitch),
  ];
  const f = norm([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const s = norm(cross(f, [0, 0, 1]));
  const u = cross(s, f);
  const m = new Float32Array(16);
  m[0] = s[0]; m[4] = s[1]; m[8] = s[2];
  m[1] = u[0]; m[5] = u[1]; m[9] = u[2];
  m[2] = -f[0]; m[6] = -f[1]; m[10] = -f[2];
  m[12] = -dot(s, eye); m[13] = -dot(u, eye); m[14] = dot(f, eye);
  m[15] = 1;
  return { view: m, eye };
}

export type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Mesh {
  positions: Float32Array; // xyz
  colors: Float32Array; // rgb
  normals: Float32Array; // xyz
  indices: Uint32Array;
}

/** A grid mesh of (nu + 1) × (nv + 1) vertices from a parametrisation returning position and colour. */
export function gridMesh(nu: number, nv: number, at: (u: number, v: number) => { p: V3; c: V3 } | null): Mesh {
  const N = (nu + 1) * (nv + 1);
  const positions = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const valid = new Uint8Array(N);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = j * (nu + 1) + i;
    const r = at(i / nu, j / nv);
    if (!r || !r.p.every(Number.isFinite)) continue;
    valid[k] = 1;
    positions.set(r.p, 3 * k);
    colors.set(r.c, 3 * k);
  }
  const idx: number[] = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i;
    const b = a + 1;
    const c = a + nu + 1;
    const d = c + 1;
    if (valid[a] && valid[b] && valid[c]) idx.push(a, b, c);
    if (valid[b] && valid[d] && valid[c]) idx.push(b, d, c);
  }
  const indices = new Uint32Array(idx);
  // Vertex normals from adjacent triangles.
  const normals = new Float32Array(N * 3);
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    const pa: V3 = [positions[3 * a]!, positions[3 * a + 1]!, positions[3 * a + 2]!];
    const pb: V3 = [positions[3 * b]!, positions[3 * b + 1]!, positions[3 * b + 2]!];
    const pc: V3 = [positions[3 * c]!, positions[3 * c + 1]!, positions[3 * c + 2]!];
    const n = cross([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]]);
    for (const v of [a, b, c]) for (let q = 0; q < 3; q++) normals[3 * v + q] = normals[3 * v + q]! + n[q]!;
  }
  for (let v = 0; v < N; v++) {
    const n = norm([normals[3 * v]!, normals[3 * v + 1]!, normals[3 * v + 2]!]);
    normals.set(n, 3 * v);
  }
  return { positions, colors, normals, indices };
}

/** A tube along a polyline: a curve with thickness, shaded and depth-tested like everything else. */
export function tubeMesh(points: V3[], radius: number, color: V3, sides = 10): Mesh {
  const n = points.length;
  const positions = new Float32Array(n * sides * 3);
  const normals = new Float32Array(n * sides * 3);
  const colors = new Float32Array(n * sides * 3);
  const idx: number[] = [];
  let side: V3 = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)]!;
    const b = points[Math.min(n - 1, i + 1)]!;
    const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    // Carry the frame along the curve (parallel transport), so that the tube does not twist.
    if (i === 0) side = norm(cross(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const k = dot(side, t);
    side = norm([side[0] - k * t[0], side[1] - k * t[1], side[2] - k * t[2]]);
    const up = cross(t, side);
    for (let j = 0; j < sides; j++) {
      const c = Math.cos((2 * Math.PI * j) / sides);
      const s = Math.sin((2 * Math.PI * j) / sides);
      const o = 3 * (i * sides + j);
      for (let q = 0; q < 3; q++) {
        const m = c * side[q]! + s * up[q]!;
        normals[o + q] = m;
        positions[o + q] = points[i]![q]! + radius * m;
        colors[o + q] = color[q]!;
      }
      if (i < n - 1) {
        const e = i * sides + ((j + 1) % sides);
        const v = i * sides + j;
        idx.push(v, e, v + sides, e, e + sides, v + sides);
      }
    }
  }
  return { positions, colors, normals, indices: new Uint32Array(idx) };
}

/** A ball, for marked points. */
export const ballMesh = (p: V3, r: number, color: V3): Mesh =>
  gridMesh(24, 16, (u, v) => {
    const t = 2 * Math.PI * u;
    const f = Math.PI * v;
    return { p: [p[0] + r * Math.sin(f) * Math.cos(t), p[1] + r * Math.sin(f) * Math.sin(t), p[2] - r * Math.cos(f)], c: color };
  });

/** How the fragment shader finds the argument of f from the interpolated attribute. */
export type Domain = 'plane' | 'sphere';
export interface Paint {
  /** GLSL source declaring `vec2 f(vec2 z)` and its uniforms (see compileGlsl). */
  source: string;
  params?: Record<string, C>;
  scheme: Scheme;
  /** Brightness steps at each doubling of |f| and rays of constant phase, as in the plane portraits. */
  enhanced: boolean;
}
export interface LandscapeSpec extends Paint {
  domain: [number, number, number, number];
  hmax: number;
  log: boolean;
  /** World units per unit of the plane, and per unit of height. */
  k: number;
  hs: number;
  n: number;
}

const LIGHT_GLSL = `
uniform vec3 u_light; uniform vec3 u_eye;
/* Both faces are lit. Colours carry the meaning here, so light changes them gently; the far face is darker. */
vec3 shade(vec3 col, vec3 n, vec3 pos, float gloss) {
  vec3 v = normalize(u_eye - pos);
  float back = 1.0;
  if (dot(n, v) < 0.0) { n = -n; back = 0.72; }
  float d = max(dot(n, u_light), 0.0);
  float sky = 0.5 + 0.5 * n.z;
  vec3 lin = pow(col, vec3(2.2)) * back * (0.34 + 0.28 * sky + 0.62 * d);
  float s = pow(max(dot(n, normalize(v + u_light)), 0.0), 48.0);
  lin += gloss * s + 0.05 * gloss * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  return pow(clamp(lin, 0.0, 1.0), vec3(1.0 / 2.2));
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;
const VS = `${HEAD}
in vec3 a_pos; in vec3 a_col; in vec3 a_nrm;
uniform mat4 u_mvp;
out vec3 v_col; out vec3 v_nrm; out vec3 v_pos;
void main() { v_col = a_col; v_nrm = a_nrm; v_pos = a_pos; gl_Position = u_mvp * vec4(a_pos, 1.0); }`;
const FS = `${HEAD}
in vec3 v_col; in vec3 v_nrm; in vec3 v_pos;
uniform float u_lit; uniform float u_alpha;
out vec4 o;
${LIGHT_GLSL}
void main() { o = vec4(u_lit > 0.5 ? shade(v_col, normalize(v_nrm), v_pos, 0.12) : v_col, 1.0) * u_alpha; }`;

/** Painted mesh: a_col carries the argument of f (plane) or the point of the unit sphere it is read from. */
const paintedFS = (source: string, domain: Domain) => `${HEAD}
in vec3 v_col; in vec3 v_nrm; in vec3 v_pos;
uniform int u_mode; uniform int u_scheme;
out vec4 o;
${COMPLEX_GLSL}
${COLOUR_GLSL}
${LIGHT_GLSL}
${source}
void main() {
  ${domain === 'sphere' ? 'vec3 q = normalize(v_col); vec2 z = q.xy / max(1.0 - q.z, 1e-7);' : 'vec2 z = v_col.xy;'}
  o = vec4(shade(colourOf(f(z), u_mode, u_scheme, 0.25), normalize(v_nrm), v_pos, 0.1), 1.0);
}`;

const HEIGHT_GLSL = `
uniform vec4 u_dom; uniform float u_k; uniform float u_hs; uniform float u_hmax; uniform float u_n; uniform bool u_log;
float height(vec2 w) { float r = length(w); return u_log ? log(r) : r; }
`;
const landscapeVS = (source: string) => `${HEAD}
in vec3 a_pos;
uniform mat4 u_mvp;
out vec2 v_z; out vec3 v_pos;
${COMPLEX_GLSL}
${source}
${HEIGHT_GLSL}
void main() {
  vec2 z = mix(u_dom.xz, u_dom.yw, a_pos.xy);
  vec2 w = f(z);
  // A pole or a zero may fall between the vertices: move the nearest vertex onto it (one Newton step).
  vec2 cell = (u_dom.yw - u_dom.xz) / u_n;
  float e = 0.02 * cell.x;
  vec2 dw = (f(z + vec2(e, 0.0)) - f(z - vec2(e, 0.0))) / (2.0 * e);
  vec2 s = cdiv(w, dw);
  if (all(greaterThan(a_pos.xy, vec2(0.0))) && all(lessThan(a_pos.xy, vec2(1.0))) && all(lessThan(abs(s), 0.55 * cell))) {
    float r = length(w);
    if (r > 1.0) { z += s; w = vec2(1e20, 0.0); }
    else if (u_log) { z -= s; w = vec2(1e-20, 0.0); }
  }
  float h = height(w);
  if (isnan(h)) h = 2.0 * u_hmax;
  // Beyond the cut the surface keeps rising (the fragment shader removes it), so that the cut itself is clean.
  h = clamp(h, u_log ? -2.0 * u_hmax : 0.0, 2.0 * u_hmax);
  v_z = z;
  v_pos = vec3((z - 0.5 * (u_dom.xz + u_dom.yw)) * u_k, h * u_hs);
  gl_Position = u_mvp * vec4(v_pos, 1.0);
}`;
const landscapeFS = (source: string) => `${HEAD}
in vec2 v_z; in vec3 v_pos;
uniform int u_mode; uniform int u_scheme; uniform float u_step;
out vec4 o;
${COMPLEX_GLSL}
${COLOUR_GLSL}
${LIGHT_GLSL}
${source}
${HEIGHT_GLSL}
void main() {
  vec2 w = f(v_z);
  float h = v_pos.z / u_hs; // the height as drawn, so that the contours and the cut are exactly level
  vec3 col = colourOf(w, u_mode, u_scheme, 0.25);
  float q = h / u_step, fq = max(fwidth(q), 1e-4);
  if (h > u_hmax || (u_log && h < -u_hmax)) discard;
  float e = (u_dom.y - u_dom.x) * 6e-4;
  vec2 g = vec2(height(f(v_z + vec2(e, 0.0))) - height(f(v_z - vec2(e, 0.0))), height(f(v_z + vec2(0.0, e))) - height(f(v_z - vec2(0.0, e)))) / (2.0 * e);
  vec3 n = any(isnan(g)) || any(isinf(g)) ? vec3(0.0, 0.0, 1.0) : normalize(vec3(-g * u_hs / u_k, 1.0));
  // Contour lines: equal steps of height. They fade where they would crowd together.
  float line = (1.0 - smoothstep(0.6 * fq, 1.5 * fq, abs(q - floor(q + 0.5)))) * (1.0 - smoothstep(0.25, 0.6, fq));
  col = mix(col, col * 0.45, line * 0.75);
  float rim = 1.0 - smoothstep(0.0, 2.5 * fq, u_hmax / u_step - q); // the edge of the cut
  col = mix(col, vec3(0.12), 0.8 * rim);
  o = vec4(shade(col, n, v_pos, 0.1), 1.0);
}`;

interface Program {
  prog: WebGLProgram;
  loc: Record<string, WebGLUniformLocation | null>;
}
interface Item {
  vao: WebGLVertexArrayObject;
  count: number;
  prog: Program;
  set?: (gl: WebGL2RenderingContext, loc: Program['loc']) => void;
  buffers: WebGLBuffer[];
  /** Also show it faintly through whatever is in front of it. */
  xray?: boolean;
}

export class Scene {
  gl: WebGL2RenderingContext;
  private plain: Program;
  private programs = new Map<string, Program | null>();
  private grids = new Map<number, { vao: WebGLVertexArrayObject; count: number }>();
  private items: Item[] = [];

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;
    const plain = this.program(VS, FS);
    if (!plain) throw new Error('shader');
    this.plain = plain;
  }

  private program(vs: string, fs: string): Program | null {
    const key = vs + fs;
    const hit = this.programs.get(key);
    if (hit !== undefined) return hit;
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      gl.attachShader(p, o);
      gl.deleteShader(o);
    }
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.bindAttribLocation(p, 1, 'a_col');
    gl.bindAttribLocation(p, 2, 'a_nrm');
    gl.linkProgram(p);
    let out: Program | null = null;
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const loc: Program['loc'] = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name;
        loc[name] = gl.getUniformLocation(p, name);
      }
      out = { prog: p, loc };
    } else {
      console.warn('[3d]', gl.getProgramInfoLog(p));
      gl.deleteProgram(p);
    }
    // Functions typed by the reader would pile up: keep the most recent ones.
    if (this.programs.size > 24) {
      for (const [k, old] of this.programs) {
        if (old === this.plain) continue;
        if (old) gl.deleteProgram(old.prog);
        this.programs.delete(k);
        break;
      }
    }
    this.programs.set(key, out);
    return out;
  }

  clear(): void {
    const gl = this.gl;
    for (const m of this.items) {
      if (!m.buffers.length) continue; // a shared grid
      gl.deleteVertexArray(m.vao);
      m.buffers.forEach((b) => gl.deleteBuffer(b));
    }
    this.items = [];
  }

  /** Release the WebGL context (browsers allow only a few live ones). */
  destroy(): void {
    this.clear();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private upload(m: Mesh, prog: Program, set?: Item['set'], xray = false): void {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const buffers: WebGLBuffer[] = [];
    [m.positions, m.colors, m.normals].forEach((data, i) => {
      const b = gl.createBuffer()!;
      buffers.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
    });
    const b = gl.createBuffer()!;
    buffers.push(b);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.items.push({ vao, count: m.indices.length, prog, set, buffers, xray });
  }

  /** A mesh with a colour at each vertex. */
  addMesh(m: Mesh, lit = true, xray = false): void {
    this.upload(m, this.plain, (gl, loc) => gl.uniform1f(loc.u_lit!, lit ? 1 : 0), xray);
  }

  addTube(points: V3[], color: V3, radius = 0.008, xray = false): void {
    this.addMesh(tubeMesh(points, radius, color), true, xray);
  }

  private paint(p: Paint): NonNullable<Item['set']> {
    return (gl, loc) => {
      gl.uniform1i(loc.u_mode!, p.enhanced ? 1 : 0);
      gl.uniform1i(loc.u_scheme!, p.scheme === 'classic' ? 1 : 0);
      for (const [name, z] of Object.entries(p.params ?? {})) if (loc[`u_${name}`]) gl.uniform2f(loc[`u_${name}`]!, z.re, z.im);
    };
  }

  /** A mesh whose `colors` hold the argument of f (see Domain). False if the shader does not compile here. */
  addPainted(m: Mesh, domain: Domain, paint: Paint): boolean {
    const prog = this.program(VS, paintedFS(paint.source, domain));
    if (prog) this.upload(m, prog, this.paint(paint));
    return !!prog;
  }

  /** The surface height = |f| (or log |f|). Only uniforms change when f's parameters do. */
  addLandscape(s: LandscapeSpec): boolean {
    const prog = this.program(landscapeVS(s.source), landscapeFS(s.source));
    if (!prog) return false;
    const gl = this.gl;
    let grid = this.grids.get(s.n);
    if (!grid) {
      const n = s.n;
      const pos = new Float32Array((n + 1) * (n + 1) * 3);
      const idx = new Uint32Array(6 * n * n);
      for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k += 3) {
        pos[k] = i / n;
        pos[k + 1] = j / n;
      }
      for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        for (const v of [a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1]) idx[k++] = v;
      }
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      grid = { vao, count: idx.length };
      this.grids.set(n, grid);
    }
    const paint = this.paint(s);
    const step = s.hmax / 8;
    this.items.push({
      ...grid,
      prog,
      buffers: [],
      set: (g, loc) => {
        paint(g, loc);
        g.uniform4f(loc.u_dom!, ...s.domain);
        g.uniform1f(loc.u_k!, s.k);
        g.uniform1f(loc.u_hs!, s.hs);
        g.uniform1f(loc.u_hmax!, s.hmax);
        g.uniform1i(loc.u_log!, s.log ? 1 : 0);
        g.uniform1f(loc.u_step!, step);
        g.uniform1f(loc.u_n!, s.n);
      },
    });
    return true;
  }

  /** Draw over a transparent background: the figure's own background shows through. */
  draw(mvp: Mat4, eye: V3, light: V3): void {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    const l = norm(light);
    const put = (m: Item, alpha: number) => {
      const { prog, loc } = m.prog;
      gl.useProgram(prog);
      if (loc.u_alpha) gl.uniform1f(loc.u_alpha, alpha);
      gl.uniformMatrix4fv(loc.u_mvp!, false, mvp);
      if (loc.u_light) gl.uniform3fv(loc.u_light, l);
      if (loc.u_eye) gl.uniform3fv(loc.u_eye, eye);
      m.set?.(gl, loc);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
    };
    for (const m of this.items) put(m, 1);
    // Second pass: the hidden parts of the marked meshes.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.GREATER);
    gl.depthMask(false);
    for (const m of this.items) if (m.xray) put(m, 0.28);
    gl.disable(gl.BLEND);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }
}
