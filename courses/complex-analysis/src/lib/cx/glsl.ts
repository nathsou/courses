/**
 * Compile a `cx` tree to a GLSL ES 3.0 function `vec2 f(vec2 z)`, plus the complex-number library and
 * the colour maps every phase portrait shares. Parameters become `uniform vec2 u_<name>`.
 */
import type { Node } from './parse';

export const COMPLEX_GLSL = /* glsl */ `
const float PI = 3.14159265358979;
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) {
  float s = max(abs(b.x), abs(b.y));
  if (s == 0.0) return vec2(1e30, 0.0);
  vec2 bs = b / s;
  vec2 as_ = a / s;
  return vec2(as_.x * bs.x + as_.y * bs.y, as_.y * bs.x - as_.x * bs.y) / dot(bs, bs);
}
vec2 cconj(vec2 a) { return vec2(a.x, -a.y); }
float cabs(vec2 a) { return length(a); }
float carg(vec2 a) { return atan(a.y, a.x); }
vec2 cexp(vec2 a) { float r = exp(min(a.x, 88.0)); return vec2(r * cos(a.y), r * sin(a.y)); }
vec2 clog(vec2 a) { return vec2(log(length(a)), atan(a.y, a.x)); }
vec2 csqrt(vec2 a) {
  float r = length(a);
  if (r == 0.0) return vec2(0.0);
  float re = sqrt(0.5 * (r + abs(a.x)));
  float im = a.y / (2.0 * re);
  return a.x >= 0.0 ? vec2(re, im) : vec2(abs(im), a.y >= 0.0 ? re : -re);
}
vec2 cpow(vec2 a, vec2 b) {
  if (a.x == 0.0 && a.y == 0.0) return b.x > 0.0 ? vec2(0.0) : vec2(1e30, 0.0);
  return cexp(cmul(b, clog(a)));
}
float coshf(float x) { float e = exp(min(abs(x), 88.0)); return 0.5 * (e + 1.0 / e); }
float sinhf(float x) { float e = exp(min(abs(x), 88.0)); return sign(x) * 0.5 * (e - 1.0 / e); }
vec2 csin(vec2 a) { return vec2(sin(a.x) * coshf(a.y), cos(a.x) * sinhf(a.y)); }
vec2 ccos(vec2 a) { return vec2(cos(a.x) * coshf(a.y), -sin(a.x) * sinhf(a.y)); }
vec2 ctan(vec2 a) { return cdiv(csin(a), ccos(a)); }
vec2 csinh(vec2 a) { return vec2(sinhf(a.x) * cos(a.y), coshf(a.x) * sin(a.y)); }
vec2 ccosh(vec2 a) { return vec2(coshf(a.x) * cos(a.y), sinhf(a.x) * sin(a.y)); }
vec2 ctanh(vec2 a) { return cdiv(csinh(a), ccosh(a)); }

// Lanczos (g = 7, n = 9), Re z >= 1/2.
vec2 cgammaRight(vec2 z) {
  z.x -= 1.0;
  vec2 x = vec2(0.99999999999980993, 0.0);
  x += cdiv(vec2(676.5203681218851, 0.0), z + vec2(1.0, 0.0));
  x += cdiv(vec2(-1259.1392167224028, 0.0), z + vec2(2.0, 0.0));
  x += cdiv(vec2(771.32342877765313, 0.0), z + vec2(3.0, 0.0));
  x += cdiv(vec2(-176.61502916214059, 0.0), z + vec2(4.0, 0.0));
  x += cdiv(vec2(12.507343278686905, 0.0), z + vec2(5.0, 0.0));
  x += cdiv(vec2(-0.13857109526572012, 0.0), z + vec2(6.0, 0.0));
  x += cdiv(vec2(9.9843695780195716e-6, 0.0), z + vec2(7.0, 0.0));
  x += cdiv(vec2(1.5056327351493116e-7, 0.0), z + vec2(8.0, 0.0));
  vec2 t = z + vec2(7.5, 0.0);
  // sqrt(2 pi) t^(z + 1/2) e^(-t) x, computed through logs to avoid overflow.
  vec2 lg = cmul(z + vec2(0.5, 0.0), clog(t)) - t;
  return cmul(cexp(lg) * 2.5066282746310002, x);
}
vec2 cgamma(vec2 z) {
  if (z.x >= 0.5) return cgammaRight(z);
  return cdiv(vec2(PI, 0.0), cmul(csin(PI * z), cgammaRight(vec2(1.0, 0.0) - z)));
}

// zeta by Euler-Maclaurin for Re s >= 0.
vec2 czetaEM(vec2 s) {
  int N = int(min(abs(s.y) / 4.0 + 10.0, 60.0));
  vec2 sum = vec2(0.0);
  for (int n = 1; n < 64; n++) {
    if (n >= N) break;
    sum += cexp(-s * log(float(n)));
  }
  float fN = float(N);
  vec2 Ns = cexp(-s * log(fN));
  sum += cdiv(Ns * fN, s - vec2(1.0, 0.0));
  sum += 0.5 * Ns;
  vec2 rising = s;
  vec2 npow = Ns / fN;
  float invN2 = 1.0 / (fN * fN);
  float B[6] = float[6](1.0 / 12.0, -1.0 / 720.0, 1.0 / 30240.0, -1.0 / 1209600.0, 1.0 / 47900160.0, -691.0 / 1307674368000.0);
  for (int k = 0; k < 6; k++) {
    sum += B[k] * cmul(rising, npow);
    rising = cmul(rising, cmul(s + vec2(float(2 * k + 1), 0.0), s + vec2(float(2 * k + 2), 0.0)));
    npow *= invN2;
  }
  return sum;
}
vec2 czeta(vec2 s) {
  if (s.x >= 0.0) return czetaEM(s);
  vec2 r = vec2(1.0, 0.0) - s;
  // 2^s pi^(s-1) sin(pi s / 2) Gamma(1 - s) zeta(1 - s), with the powers through one exponential.
  vec2 lg = s * log(2.0) + (s - vec2(1.0, 0.0)) * log(PI);
  return cmul(cmul(cexp(lg), csin(0.5 * PI * s)), cmul(cgammaRight(r), czetaEM(r)));
}
vec2 ceta(vec2 s) { return cmul(vec2(1.0, 0.0) - cexp((vec2(1.0, 0.0) - s) * log(2.0)), czeta(s)); }
vec2 cxi(vec2 s) {
  vec2 h = 0.5 * s;
  return cmul(cmul(0.5 * cmul(s, s - vec2(1.0, 0.0)), cexp(-h * log(PI))), cmul(cgamma(h), czeta(s)));
}
`;

