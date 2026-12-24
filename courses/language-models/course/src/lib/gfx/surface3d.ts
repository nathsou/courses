/**
 * A function of two variables as a solid, lit surface with a path on it (WebGL2, no libraries).
 * It draws on demand only: the caller calls `render` after a change. World space: x to the right, z towards the
 * reader (the map's y axis points away from them, as on the map seen from the front), height up.
 */
export interface SurfaceData {
  /** n × n heights in [0, 1] and colour positions in [0, 1], row 0 at the back. */
  n: number;
  height: Float32Array;
  tone: Float32Array;
}

export interface SurfaceStyle {
  /** 256 RGBA entries: the colour ramp. */
  lut: Uint8Array<ArrayBuffer>;
  /** 0–255. */
  path: [number, number, number];
  start: [number, number, number];
  rim: [number, number, number];
}

/** World height of a surface height of 1; the square base is 2 wide. */
const H = 1.05;
const FLOOR = -0.16;

const SURF_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aN; layout(location=2) in float aTone;
uniform mat4 uVP; out vec3 vPos; out vec3 vN; out float vTone;
void main() { vPos = aPos; vN = aN; vTone = aTone; gl_Position = uVP * vec4(aPos, 1.0); }`;
const SURF_FS = `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vN; in float vTone; uniform sampler2D uLut; uniform vec3 uEye; out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vPos), l = normalize(vec3(-0.55, 0.9, 0.35));
  bool wall = vTone < 0.0;
  vec3 c = pow(texture(uLut, vec2(clamp(wall ? -vTone - 1.0 : vTone, 0.0, 1.0) * 0.996 + 0.002, 0.5)).rgb, vec3(2.2));
  if (dot(n, v) < 0.0) n = -n;
  float d = max(dot(n, l), 0.0);
  c *= 0.62 + 0.95 * d;
  if (wall) c *= 0.55; else c += 0.10 * pow(max(dot(n, normalize(l + v)), 0.0), 30.0);
  // contour lines at equal steps of height
  float h = vPos.y / ${H.toFixed(2)} * 12.0, w = fwidth(h);
  c *= 1.0 - 0.32 * (1.0 - smoothstep(0.5 * w, 1.5 * w, abs(h - floor(h + 0.5)))) * step(0.5, h) * (wall ? 0.35 : 1.0) * (1.0 - smoothstep(0.3, 0.7, w));
  o = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;
/** Path segments: quads of constant width on screen, pulled slightly towards the eye so that they lie on the surface. */
const SEG_VS = `#version 300 es
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB;
uniform mat4 uVP; uniform vec2 uRes; uniform float uW; out float vS;
void main() {
  vec4 a = uVP * vec4(aA, 1.0), b = uVP * vec4(aB, 1.0);
  vec2 d = (b.xy / b.w - a.xy / a.w) * uRes; float L = length(d); d = L > 1e-4 ? d / L : vec2(1.0, 0.0);
  float s = float(gl_VertexID & 1) * 2.0 - 1.0; vec4 p = gl_VertexID < 2 ? a : b;
  p.xy += (vec2(-d.y, d.x) * s + d * (gl_VertexID < 2 ? -0.4 : 0.4)) * uW / uRes * p.w; p.z -= 0.012 * p.w; vS = s; gl_Position = p;
}`;
const SEG_FS = `#version 300 es
precision highp float; in float vS; uniform vec3 uCol; out vec4 o;
void main() { o = vec4(uCol * (0.78 + 0.22 * sqrt(1.0 - vS * vS)), 1.0); }`;
const DOT_VS = `#version 300 es
layout(location=0) in vec3 aA; uniform mat4 uVP; uniform float uW;
void main() { gl_Position = uVP * vec4(aA, 1.0); gl_Position.z -= 0.02 * gl_Position.w; gl_PointSize = uW; }`;
const DOT_FS = `#version 300 es
precision highp float; uniform vec3 uCol, uRim; uniform float uW; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard;
  float lit = 0.75 + 0.45 * max(dot(vec3(q.x, -q.y, sqrt(1.0 - r * r)), normalize(vec3(-0.5, 0.7, 0.6))), 0.0);
  o = vec4(mix(uCol * lit, uRim, smoothstep(1.0 - 5.0 / uW, 1.0 - 3.5 / uW, r)), 1.0); }`;

