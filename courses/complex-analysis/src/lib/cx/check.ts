/**
 * Property checks for "construct" exercises. They use the argument principle and sampling, so any
 * correct answer passes. Messages are HTML-safe plain text.
 */
import { abs, arg, c, div, sub, type C } from '$lib/complex/complex';
import { fn } from './js';
import { CxError } from './parse';

export type ConstructCheck =
  | { kind: 'zeros-poles'; zeros?: [number, number, number?][]; poles?: [number, number, number?][]; radius?: number }
  | { kind: 'equal'; upToConstant?: boolean }
  | { kind: 'points'; pairs: [number, number, number, number][] }
  | { kind: 'disc-to-half-plane' };

/** Winding number of f around 0 along the circle |z − a| = r. */
export function winding(f: (z: C) => C, a: C, r: number, n = 2048): number {
  let total = 0;
  let prev = f(c(a.re + r, a.im));
  for (let k = 1; k <= n; k++) {
    const t = (2 * Math.PI * k) / n;
    const w = f(c(a.re + r * Math.cos(t), a.im + r * Math.sin(t)));
    if (!Number.isFinite(w.re) || !Number.isFinite(w.im) || abs(w) === 0) return NaN;
    let d = arg(w) - arg(prev);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    total += d;
    prev = w;
  }
  return total / (2 * Math.PI);
}

// Deterministic pseudo-random sample points.
function samples(n: number, R: number): C[] {
  let s = 12345;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  return Array.from({ length: n }, () => c((rnd() * 2 - 1) * R, (rnd() * 2 - 1) * R));
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function checkConstruct(src: string, answer: string, check: ConstructCheck, variable = 'z'): { ok: boolean; msg: string } {
  let f: (z: C) => C;
  try {
    f = fn(src, { variables: [variable] });
  } catch (e) {
    return { ok: false, msg: e instanceof CxError ? `That does not parse: ${e.message}.` : 'That does not parse.' };
  }

  switch (check.kind) {
    case 'zeros-poles': {
      const zeros = (check.zeros ?? []).map(([re, im, m]) => ({ z: c(re, im), m: m ?? 1 }));
      const poles = (check.poles ?? []).map(([re, im, m]) => ({ z: c(re, im), m: -(m ?? 1) }));
      const all = [...zeros, ...poles];
      // Small circles: radius a third of the smallest gap (and at most 0.2).
      let rho = 0.2;
      for (const a of all) for (const b of all) if (a !== b) rho = Math.min(rho, abs(sub(a.z, b.z)) / 3);
      for (const p of all) {
        const w = Math.round(winding(f, p.z, rho));
        if (w !== p.m) {
          const want = p.m > 0 ? `a zero of order ${p.m}` : `a pole of order ${-p.m}`;
          const got = w > 0 ? `a zero of order ${w}` : w < 0 ? `a pole of order ${-w}` : 'neither a zero nor a pole';
          return { ok: false, msg: `At ${fmtPt(p.z)} it should have ${want}; yours has ${got}.` };
        }
      }
      const R = check.radius ?? 3;
      const total = Math.round(winding(f, c(0), R));
      const want = all.reduce((s, p) => s + p.m, 0);
      if (total !== want) {
        const extra = total - want;
        return { ok: false, msg: `Inside |z| = ${R} it has ${extra > 0 ? plural(extra, 'more zero') + ' (or fewer poles)' : plural(-extra, 'more pole') + ' (or fewer zeros)'} than asked for.` };
      }
      return { ok: true, msg: 'Checked with the argument principle: exactly the right zeros and poles inside |z| = ' + R + '.' };
    }
    case 'equal': {
      const g = fn(answer, { variables: [variable] });
      const pts = samples(24, 1.5);
      let k: C | null = null;
      for (const z of pts) {
        const a = f(z);
        const b = g(z);
        if (!Number.isFinite(b.re) || abs(b) > 1e8 || abs(b) < 1e-8) continue;
        if (check.upToConstant) {
          const r = div(a, b);
          if (!k) k = r;
          else if (abs(sub(r, k)) > 1e-6 * Math.max(1, abs(k))) return { ok: false, msg: 'Not quite: it does not agree with a function of the right kind at some points.' };
        } else if (abs(sub(a, b)) > 1e-6 * Math.max(1, abs(b))) {
          return { ok: false, msg: `Not quite: at ${variable} = ${fmtPt(z)} yours gives ${fmtPt(a)}, but it should give ${fmtPt(b)}.` };
        }
      }
      if (check.upToConstant && k && abs(k) < 1e-9) return { ok: false, msg: 'That is zero everywhere.' };
      return { ok: true, msg: 'Correct (checked at 24 points).' };
    }
    case 'points': {
      for (const [zr, zi, wr, wi] of check.pairs) {
        const w = f(c(zr, zi));
        const target = c(wr, wi);
        const ok = !Number.isFinite(wr) ? !Number.isFinite(w.re) || abs(w) > 1e9 : abs(sub(w, target)) < 1e-6 * Math.max(1, abs(target));
        if (!ok) return { ok: false, msg: `It sends ${fmtPt(c(zr, zi))} to ${fmtPt(w)}, not to ${Number.isFinite(wr) ? fmtPt(target) : '∞'}.` };
      }
      return { ok: true, msg: 'Correct: every point goes where it should.' };
    }
    case 'disc-to-half-plane': {
      for (const z of samples(40, 0.7)) {
        if (abs(z) >= 0.99) continue;
        const w = f(z);
        if (!(w.im > 0)) return { ok: false, msg: `The point ${fmtPt(z)} inside the disc goes to ${fmtPt(w)}, which is not in the upper half-plane.` };
      }
      for (let k = 0; k < 24; k++) {
        const t = (2 * Math.PI * (k + 0.37)) / 24;
        const w = f(c(Math.cos(t), Math.sin(t)));
        if (Number.isFinite(w.re) && abs(w) < 1e6 && Math.abs(w.im) > 1e-6 * Math.max(1, abs(w))) return { ok: false, msg: `The point ${fmtPt(c(Math.cos(t), Math.sin(t)))} on the circle should land on the real line, but goes to ${fmtPt(w)}.` };
      }
      for (const z of samples(40, 3)) {
        if (abs(z) <= 1.05) continue;
        const w = f(z);
        if (!(w.im < 0)) return { ok: false, msg: `Points outside the disc should land in the lower half-plane, but ${fmtPt(z)} goes to ${fmtPt(w)}. (Is it one-to-one?)` };
      }
      return { ok: true, msg: 'Correct: the disc goes onto the upper half-plane and the circle onto the real line.' };
    }
  }
}

function fmtPt(z: C): string {
  const r = (x: number) => (Math.abs(x) < 5e-4 ? '0' : Number(x.toFixed(3)).toString().replace('-', '−'));
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '∞';
  if (Math.abs(z.im) < 5e-4) return r(z.re);
  if (Math.abs(z.re) < 5e-4) return `${r(z.im)}i`;
  return `${r(z.re)} ${z.im < 0 ? '−' : '+'} ${r(Math.abs(z.im))}i`;
}
