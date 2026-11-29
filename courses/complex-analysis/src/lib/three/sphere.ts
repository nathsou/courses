/** Rotations of the sphere and the matching Möbius maps of the plane. */
import { c, fromSphere, toSphere, type C } from '$lib/complex/complex';
import { fromThree, type Mobius } from '$lib/complex/mobius';

export type V3 = [number, number, number];
export type Rot = number[]; // 3×3 row-major

export function rotation(axis: V3, angle: number): Rot {
  const l = Math.hypot(...axis) || 1;
  const [x, y, z] = [axis[0] / l, axis[1] / l, axis[2] / l];
  const C = Math.cos(angle);
  const S = Math.sin(angle);
  const t = 1 - C;
  return [t * x * x + C, t * x * y - S * z, t * x * z + S * y, t * x * y + S * z, t * y * y + C, t * y * z - S * x, t * x * z - S * y, t * y * z + S * x, t * z * z + C];
}
export const applyRot = (r: Rot, p: V3): V3 => [r[0]! * p[0] + r[1]! * p[1] + r[2]! * p[2], r[3]! * p[0] + r[4]! * p[1] + r[5]! * p[2], r[6]! * p[0] + r[7]! * p[1] + r[8]! * p[2]];
export const transpose = (r: Rot): Rot => [r[0]!, r[3]!, r[6]!, r[1]!, r[4]!, r[7]!, r[2]!, r[5]!, r[8]!];
export const mulRot = (a: Rot, b: Rot): Rot => Array.from({ length: 9 }, (_, k) => {
  const i = Math.floor(k / 3);
  const j = k % 3;
  return a[3 * i]! * b[j]! + a[3 * i + 1]! * b[3 + j]! + a[3 * i + 2]! * b[6 + j]!;
});

/** The Möbius map of the plane induced by rotating the sphere by r (through stereographic projection). */
export function mobiusOfRotation(r: Rot): Mobius {
  const triples: [C, C, C][] = [
    [c(0), c(1), c(0, 1)],
    [c(2), c(-1), c(0, -1)],
    [c(0.5), c(0, 3), c(-2, 0.5)],
  ];
  for (const zs of triples) {
    const ws = zs.map((z) => fromSphere(applyRot(r, toSphere(z))));
    if (ws.every((w) => Number.isFinite(w.re) && Math.hypot(w.re, w.im) < 1e6)) return fromThree(zs, ws as [C, C, C]);
  }
  return [c(1), c(0), c(0), c(1)];
}
