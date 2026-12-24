/**
 * Colours for complex values: the hue shows the argument (red 0, yellow π/3, green 2π/3, cyan π, blue −2π/3,
 * magenta −π/3) and the lightness is chosen by the caller. All hues of one lightness look equally bright (OKLab), so
 * that light and dark mean the modulus only; in HSL, yellow and cyan would shine through whatever the modulus.
 */
const N = 720;

/** For each of N arguments, the direction (a, b) of its hue in OKLab. */
const HUES = (() => {
  const out = new Float64Array(2 * N);
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  for (let i = 0; i < N; i++) {
    const k = (n: number) => (n + (i / N) * 6) % 6;
    const ch = (n: number) => lin(1 - Math.max(0, Math.min(k(n), 4 - k(n), 1)));
    const [r, g, b] = [ch(5), ch(3), ch(1)];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const h = Math.hypot(A, B);
    out[2 * i] = A / h;
    out[2 * i + 1] = B / h;
  }
  return out;
})();

const byte = (x: number) => {
  const v = Math.min(1, Math.max(0, x));
  return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
};

/** RGB bytes for an argument (radians) at a lightness in [0, 1]. */
export function phaseColour(arg: number, lightness: number): [number, number, number] {
  const L = Math.min(1, Math.max(0, lightness));
  const i = (Math.round((arg / (2 * Math.PI)) * N) + 2 * N) % N;
  const chroma = 0.145 * Math.min(1, 3.4 * L * (1 - L) + 0.12);
  const a = HUES[2 * i]! * chroma;
  const b = HUES[2 * i + 1]! * chroma;
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [byte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), byte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), byte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

/** The colour wheel for a legend: arguments anticlockwise from the right. */
export const phaseWheel = `conic-gradient(from 90deg, ${Array.from({ length: 25 }, (_, i) => `rgb(${phaseColour(-(i / 24) * 2 * Math.PI, 0.7).join(' ')})`).join(', ')})`;
