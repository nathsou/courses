/**
 * Complex arithmetic in Float64. Values are immutable `{ re, im }` objects; hot loops that need
 * speed use the plain-number helpers in the widgets themselves.
 */

export interface C {
  re: number;
  im: number;
}

export const c = (re: number, im = 0): C => ({ re, im });
export const ZERO: C = c(0);
export const ONE: C = c(1);
export const I: C = c(0, 1);

export const add = (a: C, b: C): C => c(a.re + b.re, a.im + b.im);
export const sub = (a: C, b: C): C => c(a.re - b.re, a.im - b.im);
export const neg = (a: C): C => c(-a.re, -a.im);
export const mul = (a: C, b: C): C => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const scale = (a: C, k: number): C => c(a.re * k, a.im * k);
export const conj = (a: C): C => c(a.re, -a.im);
export const abs = (a: C): number => Math.hypot(a.re, a.im);
export const abs2 = (a: C): number => a.re * a.re + a.im * a.im;
export const arg = (a: C): number => Math.atan2(a.im, a.re);
export const polar = (r: number, t: number): C => c(r * Math.cos(t), r * Math.sin(t));

export function div(a: C, b: C): C {
  // Smith's algorithm: avoids overflow when |b| is large or small.
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    if (b.re === 0 && b.im === 0) return c(a.re === 0 && a.im === 0 ? NaN : Infinity, a.im === 0 ? 0 : Infinity);
    const r = b.im / b.re;
    const d = b.re + b.im * r;
    return c((a.re + a.im * r) / d, (a.im - a.re * r) / d);
  }
  const r = b.re / b.im;
  const d = b.re * r + b.im;
  return c((a.re * r + a.im) / d, (a.im * r - a.re) / d);
}

export const inv = (a: C): C => div(ONE, a);

export const exp = (a: C): C => polar(Math.exp(a.re), a.im);
/** Principal logarithm: imaginary part in (−π, π]. */
export const log = (a: C): C => c(Math.log(abs(a)), arg(a));
/** Logarithm with the branch cut along the ray at angle `cut`: imaginary part in (cut − 2π, cut]. */
export function logBranch(a: C, cut: number): C {
  let t = arg(a);
  while (t > cut) t -= 2 * Math.PI;
  while (t <= cut - 2 * Math.PI) t += 2 * Math.PI;
  return c(Math.log(abs(a)), t);
}
export function sqrt(a: C): C {
  const r = abs(a);
  if (r === 0) return ZERO;
  const re = Math.sqrt((r + Math.abs(a.re)) / 2);
  const im = a.im / (2 * re);
  return a.re >= 0 ? c(re, im) : c(Math.abs(im), a.im >= 0 ? re : -re);
}

/** Integer power by repeated squaring (exact near the branch cut of log). */
export function powi(a: C, n: number): C {
  if (n < 0) return inv(powi(a, -n));
  let result = ONE;
  let base = a;
  while (n > 0) {
    if (n & 1) result = mul(result, base);
    base = mul(base, base);
    n >>= 1;
  }
  return result;
}

/** Principal power a^b = exp(b log a), with 0^b = 0 for Re b > 0. */
export function pow(a: C, b: C): C {
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 64) return powi(a, b.re);
  if (a.re === 0 && a.im === 0) return b.re > 0 ? ZERO : c(Infinity, 0);
  return exp(mul(b, log(a)));
}

export const sin = (a: C): C => c(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
export const cos = (a: C): C => c(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
export const tan = (a: C): C => div(sin(a), cos(a));
export const sinh = (a: C): C => c(Math.sinh(a.re) * Math.cos(a.im), Math.cosh(a.re) * Math.sin(a.im));
export const cosh = (a: C): C => c(Math.cosh(a.re) * Math.cos(a.im), Math.sinh(a.re) * Math.sin(a.im));
export const tanh = (a: C): C => div(sinh(a), cosh(a));

export const eq = (a: C, b: C, tol = 1e-12): boolean => abs(sub(a, b)) <= tol * Math.max(1, abs(a), abs(b));

/** Format for readouts: "0.500 − 1.250i". */
export function fmt(a: C, digits = 3): string {
  if (!Number.isFinite(a.re) || !Number.isFinite(a.im)) return '∞';
  const f = (x: number) => {
    const s = x.toFixed(digits);
    return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
  };
  const re = f(a.re);
  const im = f(Math.abs(a.im));
  const sign = a.im < 0 && Number(im) !== 0 ? '−' : '+';
  return `${re.replace('-', '−')} ${sign} ${im}i`;
}

/** Stereographic projection onto the unit sphere (north pole ↔ ∞). */
export function toSphere(z: C): [number, number, number] {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return [0, 0, 1];
  const r2 = abs2(z);
  return [(2 * z.re) / (1 + r2), (2 * z.im) / (1 + r2), (r2 - 1) / (r2 + 1)];
}
export function fromSphere([x, y, zz]: [number, number, number]): C {
  if (zz >= 1 - 1e-15) return c(Infinity, 0);
  return c(x / (1 - zz), y / (1 - zz));
}
