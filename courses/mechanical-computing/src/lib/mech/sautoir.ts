/**
 * The geometry of a sautoir: how far it is raised for each position of the wheel that lifts it.
 *
 * Seen from the front, the units on the right, every wheel turns clockwise. The sautoir of a wheel is pivoted on
 * the axle of the NEXT wheel (to its left) and reaches back to the right with a two-pronged fork. The wheel
 * carries two carry pins; as they climb its left-hand side they push up under the prongs, the first pin lifting
 * the first prong half the way, the second pin the second prong the rest. When the second pin slips off the end
 * of its prong the sautoir is free to fall, and a pawl on it pushes the next wheel round by one step.
 *
 * Since the sautoir turns about the next wheel's own axle, falling through the angle of one step turns that wheel
 * by exactly one step; the lift is a little more than a step, so that the pawl drops in behind the next pin.
 * Angles are in radians; lengths are in the units of the 3D model. After plate II of the Encyclopédie.
 */

const TAU = Math.PI * 2;

/** Distance between the axles of neighbouring wheels. */
export const SPACING = 3.2;
/** The fork is engaged over 5½ tenths of a turn: from digit 4 until halfway from 9 to 0. */
export const ENGAGED = 0.55 * TAU;
/** Half the angle through which one carry pin works, either side of the horizontal. */
export const HALF_WINDOW = ENGAGED / 4;
/** The lift, as a multiple of the step it must give the next wheel. */
export const OVERLIFT = 1.13;

export interface SautoirShape {
  /** Angle of one step of the next wheel. */
  step: number;
  /** Greatest angle the sautoir is raised. */
  max: number;
  /** Radius at which the carry pins are set. */
  pinR: number;
  /** Distance from the pivot to the ends of the prongs. */
  reach: number;
  /** Turn of the wheel (from digit 0) at which the second pin lets go. */
  release: number;
}

/** Elevation, seen from the sautoir's pivot, of a pin at angle `beta` on the lifting wheel. */
const elevation = (pinR: number, beta: number) => Math.atan2(pinR * Math.sin(beta), SPACING + pinR * Math.cos(beta));

/** The sautoir lifted by a wheel of `radix` positions and driving a wheel of `next` positions. */
export function sautoirShape(radix: number, next: number): SautoirShape {
  const step = TAU / next;
  const max = step * OVERLIFT;
  // Each pin raises the fork by half the lift: find the radius that does so.
  let lo = 0.05, hi = 1.4;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (2 * elevation(mid, Math.PI - HALF_WINDOW) < max / 2) lo = mid;
    else hi = mid;
  }
  const pinR = (lo + hi) / 2;
  const reach = Math.hypot(SPACING - pinR * Math.cos(HALF_WINDOW), pinR * Math.sin(HALF_WINDOW));
  return { step, max, pinR, reach, release: (TAU * (radix - 0.5)) / radix };
}

/** Angle of carry pin 0 or 1 when the wheel has turned by `turn` from digit 0 (counter-clockwise from +x). */
export const pinAngle = (s: SautoirShape, pin: 0 | 1, turn: number) => Math.PI + HALF_WINDOW - (turn - (s.release - ENGAGED)) + 2 * HALF_WINDOW * pin;

/** Angle of the sautoir as the pins hold it when the wheel has turned by `turn`; 0 when no pin is under it. */
export function raised(s: SautoirShape, turn: number): number {
  const t = ((turn % TAU) + TAU) % TAU;
  const a = t - (s.release - ENGAGED);
  if (a <= 0 || a >= ENGAGED) return 0;
  const pin = a < ENGAGED / 2 ? 0 : 1;
  return (s.max / 2) * pin + elevation(s.pinR, pinAngle(s, pin, t)) + s.max / 4;
}
