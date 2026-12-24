/**
 * The Pascaline as a timed state machine.
 *
 * Each wheel holds a digit in its own radix (10 for a decimal machine; Pascal's accounting machines had
 * wheels of 12 deniers and 20 sols). As a wheel turns past its last digit it lets go of its sautoir: a
 * weighted fork that its two carry pins have been raising since digit 4 (see ./sautoir.ts). The sautoir falls
 * and its pawl pushes the next wheel one step. Because each sautoir's energy was stored while it was lifted, a
 * carry through any number of 9s costs the operator no more effort than a single one: the sautoirs fall one
 * after another, each releasing the next.
 *
 * The same class runs instantly (for tests and for exercises) or animated (for the 3D view): dialling is
 * queued, and `update(dt)` advances the stylus and every falling sautoir.
 */
import { raised, sautoirShape, type SautoirShape } from './sautoir';

export type PascalineEvent = { kind: 'step'; wheel: number } | { kind: 'carry'; from: number } | { kind: 'overflow' };

/** One use of the stylus: put it in the dial of `wheel`, turn n steps to the stop, take it out. */
interface Dial {
  wheel: number;
  n: number;
  /** Time since the stylus came down, ms. */
  t: number;
  /** Whole steps already counted. */
  done: number;
}

/** One step of the wheel at the stylus's steady speed. */
export const STEP_MS = 95;
/** The stylus coming down and going up. */
export const STYLUS_MS = 110;
/** A sautoir's whole fall, including pushing the next wheel round. */
export const FALL_MS = 210;
/** The simulation advances in slices of at most this, so that the order of events does not depend on dt. */
const SLICE_MS = 4;

const TAU = Math.PI * 2;

/** Steps turned after τ steps' worth of time: the stylus gathers speed over the first step and slows over the last. */
function travel(tau: number, n: number): number {
  if (n === 1) return tau < 1 ? (tau * tau) / 2 : 1 - (2 - tau) ** 2 / 2;
  return tau < 2 ? (tau * tau) / 4 : tau < n ? tau - 1 : n - (n + 2 - tau) ** 2 / 4;
}
const travelTime = (n: number) => (n === 1 ? 2 : n + 2) * STEP_MS;

export class Pascaline {
  readonly radices: number[];
  digits: number[];
  /** Shape of the sautoir lifted by each wheel. The last wheel has nothing to carry into, and no sautoir. */
  readonly sautoirs: SautoirShape[];
  /** Time since each sautoir was let go, ms; −1 when it is not falling. */
  private falling: number[];
  private queue: Dial[] = [];
  private current: Dial | null = null;
  /** Everything that has happened, oldest first (the readout shows the tail). */
  events: PascalineEvent[] = [];
  carries = 0;
  /** Reused by `stylus`, which the 3D view asks for in every frame. */
  private readonly stylusNow = { wheel: 0, left: 0, up: 0 };
  /** 1 = real time; larger is faster. */
  speed = 1;

  constructor(radices: number[] = [10, 10, 10, 10, 10, 10]) {
    this.radices = radices;
    this.digits = radices.map(() => 0);
    this.falling = radices.map(() => -1);
    this.sautoirs = radices.map((r, k) => sautoirShape(r, radices[k + 1] ?? 10));
  }

  get size(): number {
    return this.radices.length;
  }

  get busy(): boolean {
    return this.current !== null || this.queue.length > 0 || this.falling.some((f) => f >= 0);
  }

  /** The number on the wheels, wheel 0 being the least significant. */
  value(): number {
    let v = 0, place = 1;
    for (let k = 0; k < this.size; k++) {
      v += this.digits[k]! * place;
      place *= this.radices[k]!;
    }
    return v;
  }

  /** Largest number the wheels hold (all wheels at their last digit). */
  get capacity(): number {
    return this.radices.reduce((a, r) => a * r, 1) - 1;
  }

  /** The complement row: what the upper windows show (capacity − value; for decimal wheels, 9 − d each). */
  complement(): number {
    return this.capacity - this.value();
  }

  complementDigits(): number[] {
    return this.digits.map((d, k) => this.radices[k]! - 1 - d);
  }

  /** Continuous position of a wheel in steps: the digit, plus a step in progress (by stylus or by carry). */
  position(k: number): number {
    const c = this.current;
    return this.digits[k]! + (c && c.wheel === k ? travel(this.turning(c), c.n) - c.done : 0) + this.pushed(k);
  }

  /** Time spent turning, in steps (0 while the stylus comes down). */
  private turning(c: Dial): number {
    return Math.max(0, Math.min(travelTime(c.n), c.t - STYLUS_MS)) / STEP_MS;
  }

  /** How far the falling sautoir of the wheel below has pushed wheel k, 0..1 of a step. */
  private pushed(k: number): number {
    if (k === 0 || this.falling[k - 1]! < 0) return 0;
    const s = this.sautoirs[k - 1]!;
    return Math.max(0, 1 - this.fallAngle(k - 1) / s.step);
  }

  private fallAngle(k: number): number {
    const t = Math.min(1, this.falling[k]! / FALL_MS);
    return this.sautoirs[k]!.max * (1 - t * t);
  }

