/**
 * A minimal WebGL2 3D renderer: coloured triangle meshes with simple lighting, an orbit camera, and
 * line strips. Enough for analytic landscapes, the Riemann sphere and Riemann surfaces.
 */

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

type V3 = [number, number, number];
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

const VS = `#version 300 es
in vec3 a_pos; in vec3 a_col; in vec3 a_nrm;
uniform mat4 u_mvp;
out vec3 v_col; out vec3 v_nrm;
void main() { v_col = a_col; v_nrm = a_nrm; gl_Position = u_mvp * vec4(a_pos, 1.0); }`;
const FS = `#version 300 es
precision highp float;
in vec3 v_col; in vec3 v_nrm;
uniform vec3 u_light; uniform float u_lit;
out vec4 o;
void main() {
  vec3 n = normalize(v_nrm);
  float d = abs(dot(n, u_light));
  float k = mix(1.0, 0.55 + 0.45 * d, u_lit);
  o = vec4(v_col * k, 1.0);
}`;

export class Scene {
  gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private loc: Record<string, WebGLUniformLocation | null>;
  private meshes: { vao: WebGLVertexArrayObject; count: number; mode: number; lit: number; buffers: WebGLBuffer[] }[] = [];

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader');
      return o;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.bindAttribLocation(p, 1, 'a_col');
    gl.bindAttribLocation(p, 2, 'a_nrm');
    gl.linkProgram(p);
    this.prog = p;
    this.loc = { u_mvp: gl.getUniformLocation(p, 'u_mvp'), u_light: gl.getUniformLocation(p, 'u_light'), u_lit: gl.getUniformLocation(p, 'u_lit') };
  }

  clear(): void {
    const gl = this.gl;
    for (const m of this.meshes) {
      gl.deleteVertexArray(m.vao);
      m.buffers.forEach((b) => gl.deleteBuffer(b));
    }
    this.meshes = [];
  }

  private upload(positions: Float32Array, colors: Float32Array, normals: Float32Array, indices: Uint32Array | null, mode: number, lit: number): void {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const buffers: WebGLBuffer[] = [];
    [positions, colors, normals].forEach((data, i) => {
      const b = gl.createBuffer()!;
      buffers.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
    });
    let count = positions.length / 3;
    if (indices) {
      const b = gl.createBuffer()!;
      buffers.push(b);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      count = indices.length;
    }
    gl.bindVertexArray(null);
    this.meshes.push({ vao, count, mode: indices ? -mode - 1 : mode, lit, buffers });
  }

  addMesh(m: Mesh, lit = true): void {
    this.upload(m.positions, m.colors, m.normals, m.indices, this.gl.TRIANGLES, lit ? 1 : 0);
  }

  /** A polyline with one colour. */
  addLine(points: [number, number, number][], color: [number, number, number]): void {
    const n = points.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    points.forEach((p, i) => {
      pos.set(p, 3 * i);
      col.set(color, 3 * i);
    });
    this.upload(pos, col, new Float32Array(n * 3), null, this.gl.LINE_STRIP, 0);
  }

  draw(mvp: Mat4, light: [number, number, number], background: [number, number, number]): void {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(background[0], background[1], background[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(this.loc.u_mvp!, false, mvp);
    gl.uniform3fv(this.loc.u_light!, norm(light));
    for (const m of this.meshes) {
      gl.uniform1f(this.loc.u_lit!, m.lit);
      gl.bindVertexArray(m.vao);
      if (m.mode < 0) gl.drawElements(-m.mode - 1, m.count, gl.UNSIGNED_INT, 0);
      else gl.drawArrays(m.mode, 0, m.count);
    }
    gl.bindVertexArray(null);
  }
}
