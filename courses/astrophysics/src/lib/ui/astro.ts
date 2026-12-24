// Painters for the physical objects that turn up in many Canvas2D figures: stars, glowing nebulae and
// supernova remnants. Each one is shaded per pixel once, cached as a small sprite, and then only blitted.
// They glow, so draw them on `SPACE.bg` (a window onto space, the same in both themes).

import { blackbodyRGB } from '../physics/blackbody';

/** Ink colours for a figure that is a view of space, whatever the page's theme. */
export const SPACE = { bg: '#05060c', fg: '#eef0f6', muted: '#b4b8c6', faint: 'rgba(200,210,235,0.42)' };

// --- 3D value noise -------------------------------------------------------------------------
const PERM = new Uint8Array(512);
{
  let s = 1234567;
  for (let i = 0; i < 256; i++) PERM[i] = i;
  for (let i = 255; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = (s >>> 8) % (i + 1), t = PERM[i];
    PERM[i] = PERM[j]; PERM[j] = t;
  }
  for (let i = 0; i < 256; i++) PERM[i + 256] = PERM[i];
}
function noise(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const xi = X & 255, yi = Y & 255, zi = Z & 255;
  const a = PERM[xi] + yi, b = PERM[(xi + 1) & 255] + yi;
  const a0 = PERM[a & 255] + zi, a1 = PERM[(a + 1) & 255] + zi, b0 = PERM[b & 255] + zi, b1 = PERM[(b + 1) & 255] + zi;
  const l = (p: number, q: number, t: number) => p + (q - p) * t;
  return l(
    l(l(PERM[a0], PERM[b0], u), l(PERM[a1], PERM[b1], u), v),
    l(l(PERM[a0 + 1], PERM[b0 + 1], u), l(PERM[a1 + 1], PERM[b1 + 1], u), v), w) / 255;
}
function fbm(x: number, y: number, z: number, octaves: number): number {
  let sum = 0, amp = 0.5, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y, z); norm += amp;
    x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; amp *= 0.55;
  }
  return sum / norm;
}

// --- sprites ----------------------------------------------------------------------------------
const SIZE = 320; // texels across a sprite's diameter
const sprites = new Map<string, HTMLCanvasElement>();
/** Shade a unit disc: `shade(x, y, r, out)` writes r, g, b in 0..1 and alpha. A few recent sprites are kept. */
function sprite(key: string, shade: (x: number, y: number, r: number, out: Float64Array) => void): HTMLCanvasElement {
  const hit = sprites.get(key);
  if (hit) return hit;
  if (sprites.size > 40) sprites.delete(sprites.keys().next().value!);
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(SIZE, SIZE), out = new Float64Array(4), h = SIZE / 2;
  for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k += 4) {
    const x = (i + 0.5 - h) / (h - 1), y = (j + 0.5 - h) / (h - 1), r = Math.hypot(x, y);
    if (r > 1 + 1.5 / h) continue;
    shade(x, y, r, out);
    img.data[k] = 255 * out[0]; img.data[k + 1] = 255 * out[1]; img.data[k + 2] = 255 * out[2];
    img.data[k + 3] = 255 * out[3] * Math.min(1, Math.max(0, (1 - r) * h + 0.5));
  }
  ctx.putImageData(img, 0, 0);
  sprites.set(key, cv);
  return cv;
}
function blit(ctx: CanvasRenderingContext2D, cv: HTMLCanvasElement, x: number, y: number, r: number) {
  const R = r * (SIZE / 2) / (SIZE / 2 - 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cv, x - R, y - R, 2 * R, 2 * R);
}

// The granulation pattern is the same for every temperature, so it is computed once per cell size.
const granules = new Map<number, Float32Array>();
function granulation(cells: number): Float32Array {
  let f = granules.get(cells);
  if (f) return f;
  f = new Float32Array(SIZE * SIZE);
  const h = SIZE / 2;
  for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k++) {
    const x = (i + 0.5 - h) / (h - 1), y = (j + 0.5 - h) / (h - 1), z2 = 1 - x * x - y * y;
    if (z2 < 0) continue;
    const z = Math.sqrt(z2), q = cells;
    // ridged noise: bright cells separated by darker, narrower lanes
    f[k] = 2 * Math.min(Math.abs(fbm(x * q + 40, y * q + 40, z * q + 40, 3) - 0.5) * 3.2, 1) - 0.75;
  }
  granules.set(cells, f);
  return f;
}

