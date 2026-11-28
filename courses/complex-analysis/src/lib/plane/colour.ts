/**
 * The phase colour wheel in JavaScript, matching COLOUR_GLSL exactly (used for legends, 3D vertex
 * colours and the CPU fallback).
 */
import type { C } from '$lib/complex/complex';

export type Scheme = 'perceptual' | 'classic';

const toSrgb = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
};

export function oklch(L: number, Cc: number, h: number): [number, number, number] {
  const a = Cc * Math.cos(h);
  const b = Cc * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return [
    toSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

function hsv(h: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h * 6) % 6;
    return 1 - Math.max(Math.min(k, 4 - k, 1), 0);
  };
  return [f(5), f(3), f(1)];
}

/** Colour (0–1 RGB) for the phase t = arg / 2π. */
export function wheel(t: number, scheme: Scheme): [number, number, number] {
  if (scheme === 'classic') return hsv(((t % 1) + 1) % 1);
  return oklch(0.74, 0.135, t * 2 * Math.PI + 0.45);
}

/** Colour of a value w: phase hue, with modulus shading when `enhanced`. */
export function colourOf(w: C, scheme: Scheme, enhanced = true): [number, number, number] {
  if (Number.isNaN(w.re) || Number.isNaN(w.im)) return [0.6, 0.6, 0.6];
  const r = Math.hypot(w.re, w.im);
  if (!Number.isFinite(r) || r > 1e25) return [1, 1, 1];
  const t = Math.atan2(w.im, w.re) / (2 * Math.PI);
  const col = wheel(t, scheme);
  if (!enhanced) return col;
  const m = Math.log2(Math.max(r, 1e-30));
  const k = 0.78 + 0.22 * (m - Math.floor(m));
  return [col[0] * k, col[1] * k, col[2] * k];
}

export const css = ([r, g, b]: [number, number, number]) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
