/**
 * Special functions in Float64: Gamma (Lanczos), zeta (Euler–Maclaurin with the functional equation),
 * the completed zeta function ξ, Hardy's Z(t) and the Riemann–Siegel theta function.
 */
import { add, c, div, exp, log, mul, pow, scale, sin, sub, type C, ONE, abs, powi } from './complex.ts';

// Lanczos approximation, g = 7, n = 9 (Numerical Recipes / Godfrey): about 15 digits for Re z ≥ 1/2.
const G = 7;
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

export function gamma(z: C): C {
  if (z.re < 0.5) {
    // Reflection: Γ(z) Γ(1 − z) = π / sin(πz).
    return div(c(Math.PI), mul(sin(scale(z, Math.PI)), gamma(sub(ONE, z))));
  }
  const zz = sub(z, ONE);
  let x = c(LANCZOS[0]!);
  for (let i = 1; i < G + 2; i++) x = add(x, div(c(LANCZOS[i]!), add(zz, c(i))));
  const t = add(zz, c(G + 0.5));
  // √(2π) t^(z − 1/2) e^(−t) x
  return mul(scale(mul(pow(t, add(zz, c(0.5))), exp(scale(t, -1))), Math.sqrt(2 * Math.PI)), x);
}

/** log Γ(z) for Re z > 0 via Stirling's series (used for the Riemann–Siegel theta). */
export function logGamma(z: C): C {
  if (z.re < 7) {
    // Shift up: log Γ(z) = log Γ(z + n) − Σ log(z + k).
    let acc = c(0);
    let w = z;
    while (w.re < 7) {
      acc = add(acc, log(w));
      w = add(w, ONE);
    }
    return sub(logGamma(w), acc);
  }
  const zinv = div(ONE, z);
  const z2 = mul(zinv, zinv);
  // (z − 1/2) log z − z + log(2π)/2 + 1/(12z) − 1/(360z³) + 1/(1260z⁵) − 1/(1680 z⁷)
  let s = sub(mul(sub(z, c(0.5)), log(z)), z);
  s = add(s, c(0.5 * Math.log(2 * Math.PI)));
  let term = zinv;
  const coeffs = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188];
  for (const k of coeffs) {
    s = add(s, scale(term, k));
    term = mul(term, z2);
  }
  return s;
}

// B_{2k} / (2k)! for k = 1..8.
const B2K_OVER_FACT = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000, 1 / 74724249600, -3617 / 10670622842880000];

/** ζ(s) by Euler–Maclaurin summation, used for Re s ≥ 0 (s ≠ 1). */
function zetaEM(s: C): C {
  const N = Math.max(10, Math.ceil(Math.abs(s.im) / 2) + 10);
  let sum = c(0);
  for (let n = 1; n < N; n++) sum = add(sum, exp(scale(s, -Math.log(n))));
  const Nc = c(N);
  const Ns = exp(scale(s, -Math.log(N))); // N^{-s}
  // + N^{1−s}/(s − 1) + N^{−s}/2
  sum = add(sum, div(scale(Ns, N), sub(s, ONE)));
  sum = add(sum, scale(Ns, 0.5));
  // + Σ B_{2k}/(2k)! · s(s+1)…(s+2k−2) · N^{−s−2k+1}
  let rising = s; // s(s+1)…(s+2k−2), starts at k = 1: s
  let npow = div(Ns, Nc); // N^{−s−1}
  const invN2 = 1 / (N * N);
  for (let k = 0; k < B2K_OVER_FACT.length; k++) {
    sum = add(sum, scale(mul(rising, npow), B2K_OVER_FACT[k]!));
    rising = mul(rising, mul(add(s, c(2 * k + 1)), add(s, c(2 * k + 2))));
    npow = scale(npow, invN2);
  }
  return sum;
}

/** The Riemann zeta function on the whole plane (pole at s = 1). */
export function zeta(s: C): C {
  if (s.re === 1 && s.im === 0) return c(Infinity, 0);
  if (s.re >= 0) return zetaEM(s);
  // Functional equation: ζ(s) = 2^s π^{s−1} sin(πs/2) Γ(1 − s) ζ(1 − s).
  const one_s = sub(ONE, s);
  const f = mul(mul(pow(c(2), s), pow(c(Math.PI), sub(s, ONE))), mul(sin(scale(s, Math.PI / 2)), gamma(one_s)));
  return mul(f, zetaEM(one_s));
}

/** The alternating zeta function η(s) = Σ (−1)^{n−1} n^{−s} = (1 − 2^{1−s}) ζ(s). */
export function eta(s: C): C {
  return mul(sub(ONE, pow(c(2), sub(ONE, s))), zeta(s));
}

/** ξ(s) = ½ s (s − 1) π^{−s/2} Γ(s/2) ζ(s): entire, and ξ(s) = ξ(1 − s). */
export function xi(s: C): C {
  if (abs(sub(s, ONE)) < 1e-9 || abs(s) < 1e-9) return c(0.5);
  const half = scale(s, 0.5);
  return mul(mul(scale(mul(s, sub(s, ONE)), 0.5), pow(c(Math.PI), scale(half, -1))), mul(gamma(half), zeta(s)));
}

/** The Riemann–Siegel theta function θ(t) = arg Γ(1/4 + it/2) − (t/2) log π (continuous in t). */
export function rsTheta(t: number): number {
  return logGamma(c(0.25, t / 2)).im - (t / 2) * Math.log(Math.PI);
}

/** Hardy's Z(t) = e^{iθ(t)} ζ(1/2 + it): real, and |Z(t)| = |ζ(1/2 + it)|. */
export function hardyZ(t: number): number {
  const z = zeta(c(0.5, t));
  const th = rsTheta(t);
  return z.re * Math.cos(th) - z.im * Math.sin(th);
}

/** Zeros of Z(t) on (a, b], by sign changes on a grid of step h and bisection. */
export function zerosOfZ(a: number, b: number, h = 0.05): number[] {
  const out: number[] = [];
  let t0 = a;
  let z0 = hardyZ(t0);
  for (let t1 = a + h; t1 <= b + 1e-12; t1 += h) {
    const z1 = hardyZ(t1);
    if (z0 === 0) out.push(t0);
    else if (z0 * z1 < 0) {
      let lo = t0;
      let hi = t1;
      let zl = z0;
      for (let k = 0; k < 60; k++) {
        const m = (lo + hi) / 2;
        const zm = hardyZ(m);
        if (zl * zm <= 0) hi = m;
        else {
          lo = m;
          zl = zm;
        }
      }
      out.push((lo + hi) / 2);
    }
    t0 = t1;
    z0 = z1;
  }
  return out;
}

/** The Riemann–von Mangoldt main term: N(T) ≈ θ(T)/π + 1. */
export const zeroCountEstimate = (T: number): number => rsTheta(T) / Math.PI + 1;

/** Euler–Maclaurin partial sum Σ_{n ≤ N} n^{−s} as a list of points (for the spiral pictures). */
export function partialSums(s: C, N: number): C[] {
  const pts: C[] = [c(0)];
  let acc = c(0);
  for (let n = 1; n <= N; n++) {
    acc = add(acc, exp(scale(s, -Math.log(n))));
    pts.push(acc);
  }
  return pts;
}

export { powi };
