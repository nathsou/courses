/**
 * One shared WebGL2 context draws every phase portrait on the page: each figure owns a 2D canvas, and
 * the renderer draws into its own canvas and copies the pixels across. (Browsers cap the number of live
 * WebGL contexts, and a chapter can have a dozen figures.) Without WebGL2 the portrait is computed on
 * the CPU at reduced resolution.
 */
import { compileJs } from '$lib/cx/js';
import { compileGlsl, COLOUR_GLSL, COMPLEX_GLSL } from '$lib/cx/glsl';
import type { Node } from '$lib/cx/parse';
import type { C } from '$lib/complex/complex';
import { colourOf, type Scheme } from './colour';

export type Mode = 'phase' | 'enhanced' | 'grid';
const MODE_ID: Record<Mode, number> = { phase: 0, enhanced: 1, grid: 2 };

export interface Job {
  node: Node;
  variable: string;
  params: Record<string, C>;
  /** Centre of the view. */
  cx: number;
  cy: number;
  /** World units per device pixel. */
  scale: number;
  width: number;
  height: number;
  mode: Mode;
  scheme: Scheme;
  gridStep: number;
}

interface Program {
  prog: WebGLProgram;
  loc: Record<string, WebGLUniformLocation | null>;
}

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

function fragment(fsrc: string): string {
  return `#version 300 es
precision highp float;
precision highp int;
uniform vec2 u_center;
uniform float u_scale;
uniform vec2 u_res;
uniform int u_mode;
uniform int u_scheme;
uniform float u_grid;
out vec4 outColor;
${COMPLEX_GLSL}
${COLOUR_GLSL}
${fsrc}
void main() {
  vec2 p = gl_FragCoord.xy - 0.5 * u_res;
  vec2 z = u_center + p * u_scale;
  outColor = vec4(colourOf(f(z), u_mode, u_scheme, u_grid), 1.0);
}`;
}

class Renderer {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private programs = new Map<string, Program | null>();
  private failed = false;

  private init(): WebGL2RenderingContext | null {
    if (this.gl || this.failed) return this.gl;
    try {
      this.canvas = document.createElement('canvas');
      const gl = this.canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
      if (!gl) throw new Error('no webgl2');
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.gl = null;
        this.programs.clear();
      });
      this.gl = gl;
    } catch {
      this.failed = true;
      this.gl = null;
    }
    return this.gl;
  }

  private program(gl: WebGL2RenderingContext, node: Node, variable: string, params: string[]): Program | null {
    const { source } = compileGlsl(node, variable, params);
    if (this.programs.has(source)) return this.programs.get(source)!;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('[portrait] shader:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, fragment(source));
    let result: Program | null = null;
    if (vs && fs) {
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, 'a_pos');
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const loc: Program['loc'] = {};
        for (const u of ['u_center', 'u_scale', 'u_res', 'u_mode', 'u_scheme', 'u_grid', ...params.map((p) => `u_${p}`)]) loc[u] = gl.getUniformLocation(prog, u);
        result = { prog, loc };
      } else console.warn('[portrait] link:', gl.getProgramInfoLog(prog));
    }
    // Keep the cache bounded (expressions typed by the reader).
    if (this.programs.size > 64) {
      const first = this.programs.keys().next().value!;
      const old = this.programs.get(first);
      if (old) gl.deleteProgram(old.prog);
      this.programs.delete(first);
    }
    this.programs.set(source, result);
    return result;
  }

  /** Draw `job` into `target` (a 2D canvas whose pixel size is job.width × job.height). */
  draw(target: HTMLCanvasElement, job: Job): void {
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const gl = this.init();
    const params = Object.keys(job.params);
    const prog = gl ? this.program(gl, job.node, job.variable, params) : null;
    if (!gl || !prog || !this.canvas) {
      this.drawCpu(ctx, job);
      return;
    }
    if (this.canvas.width !== job.width || this.canvas.height !== job.height) {
      this.canvas.width = job.width;
      this.canvas.height = job.height;
    }
    gl.viewport(0, 0, job.width, job.height);
    gl.useProgram(prog.prog);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(prog.loc.u_center!, job.cx, job.cy);
    gl.uniform1f(prog.loc.u_scale!, job.scale);
    gl.uniform2f(prog.loc.u_res!, job.width, job.height);
    gl.uniform1i(prog.loc.u_mode!, MODE_ID[job.mode]);
    gl.uniform1i(prog.loc.u_scheme!, job.scheme === 'classic' ? 1 : 0);
    gl.uniform1f(prog.loc.u_grid!, job.gridStep);
    for (const p of params) {
      const l = prog.loc[`u_${p}`];
      if (l) gl.uniform2f(l, job.params[p]!.re, job.params[p]!.im);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(this.canvas, 0, 0);
  }

  private drawCpu(ctx: CanvasRenderingContext2D, job: Job): void {
    const step = 3;
    const w = Math.ceil(job.width / step);
    const h = Math.ceil(job.height / step);
    const img = ctx.createImageData(w, h);
    const f = compileJs(job.node);
    const env: Record<string, C> = { ...job.params };
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        env[job.variable] = { re: job.cx + (i * step - job.width / 2) * job.scale, im: job.cy + (job.height / 2 - j * step) * job.scale };
        const [r, g, b] = colourOf(f(env), job.scheme, job.mode === 'enhanced');
        const k = 4 * (j * w + i);
        img.data[k] = r * 255;
        img.data[k + 1] = g * 255;
        img.data[k + 2] = b * 255;
        img.data[k + 3] = 255;
      }
    }
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    tmp.getContext('2d')!.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tmp, 0, 0, job.width, job.height);
  }
}

let shared: Renderer | null = null;
export const renderer = (): Renderer => (shared ??= new Renderer());