type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class Surface3D {
  yaw = 0.42;
  pitch = 0.88;
  private gl: WebGL2RenderingContext;
  private surf: Program;
  private seg: Program;
  private dot: Program;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private ibo: WebGLBuffer;
  private segVao: WebGLVertexArrayObject;
  private segBuf: WebGLBuffer;
  private lut: WebGLTexture;
  private data: SurfaceData | null = null;
  private count = 0;
  private points = 0;

  /** Null where WebGL2 is not available. */
  static create(canvas: HTMLCanvasElement): Surface3D | null {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
    try {
      return gl ? new Surface3D(canvas, gl) : null;
    } catch (e) {
      console.warn(e);
      return null;
    }
  }

  private constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    const program = (vs: string, fs: string, names: string[]): Program => {
      const p = gl.createProgram()!;
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(t)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`surface3d: ${gl.getShaderInfoLog(s)}`);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      return { p, u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) };
    };
    this.surf = program(SURF_VS, SURF_FS, ['uVP', 'uEye']);
    this.seg = program(SEG_VS, SEG_FS, ['uVP', 'uRes', 'uW', 'uCol']);
    this.dot = program(DOT_VS, DOT_FS, ['uVP', 'uW', 'uCol', 'uRim']);
    this.vao = gl.createVertexArray()!;
    this.vbo = gl.createBuffer()!;
    this.ibo = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    for (const [loc, size, at] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]] as const) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 28, at);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    this.segVao = gl.createVertexArray()!;
    this.segBuf = gl.createBuffer()!;
    gl.bindVertexArray(this.segVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.segBuf);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.bindVertexArray(null);
    this.lut = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.lut);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }

  setSurface(d: SurfaceData): void {
    const { gl } = this;
    this.data = d;
    const { n, height, tone } = d;
    const v: number[] = [], idx: number[] = [];
    const at = (r: number, c: number) => height[Math.max(0, Math.min(n - 1, r)) * n + Math.max(0, Math.min(n - 1, c))]! * H;
    const X = (i: number) => (i / (n - 1)) * 2 - 1;
    const step = 2 / (n - 1);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const dx = (at(r, c + 1) - at(r, c - 1)) / (step * (c === 0 || c === n - 1 ? 1 : 2));
        const dz = (at(r + 1, c) - at(r - 1, c)) / (step * (r === 0 || r === n - 1 ? 1 : 2));
        const l = Math.hypot(dx, 1, dz);
        v.push(X(c), at(r, c), X(r), -dx / l, 1 / l, -dz / l, tone[r * n + c]!);
      }
    for (let r = 0; r < n - 1; r++)
      for (let c = 0; c < n - 1; c++) {
        const a = r * n + c;
        idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    // The four walls, coloured like the edge above them (a tone below 0 marks a wall).
    const wall = (cell: (i: number) => [number, number], nx: number, nz: number) => {
      const base = v.length / 7;
      for (let i = 0; i < n; i++) {
        const [r, c] = cell(i);
        const t = -1 - tone[r * n + c]!;
        v.push(X(c), at(r, c), X(r), nx, 0, nz, t, X(c), FLOOR, X(r), nx, 0, nz, t);
        if (i) idx.push(base + 2 * i - 2, base + 2 * i - 1, base + 2 * i, base + 2 * i, base + 2 * i - 1, base + 2 * i + 1);
      }
    };
    wall((i) => [n - 1, i], 0, 1);
    wall((i) => [0, i], 0, -1);
    wall((i) => [i, 0], -1, 0);
    wall((i) => [i, n - 1], 1, 0);
    this.count = idx.length;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  /** The point of the surface above (u, v), both in [0, 1] (v from the back). */
  private lift(u: number, v: number): [number, number, number] {
    const { n, height } = this.data!;
    const x = Math.max(0, Math.min(1, u)) * (n - 1), y = Math.max(0, Math.min(1, v)) * (n - 1);
    const c = Math.min(n - 2, Math.floor(x)), r = Math.min(n - 2, Math.floor(y)), fx = x - c, fy = y - r;
    const h = (i: number, j: number) => height[i * n + j]!;
    return [u * 2 - 1, H * ((h(r, c) * (1 - fx) + h(r, c + 1) * fx) * (1 - fy) + (h(r + 1, c) * (1 - fx) + h(r + 1, c + 1) * fx) * fy), v * 2 - 1];
  }

  /** The path as (u, v) pairs; each step is drawn along the surface, and the parts outside the square are left out. */
  setPath(path: [number, number][]): void {
    if (!this.data) return;
    const inside = (p: [number, number]) => p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1;
    const out: number[] = [];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, b = path[i]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-5) continue;
      const k = Math.min(400, Math.max(1, Math.ceil(len * 90)));
      let last: [number, number, number] | null = null;
      for (let j = 0; j <= k; j++) {
        const q: [number, number] = [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k];
        const w = inside(q) ? this.lift(...q) : null;
        if (w && last) out.push(...last, ...w);
        last = w;
      }
    }
    const { gl } = this;
    // The last two entries are the dots: where the path is now, and where it started.
    const first = path[0], end = path[path.length - 1];
    this.segments = out.length / 6;
    this.points = 0;
    for (const p of [first, end]) {
      if (!p || !inside(p)) continue;
      out.push(...this.lift(...p));
      this.points++;
    }
    this.hasEnd = !!end && inside(end);
    this.hasStart = !!first && inside(first);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.segBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
  }
  private segments = 0;
  private hasStart = false;
  private hasEnd = false;

  render(w: number, h: number, style: SurfaceStyle): void {
    const { gl } = this;
    if (!this.data || gl.isContextLost() || w < 1 || h < 1) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(w * dpr), Hpx = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== Hpx) {
      this.canvas.width = W;
      this.canvas.height = Hpx;
    }
    gl.viewport(0, 0, W, Hpx);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    // An orbit camera round the middle of the block, far enough to show its corners.
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dist = 6.35 * Math.max(1, 1.25 / (w / h));
    const eye = [dist * cp * sy, 0.38 + dist * sp, dist * cp * cy] as const;
    const R = [cy, 0, -sy], U = [-sp * sy, cp, -sp * cy], F = [-cp * sy, -sp, -cp * cy];
    const f = 1 / Math.tan(0.235), a = w / h, n = 1, far = 20;
    const dotE = (v: readonly number[]) => -(v[0]! * eye[0] + v[1]! * eye[1] + v[2]! * eye[2]);
    const A = (far + n) / (far - n), B = (-2 * far * n) / (far - n), fe = dotE(F);
    const vp = new Float32Array([
      (R[0]! * f) / a, U[0]! * f, F[0]! * A, F[0]!,
      (R[1]! * f) / a, U[1]! * f, F[1]! * A, F[1]!,
      (R[2]! * f) / a, U[2]! * f, F[2]! * A, F[2]!,
      (dotE(R) * f) / a, dotE(U) * f, fe * A + B, fe,
    ]);
    gl.bindTexture(gl.TEXTURE_2D, this.lut);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, style.lut);
    gl.useProgram(this.surf.p);
    gl.uniformMatrix4fv(this.surf.u.uVP!, false, vp);
    gl.uniform3f(this.surf.u.uEye!, ...eye);
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);

    const col = (u: WebGLUniformLocation | null | undefined, c: [number, number, number]) => gl.uniform3f(u!, c[0] / 255, c[1] / 255, c[2] / 255);
    gl.bindVertexArray(this.segVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.segBuf);
    if (this.segments) {
      gl.useProgram(this.seg.p);
      gl.uniformMatrix4fv(this.seg.u.uVP!, false, vp);
      gl.uniform2f(this.seg.u.uRes!, W, Hpx);
      gl.uniform1f(this.seg.u.uW!, 2.6 * dpr);
      col(this.seg.u.uCol, style.path);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.vertexAttribDivisor(0, 1);
      gl.vertexAttribDivisor(1, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segments);
    }
    if (this.points) {
      gl.useProgram(this.dot.p);
      gl.uniformMatrix4fv(this.dot.u.uVP!, false, vp);
      gl.uniform1f(this.dot.u.uW!, 13 * dpr);
      gl.vertexAttribDivisor(0, 0);
      gl.vertexAttribDivisor(1, 0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, this.segments * 24);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 12, this.segments * 24);
      let i = 0;
      if (this.hasStart) {
        col(this.dot.u.uCol, style.rim);
        col(this.dot.u.uRim, style.start);
        gl.drawArrays(gl.POINTS, i++, 1);
      }
      if (this.hasEnd) {
        col(this.dot.u.uCol, style.path);
        col(this.dot.u.uRim, style.rim);
        gl.drawArrays(gl.POINTS, i, 1);
      }
    }
    gl.bindVertexArray(null);
  }

  destroy(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