/**
 * Colour maps. `scheme`: 0 = perceptual (OKLCH wheel, the default), 1 = classic HSV.
 * `mode`: 0 = phase, 1 = enhanced phase (modulus rings and isochromatic lines), 2 = conformal grid.
 */
export const COLOUR_GLSL = /* glsl */ `
vec3 srgb(vec3 lin) {
  vec3 c = clamp(lin, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 oklch(float L, float C, float h) {
  float a = C * cos(h), b = C * sin(h);
  float l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  float m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  float s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  float l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  return srgb(vec3(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
                   -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
                   -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s));
}
vec3 hsv(float h) {
  vec3 k = mod(vec3(5.0, 3.0, 1.0) + h * 6.0, 6.0);
  return 1.0 - max(min(min(k, 4.0 - k), 1.0), 0.0);
}
vec3 wheel(float t, int scheme) {
  // t = arg / (2 pi), in (-1/2, 1/2]; red at arg 0 in both schemes.
  if (scheme == 1) return hsv(fract(t));
  return oklch(0.74, 0.135, t * 2.0 * PI + 0.45);
}
vec3 colourOf(vec2 w, int mode, int scheme, float gridStep) {
  if (any(isnan(w))) return vec3(0.6);
  float r = length(w);
  if (r > 1e25 || isinf(r)) return vec3(1.0);
  float t = atan(w.y, w.x) / (2.0 * PI);
  vec3 col = wheel(t, scheme);
  if (mode == 1) {
    float m = log2(max(r, 1e-30));
    float saw = fract(m);
    col *= 0.78 + 0.22 * saw;
    float k = t * 12.0;
    float d = abs(k - floor(k + 0.5));
    float fw = fwidth(k);
    col *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 1.2 * fw, d));
  } else if (mode == 2) {
    vec2 g = w / gridStep;
    vec2 d = abs(g - floor(g + 0.5));
    vec2 fw = fwidth(g);
    float line = 1.0 - min(smoothstep(0.0, 1.4 * fw.x, d.x), smoothstep(0.0, 1.4 * fw.y, d.y));
    col = mix(vec3(1.0), col, 0.55);
    col = mix(col, vec3(0.08), 0.85 * line);
  }
  return col;
}
`;

const UNARY: Record<string, string> = {
  exp: 'cexp',
  log: 'clog',
  sqrt: 'csqrt',
  sin: 'csin',
  cos: 'ccos',
  tan: 'ctan',
  sinh: 'csinh',
  cosh: 'ccosh',
  tanh: 'ctanh',
  conj: 'cconj',
  gamma: 'cgamma',
  zeta: 'czeta',
  eta: 'ceta',
  xi: 'cxi',
};