export interface StarOpts {
  /** Linear limb-darkening coefficient (0.6 is about right for the Sun in visible light). */
  limb?: number;
  /** Quadratic limb-darkening coefficient. */
  limb2?: number;
  /** Strength of the surface pattern, 0..1. */
  texture?: number;
  /** Convection cells across the disc: ~14 for a dwarf (still far fewer than in reality), ~3 for a supergiant. */
  cells?: number;
  /** Reach of the glow, in stellar radii (0 = no glow). */
  glow?: number;
  alpha?: number;
}

/**
 * A star as a camera with a dark filter would see it: limb-darkened, and redder at the limb, because we see
 * less deep, and therefore cooler, layers there (I ∝ T⁴ gives the local temperature).
 */
export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, T: number, o: StarOpts = {}) {
  const { limb = 0.6, limb2 = 0, texture = 0.3, cells = 14, glow = 2.2, alpha = 1 } = o;
  const Tk = Math.round(T / 100) * 100;
  const [cr, cg, cb] = blackbodyRGB(Tk);
  ctx.save();
  if (glow > 1 && r > 0.4) {
    const rgb = `${(cr * 255) | 0},${(cg * 255) | 0},${(cb * 255) | 0}`;
    const R = Math.max(r * glow, r + 5);
    const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, R);
    g.addColorStop(0, `rgba(${rgb},0.55)`); g.addColorStop(0.18, `rgba(${rgb},0.26)`);
    g.addColorStop(0.5, `rgba(${rgb},0.07)`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = alpha;
  if (r < 4) {
    ctx.fillStyle = `rgb(${(cr * 255) | 0},${(cg * 255) | 0},${(cb * 255) | 0})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  } else {
    const tex = r < 14 ? 0 : texture;
    const cv = sprite(`star|${Tk}|${limb.toFixed(2)}|${limb2.toFixed(2)}|${tex}|${cells}`, (px, py, pr, out) => {
      const m = 1 - Math.sqrt(Math.max(0, 1 - pr * pr));
      let I = 1 - limb * m - limb2 * m * m;
      if (tex) {
        const h = SIZE / 2, i = Math.min(SIZE - 1, Math.max(0, Math.round(px * (h - 1) + h - 0.5))), j = Math.min(SIZE - 1, Math.max(0, Math.round(py * (h - 1) + h - 0.5)));
        I *= 1 + 0.26 * tex * granulation(cells)[j * SIZE + i];
      }
      I = Math.max(I, 0.02);
      const [lr, lg, lb] = blackbodyRGB(Tk * Math.min(1.06, I ** 0.25));
      const e = Math.min(1, I) ** 0.6; // display curve
      out[0] = lr * e; out[1] = lg * e; out[2] = lb * e; out[3] = 1;
    });
    blit(ctx, cv, x, y, r);
  }
  ctx.restore();
}

/**
 * An H II region: a uniform ionised ball, so its brightness follows the length of the line of sight through it.
 * Doubly ionised oxygen (green-blue) survives only near the star; hydrogen's red Hα fills the rest.
 */
export function drawNebula(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha = 1) {
  const cv = sprite('hii', (px, py, pr, out) => {
    const chord = Math.sqrt(Math.max(0, 1 - pr * pr));
    const clumps = 0.55 + 0.9 * fbm(px * 3 + 9, py * 3 + 9, 1.5, 5);
    const dust = 1 - 0.55 * Math.max(0, Math.min(1, (fbm(px * 2.2 + 30, py * 2.2 + 4, 7, 4) - 0.52) * 7));
    const I = chord ** 0.8 * clumps * dust, o3 = Math.exp(-((pr / 0.5) ** 2));
    out[0] = 0.96 - 0.42 * o3; out[1] = 0.3 + 0.42 * o3; out[2] = 0.42 + 0.33 * o3;
    out[3] = Math.min(0.96, 0.85 * I);
  });
  ctx.save(); ctx.globalAlpha = alpha; blit(ctx, cv, x, y, r); ctx.restore();
}

// Sedov–Taylor interior for γ = 5/3: ρ/ρ_shock ≈ (r/R)^4.5, so the emission (∝ ρ²) sits just behind the shock.
// Integrated along the line of sight this gives the bright rim of a real remnant.
let rim: Float64Array | null = null;
function rimProfile(p: number): number {
  if (!rim) {
    rim = new Float64Array(201);
    for (let k = 0; k <= 200; k++) {
      const b = k / 200, zm = Math.sqrt(Math.max(0, 1 - b * b));
      for (let s = 0; s < 80; s++) { const z = zm * (s + 0.5) / 80; rim[k] += Math.hypot(b, z) ** 9 * zm / 80; }
    }
    const max = Math.max(...rim); for (let k = 0; k <= 200; k++) rim[k] /= max;
  }
  const f = Math.min(1, p) * 200, i = Math.min(199, Math.floor(f));
  return rim[i] + (rim[i + 1] - rim[i]) * (f - i);
}

/** A supernova remnant: hot X-ray bubble (`cooled` = 0) turning into a cold, filamentary shell (`cooled` = 1). */
export function drawRemnant(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cooled: number) {
  ctx.save();
  if (cooled < 1) {
    ctx.globalAlpha = 1 - cooled;
    blit(ctx, sprite('snr-hot', (px, py, pr, out) => {
      const e = rimProfile(pr), n = fbm(px * 5 + 3, py * 5 + 3, 2, 4);
      const I = e * (0.6 + 0.8 * n), core = Math.exp(-((pr / 0.55) ** 2)) * (0.35 + 0.5 * n);
      out[0] = Math.min(1, 0.35 + 0.65 * core * 2 + 0.25 * I); out[1] = Math.min(1, 0.55 * I + 0.42 * core + 0.12); out[2] = Math.min(1, 0.5 + 0.5 * I);
      out[3] = Math.min(1, 1.05 * I + 0.65 * core);
    }), x, y, r);
  }
  if (cooled > 0) {
    ctx.globalAlpha = cooled;
    blit(ctx, sprite('snr-cold', (px, py, pr, out) => {
      const z = Math.sqrt(Math.max(0, 1 - pr * pr));
      // sheets seen edge-on: thin ridges of noise on the front and back of the shell, brightest at the limb
      let f = 0;
      for (const s of [1, -1]) {
        const q = 4.6, wx = fbm(px * 2 + s * 5, py * 2 + 7, z * 2 * s + 3, 3) * 1.6;
        const n = fbm(px * q + wx + 20 * s, py * q + 13 + wx, z * s * q + 8, 4);
        f += Math.max(0, 1 - Math.abs(n - 0.5) * 26) ** 1.4;
      }
      const e = rimProfile(pr), I = f * (0.1 + 0.85 * e) + 0.3 * e;
      const teal = 0.75 * Math.min(1, Math.max(0, (fbm(px * 3.5 + 50, py * 3.5 + 2, 4, 3) - 0.36) * 3.2));
      out[0] = 0.98 - 0.55 * teal; out[1] = 0.5 + 0.28 * teal; out[2] = 0.46 + 0.36 * teal;
      out[3] = Math.min(1, I) * 0.95 + 0.03;
    }), x, y, r);
  }
  ctx.restore();
}

/** Sparse background stars, the same every time for the same canvas size. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, density = 1) {
  ctx.fillStyle = SPACE.bg; ctx.fillRect(0, 0, w, h);
  const n = Math.round((w * h) / 4200 * density);
  let s = 99;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, b = rnd() ** 6, c = rnd();
    ctx.globalAlpha = 0.16 + 0.6 * b;
    ctx.fillStyle = c < 0.3 ? '#ffd9b0' : c < 0.6 ? '#cfdcff' : '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 0.45 + 0.75 * b, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.restore();
}
