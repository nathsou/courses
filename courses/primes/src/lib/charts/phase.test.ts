import { describe, expect, it } from 'vitest';
import { phaseColour } from './phase';

describe('phase colours', () => {
  const at = (sixths: number) => phaseColour((sixths * Math.PI) / 3, 0.65);
  it('has the hues that the legend names', () => {
    const top = (c: number[]) => c.indexOf(Math.max(...c));
    const low = (c: number[]) => c.indexOf(Math.min(...c));
    expect(top(at(0))).toBe(0); // red
    expect(low(at(1))).toBe(2); // yellow lacks blue
    expect(top(at(2))).toBe(1); // green
    expect(low(at(3))).toBe(0); // cyan lacks red
    expect(top(at(-2))).toBe(2); // blue
    expect(low(at(-1))).toBe(1); // magenta lacks green
  });
  it('gets lighter with the lightness, for every hue', () => {
    const sum = (c: number[]) => c[0]! + c[1]! + c[2]!;
    for (let h = -3; h <= 3; h++) for (let l = 0.1; l < 0.95; l += 0.1) expect(sum(phaseColour(h, l + 0.05))).toBeGreaterThan(sum(phaseColour(h, l)));
  });
});