const num = (x: number) => {
  if (!Number.isFinite(x)) return x > 0 ? '1e30' : '-1e30';
  const s = String(x);
  return /[.e]/.test(s) ? s : s + '.0';
};

/** GLSL for `vec2 f(vec2 z)`; `variable` names the free variable, `params` the uniforms. */
export function compileGlsl(node: Node, variable = 'z', params: string[] = []): { source: string; uniforms: string[] } {
  const lines: string[] = [];
  let tmp = 0;
  const fresh = () => `t${tmp++}`;
  const scope = new Map<string, string>([[variable, 'z']]);
  for (const p of params) scope.set(p, `u_${p}`);

  function emit(n: Node, indent: string): string {
    switch (n.kind) {
      case 'num':
        return `vec2(${num(n.re)}, ${num(n.im)})`;
      case 'var': {
        const g = scope.get(n.name);
        if (!g) throw new Error(`unbound ${n.name}`);
        return g;
      }
      case 'neg': {
        const a = emit(n.arg, indent);
        const t = fresh();
        lines.push(`${indent}vec2 ${t} = -${a};`);
        return t;
      }
      case 'bin': {
        const a = emit(n.a, indent);
        if (n.op === '^' && n.b.kind === 'num' && n.b.im === 0 && Number.isInteger(n.b.re) && Math.abs(n.b.re) <= 64) {
          let k = Math.abs(n.b.re);
          const t = fresh();
          if (k === 0) {
            lines.push(`${indent}vec2 ${t} = vec2(1.0, 0.0);`);
            return t;
          }
          // Binary exponentiation, unrolled.
          let acc: string | null = null;
          let base = a;
          while (k > 0) {
            if (k & 1) {
              if (acc === null) acc = base;
              else {
                const u = fresh();
                lines.push(`${indent}vec2 ${u} = cmul(${acc}, ${base});`);
                acc = u;
              }
            }
            k >>= 1;
            if (k > 0) {
              const u = fresh();
              lines.push(`${indent}vec2 ${u} = cmul(${base}, ${base});`);
              base = u;
            }
          }
          lines.push(`${indent}vec2 ${t} = ${n.b.re < 0 ? `cdiv(vec2(1.0, 0.0), ${acc})` : acc};`);
          return t;
        }
        const b = emit(n.b, indent);
        const t = fresh();
        const expr = n.op === '+' ? `${a} + ${b}` : n.op === '-' ? `${a} - ${b}` : n.op === '*' ? `cmul(${a}, ${b})` : n.op === '/' ? `cdiv(${a}, ${b})` : `cpow(${a}, ${b})`;
        lines.push(`${indent}vec2 ${t} = ${expr};`);
        return t;
      }
      case 'call': {
        const a = emit(n.args[0]!, indent);
        const t = fresh();
        const expr =
          n.fn === 're' ? `vec2(${a}.x, 0.0)` : n.fn === 'im' ? `vec2(${a}.y, 0.0)` : n.fn === 'abs' ? `vec2(length(${a}), 0.0)` : n.fn === 'arg' ? `vec2(carg(${a}), 0.0)` : `${UNARY[n.fn]}(${a})`;
        lines.push(`${indent}vec2 ${t} = ${expr};`);
        return t;
      }
      case 'loop': {
        const acc = fresh();
        const k = fresh();
        const iv = fresh();
        lines.push(`${indent}vec2 ${acc} = vec2(${n.op === 'sum' ? '0.0' : '1.0'}, 0.0);`);
        lines.push(`${indent}for (int ${k} = ${n.from}; ${k} <= ${n.to}; ${k}++) {`);
        lines.push(`${indent}  vec2 ${iv} = vec2(float(${k}), 0.0);`);
        const saved = scope.get(n.index);
        scope.set(n.index, iv);
        const body = emit(n.body, indent + '  ');
        if (saved === undefined) scope.delete(n.index);
        else scope.set(n.index, saved);
        lines.push(`${indent}  ${acc} = ${n.op === 'sum' ? `${acc} + ${body}` : `cmul(${acc}, ${body})`};`);
        lines.push(`${indent}}`);
        return acc;
      }
    }
  }

  const result = emit(node, '  ');
  const uniforms = params.map((p) => `uniform vec2 u_${p};`);
  return { source: `${uniforms.join('\n')}\nvec2 f(vec2 z) {\n${lines.join('\n')}\n  return ${result};\n}\n`, uniforms: params };
}
