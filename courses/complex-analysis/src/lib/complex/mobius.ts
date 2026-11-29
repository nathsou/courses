/** Möbius transformations z ↦ (az + b)/(cz + d) as 2×2 complex matrices. */
import { add, c, div, mul, neg, sub, type C } from './complex';

export type Mobius = [C, C, C, C];

export const apply = ([a, b, cc, d]: Mobius, z: C): C => div(add(mul(a, z), b), add(mul(cc, z), d));
export const compose = ([a, b, cc, d]: Mobius, [e, f, g, h]: Mobius): Mobius => [add(mul(a, e), mul(b, g)), add(mul(a, f), mul(b, h)), add(mul(cc, e), mul(d, g)), add(mul(cc, f), mul(d, h))];
export const inverse = ([a, b, cc, d]: Mobius): Mobius => [d, neg(b), neg(cc), a];

/** The map sending z1, z2, z3 to 0, 1, ∞. */
function toStandard(z1: C, z2: C, z3: C): Mobius {
  const p = sub(z2, z3);
  const q = sub(z2, z1);
  return [p, neg(mul(z1, p)), q, neg(mul(z3, q))];
}

/** The unique Möbius map sending z_k to w_k (all finite and distinct). */
export function fromThree(z: [C, C, C], w: [C, C, C]): Mobius {
  return compose(inverse(toStandard(...w)), toStandard(...z));
}

/** Fixed points: solutions of c z² + (d − a) z − b = 0. */
export function fixedPoints([a, b, cc, d]: Mobius): C[] {
  if (Math.hypot(cc.re, cc.im) < 1e-12) {
    const dm = sub(d, a);
    return Math.hypot(dm.re, dm.im) < 1e-12 ? [] : [div(b, dm), c(Infinity)];
  }
  const B = sub(d, a);
  const disc = add(mul(B, B), mul(c(4), mul(cc, b)));
  const r = Math.hypot(disc.re, disc.im);
  const s = c(Math.sqrt((r + disc.re) / 2), Math.sign(disc.im || 1) * Math.sqrt(Math.max(0, (r - disc.re) / 2)));
  const two = mul(c(2), cc);
  return [div(add(neg(B), s), two), div(sub(neg(B), s), two)];
}