  /** Angle by which the sautoir of wheel k is raised, radians: held up by the carry pins, or falling. */
  sautoir(k: number): number {
    if (this.falling[k]! >= 0) return this.fallAngle(k);
    return raised(this.sautoirs[k]!, (this.position(k) / this.radices[k]!) * TAU);
  }

  /** The same as a fraction of its full lift, 0..1. */
  lift(k: number): number {
    return this.sautoir(k) / this.sautoirs[k]!.max;
  }

  /** Where the stylus is, if in use: its wheel, the steps left before the stop, and how far it is raised (0..1). */
  stylus(): { wheel: number; left: number; up: number } | null {
    const c = this.current;
    if (!c) return null;
    const out = c.t - STYLUS_MS - travelTime(c.n);
    const up = c.t < STYLUS_MS ? 1 - c.t / STYLUS_MS : out > 0 ? out / STYLUS_MS : 0;
    const s = this.stylusNow;
    s.wheel = c.wheel;
    s.left = c.n - travel(this.turning(c), c.n);
    s.up = up * up;
    return s;
  }

  /** Set the wheels directly (as an operator setting up a problem; no carries). */
  set(value: number): void {
    let v = Math.max(0, Math.floor(value));
    this.setDigits(
      this.radices.map((r) => {
        const d = v % r;
        v = Math.floor(v / r);
        return d;
      }),
    );
  }

  setDigits(digits: number[]): void {
    this.queue = [];
    this.current = null;
    this.falling.fill(-1);
    digits.forEach((d, k) => (this.digits[k] = ((d % this.radices[k]!) + this.radices[k]!) % this.radices[k]!));
  }

  /** Turn wheel k forward by n steps with the stylus (queued). */
  dial(k: number, n: number): void {
    if (n > 0) this.queue.push({ wheel: k, n, t: 0, done: 0 });
  }

  /** Enter a whole number, wheel by wheel from the units up, as a clerk would. */
  add(value: number): void {
    let v = Math.max(0, Math.floor(value));
    for (let k = 0; k < this.size && v > 0; k++) {
      const d = v % this.radices[k]!;
      v = Math.floor(v / this.radices[k]!);
      if (d) this.dial(k, d);
    }
  }

  /** Run everything queued to completion, instantly. */
  flush(): void {
    while (this.busy) this.update(1e6);
  }

  /** Advance the animation by dt ms. Returns true while anything is still moving. */
  update(dt: number): boolean {
    let budget = dt * this.speed;
    while (budget > 0 && this.busy) {
      this.advance(Math.min(budget, SLICE_MS));
      budget -= SLICE_MS;
    }
    return this.busy;
  }

  private advance(ms: number): void {
    // Sautoirs already falling, lowest place first.
    for (let k = 0; k < this.size; k++) {
      if (this.falling[k]! < 0) continue;
      this.falling[k]! += ms;
      if (this.falling[k]! < FALL_MS) continue;
      this.falling[k] = -1;
      this.carries++;
      this.events.push({ kind: 'carry', from: k });
      this.count(k + 1);
    }
    // The next number is dialled only when the last carry has come to rest.
    if (!this.current && !this.falling.some((f) => f >= 0)) this.current = this.queue.shift() ?? null;
    const c = this.current;
    if (c) {
      c.t += ms;
      const steps = travel(this.turning(c), c.n);
      while (c.done < c.n && steps >= c.done + 1 - 1e-9) {
        c.done++;
        this.count(c.wheel);
      }
      if (c.t >= travelTime(c.n) + 2 * STYLUS_MS) this.current = null;
    }
    // Any wheel now past the point of release lets its sautoir go.
    for (let k = 0; k + 1 < this.size; k++) {
      if (this.falling[k]! < 0 && this.position(k) >= this.radices[k]! - 0.5) this.falling[k] = 0;
    }
  }

  /** Wheel k has completed a step. */
  private count(k: number): void {
    this.events.push({ kind: 'step', wheel: k });
    this.digits[k]!++;
    if (this.digits[k]! < this.radices[k]!) return;
    this.digits[k] = 0;
    if (k + 1 === this.size) this.events.push({ kind: 'overflow' });
  }
}

/**
 * Subtraction on a machine whose wheels only turn forwards: set the complement row to show the minuend a
 * (the wheels then hold capacity − a), add the subtrahend b, and read a − b in the complement row.
 */
export function subtractByComplement(a: number, b: number, radices?: number[]): { machine: Pascaline; result: number } {
  const m = new Pascaline(radices);
  m.set(m.capacity - a);
  m.add(b);
  m.flush();
  return { machine: m, result: m.complement() };
}

/** Pascal's accounting radices, least significant first: 12 deniers to the sol, 20 sols to the livre. */
export const ACCOUNTING = [12, 20, 10, 10, 10, 10];

/** Format a value on accounting wheels as "L livres S sols D deniers". */
export function livres(value: number): { l: number; s: number; d: number } {
  return { d: value % 12, s: Math.floor(value / 12) % 20, l: Math.floor(value / 240) };
}
