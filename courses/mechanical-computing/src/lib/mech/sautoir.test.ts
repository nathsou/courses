import { describe, expect, test } from 'vitest';
import { ENGAGED, pinAngle, raised, sautoirShape, SPACING } from './sautoir';

const TAU = Math.PI * 2;

describe('sautoir', () => {
  test.each([[10, 10], [12, 20], [20, 10]])('wheel of %i lifting onto a wheel of %i: the lift is one step and a little more', (r, next) => {
    const s = sautoirShape(r, next);
    expect(s.max).toBeGreaterThan(TAU / next);
    expect(s.max).toBeLessThan((1.3 * TAU) / next);
    expect(raised(s, s.release - 1e-6)).toBeCloseTo(s.max, 4);
    expect(raised(s, s.release + 1e-6)).toBe(0);
  });

  test('on a decimal wheel it starts to rise at 4 and lets go halfway from 9 to 0', () => {
    const s = sautoirShape(10, 10);
    expect(raised(s, (3.99 / 10) * TAU)).toBe(0);
    expect(raised(s, (4.1 / 10) * TAU)).toBeGreaterThan(0);
    expect(s.release).toBeCloseTo(0.95 * TAU, 9);
  });

  test('it rises steadily, with no jump where the second pin takes over', () => {
    const s = sautoirShape(10, 10);
    let last = 0;
    for (let i = 0; i <= 1000; i++) {
      const a = raised(s, s.release - ENGAGED + (ENGAGED * i) / 1000.001);
      expect(a).toBeGreaterThanOrEqual(last - 1e-9);
      expect(a - last).toBeLessThan(0.01);
      last = a;
    }
  });

  test('the pin that is lifting stays under its prong until it reaches the end', () => {
    const s = sautoirShape(10, 10);
    for (const pin of [0, 1] as const)
      for (let i = 1; i < 50; i++) {
        const turn = s.release - ENGAGED + (ENGAGED * (pin + i / 50)) / 2;
        const b = pinAngle(s, pin, turn);
        expect(Math.hypot(SPACING + s.pinR * Math.cos(b), s.pinR * Math.sin(b))).toBeLessThanOrEqual(s.reach + 1e-9);
      }
  });
});
