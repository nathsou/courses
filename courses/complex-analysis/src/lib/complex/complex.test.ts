import { describe, expect, test } from 'vitest';
import { c, mul, div, exp, log, sqrt, pow, sin, abs, sub, eq, toSphere, fromSphere, I } from './complex';
import { gamma, zeta, xi, hardyZ, zerosOfZ, eta, zeroCountEstimate } from './special';
import { fn } from '$lib/cx/js';
import { parse, CxError } from '$lib/cx/parse';
import { compileGlsl } from '$lib/cx/glsl';
import { checkConstruct, winding } from '$lib/cx/check';

const near = (a: { re: number; im: number }, b: { re: number; im: number }, tol = 1e-9) => expect(abs(sub(a, b))).toBeLessThan(tol * Math.max(1, abs(b)));

describe('complex arithmetic', () => {
  test('field operations', () => {
    near(mul(c(1, 2), c(3, -1)), c(5, 5));
    near(div(c(5, 5), c(3, -1)), c(1, 2));
    near(mul(I, I), c(-1));
  });
  test('Euler and logarithms', () => {
    near(exp(c(0, Math.PI)), c(-1));
    near(exp(log(c(-2, 3))), c(-2, 3));
    expect(log(c(-1)).im).toBeCloseTo(Math.PI, 12);
    near(mul(sqrt(c(-4)), sqrt(c(-4))), c(-4));
    near(pow(c(0, 1), c(0, 1)), c(Math.exp(-Math.PI / 2)));
    near(sin(c(0, 1)), c(0, Math.sinh(1)));
  });
  test('stereographic projection round-trips', () => {
    const z = c(0.3, -1.7);
    near(fromSphere(toSphere(z)), z);
    expect(toSphere(c(0))).toEqual([0, 0, -1]);
  });
});

describe('special functions', () => {
  test('Gamma', () => {
    near(gamma(c(5)), c(24), 1e-12);
    near(gamma(c(0.5)), c(Math.sqrt(Math.PI)), 1e-12);
    near(gamma(c(-0.5)), c(-2 * Math.sqrt(Math.PI)), 1e-11);
    // |Γ(1/2 + it)|² = π / cosh(πt)
    const g = gamma(c(0.5, 2));
    expect(abs(g) ** 2).toBeCloseTo(Math.PI / Math.cosh(2 * Math.PI), 12);
  });
  test('zeta at known points', () => {
    near(zeta(c(2)), c(Math.PI ** 2 / 6), 1e-12);
    near(zeta(c(4)), c(Math.PI ** 4 / 90), 1e-12);
    near(zeta(c(0)), c(-0.5), 1e-12);
    near(zeta(c(-1)), c(-1 / 12), 1e-12);
    expect(abs(zeta(c(-2)))).toBeLessThan(1e-12);
    near(zeta(c(0.5)), c(-1.4603545088095868), 1e-11);
    near(eta(c(1.0000001)), c(Math.log(2)), 1e-6);
  });
  test('the first zeros of zeta (Odlyzko’s tables)', () => {
    const zs = zerosOfZ(10, 50, 0.05);
    const known = [14.134725141734693, 21.022039638771555, 25.010857580145688, 30.424876125859513, 32.935061587739189, 37.586178158825671, 40.918719012147495, 43.327073280914999, 48.005150881167159, 49.773832477672302];
    expect(zs.length).toBe(known.length);
    zs.forEach((z, i) => expect(z).toBeCloseTo(known[i]!, 7));
    expect(abs(zeta(c(0.5, known[0]!)))).toBeLessThan(1e-9);
  });
  test('the shipped zeros table', async () => {
    const { ZEROS } = await import('./zeros');
    expect(ZEROS.length).toBe(1000);
    expect(ZEROS[0]).toBeCloseTo(14.134725141734693, 7);
    // The 1000th zero (Odlyzko's tables).
    expect(ZEROS[999]).toBeCloseTo(1419.4224809459957, 5);
    for (let k = 1; k < ZEROS.length; k++) expect(ZEROS[k]!).toBeGreaterThan(ZEROS[k - 1]!);
  });
  test('functional equation and Z(t)', () => {
    const s = c(0.3, 7.2);
    near(xi(s), xi(sub(c(1), s)), 1e-9);
    expect(Math.abs(hardyZ(20)) - abs(zeta(c(0.5, 20)))).toBeLessThan(1e-10);
    // The main term of N(T) is within 1 of the true count (10 zeros below height 50).
    expect(Math.abs(zeroCountEstimate(50) - 10)).toBeLessThan(1);
  });
});

describe('cx language', () => {
  test('parses implicit multiplication and precedence', () => {
    const f = fn('2z(z - 1) + 3i');
    near(f(c(2)), c(4, 3));
    near(fn('-z^2')(c(3)), c(-9));
    near(fn('2^-1')(c(0)), c(0.5));
    near(fn('zi')(c(2)), c(0, 2));
    near(fn('sum(n, 1, 4, n^2)')(c(0)), c(30));
    near(fn('prod(n, 1, 4, n)')(c(0)), c(24));
    near(fn('exp(pi i)')(c(0)), c(-1));
    near(fn('a z', { params: ['a'] })(c(2), { a: c(0, 1) }), c(0, 2));
  });
  test('reports errors', () => {
    expect(() => parse('z +')).toThrow(CxError);
    expect(() => parse('foo(z)')).toThrow(/Unknown/);
    expect(() => parse('(z')).toThrow(CxError);
  });
  test('compiles to GLSL', () => {
    const { source } = compileGlsl(parse('z^3/(z - a) + sum(n, 1, 3, n^-z)', { params: ['a'] }), 'z', ['a']);
    expect(source).toContain('uniform vec2 u_a;');
    expect(source).toContain('for (int');
    expect(source).toContain('cmul');
  });
});

describe('construct checks', () => {
  test('winding numbers', () => {
    expect(Math.round(winding((z) => mul(z, z), c(0), 1))).toBe(2);
    expect(Math.round(winding((z) => div(c(1), sub(z, c(0.2))), c(0), 1))).toBe(-1);
  });
  test('zeros and poles', () => {
    const check = { kind: 'zeros-poles' as const, zeros: [[0, 1, 2]] as [number, number, number][], poles: [[1, 0]] as [number, number][], radius: 3 };
    expect(checkConstruct('(z - i)^2/(z - 1)', '(z-i)^2/(z-1)', check).ok).toBe(true);
    expect(checkConstruct('3(z - i)^2/(z - 1)', '', check).ok).toBe(true);
    expect(checkConstruct('(z - i)/(z - 1)', '', check).ok).toBe(false);
    expect(checkConstruct('(z - i)^2(z+2)/(z - 1)', '', check).ok).toBe(false);
  });
  test('disc to half-plane', () => {
    const check = { kind: 'disc-to-half-plane' as const };
    expect(checkConstruct('i(1 + z)/(1 - z)', '', check).ok).toBe(true);
    expect(checkConstruct('(1 + z)/(1 - z)', '', check).ok).toBe(false);
  });
  test('equality up to a constant', () => {
    expect(checkConstruct('2 sin(z)', 'sin(z)', { kind: 'equal', upToConstant: true }).ok).toBe(true);
    expect(checkConstruct('cos(z)', 'sin(z)', { kind: 'equal', upToConstant: true }).ok).toBe(false);
    expect(eq(c(1), c(1 + 1e-14))).toBe(true);
  });
});
