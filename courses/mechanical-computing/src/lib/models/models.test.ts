/** Checks that hold for every machine model: sound meshes, finite poses, and a Pascaline that really meshes. */
import { describe, expect, test } from 'vitest';
import { ACCOUNTING, Pascaline } from '$lib/mech/pascaline';
import { dialDigit, pascalineModel, type PascalineView } from './pascaline';
import { antikytheraModel } from './antikythera';
import { differenceEngineModel } from './differenceEngine';
import { integratorModel } from './integrator';
import { steppedDrumModel } from './steppedDrum';
import { z1Model } from './z1';
import type { ModelDef } from '$lib/gl/model';

const decimal = new Pascaline();
const money = new Pascaline(ACCOUNTING);
const models: ModelDef<never>[] = [pascalineModel(decimal.radices, decimal.sautoirs), pascalineModel(money.radices, money.sautoirs), antikytheraModel(), differenceEngineModel(), integratorModel(), steppedDrumModel(), z1Model()] as unknown as ModelDef<never>[];

describe.each(models.map((m) => [m.key, m] as const))('%s', (_, model) => {
  test('faces point outwards and every number is finite', () => {
    for (const [name, build] of Object.entries(model.meshes)) {
      const { positions: p, normals: n, indices: ix } = build();
      let bad = 0;
      for (let k = 0; k < ix.length; k += 3) {
        const [a, b, c] = [ix[k]! * 3, ix[k + 1]! * 3, ix[k + 2]! * 3];
        const u = [0, 1, 2].map((i) => p[b + i]! - p[a + i]!), v = [0, 1, 2].map((i) => p[c + i]! - p[a + i]!);
        const f = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
        if (Math.hypot(...f) < 1e-6) continue;
        if (f[0]! * n[a]! + f[1]! * n[a + 1]! + f[2]! * n[a + 2]! < 0) bad++;
      }
      expect(bad, `${name}: inside-out triangles`).toBe(0);
      expect(p.every(Number.isFinite) && n.every(Number.isFinite), `${name}: finite`).toBe(true);
      expect(ix.length, `${name}: not empty`).toBeGreaterThan(0);
    }
  });
});

describe('the Pascaline’s mechanism', () => {
  const mark = (m: Float32Array, node: number, x: number, y: number, z: number) => [0, 1, 2].map((a) => m[node * 16 + a]! * x + m[node * 16 + 4 + a]! * y + m[node * 16 + 8 + a]! * z + m[node * 16 + 12 + a]!);

  test('poses are finite throughout a long carry, in every view', () => {
    for (const machine of [new Pascaline(), new Pascaline(ACCOUNTING)]) {
      const model = pascalineModel(machine.radices, machine.sautoirs);
      const m = new Float32Array(model.nodes.length * 16);
      machine.set(machine.capacity);
      machine.dial(0, 1);
      for (const view of [{ bar: 0, open: 1, section: false }, { bar: 0.5, open: 0.4, section: false }, { bar: 1, open: 1, section: true }]) {
        for (let i = 0; i < 40; i++) {
          machine.update(10);
          model.pose(m, { machine, ...view } satisfies PascalineView);
          expect(m.every(Number.isFinite)).toBe(true);
        }
      }
    }
  });

  test('crown and pin wheel move together where they touch', () => {
    const machine = new Pascaline();
    const model = pascalineModel(machine.radices, machine.sautoirs);
    const m = new Float32Array(model.nodes.length * 16);
    const at = (name: string) => model.nodes.findIndex((n) => n.name === name);
    const view: PascalineView = { machine, bar: 0, open: 1, section: false };
    // The crown's hindmost pin and the topmost pin of the upright wheel, as mesh points at digit 0.
    const x = (d: number) => {
      machine.position = (k) => (k === 0 ? d : 0);
      model.pose(m, view);
      return [mark(m, at('crown0'), 0.9, 0, 0.3), mark(m, at('first0'), 0.9, 0, 0.3)] as const;
    };
    for (const d of [0, 0.2, 0.4]) {
      const [crown, first] = x(d);
      expect(first[0]! - crown[0]!).toBeGreaterThan(0.1); // just ahead: pushed, not pierced
      expect(first[0]! - crown[0]!).toBeLessThan(0.14);
      expect(Math.abs(first[2]! - crown[2]!)).toBeLessThan(0.3); // and in reach of one another
    }
  });

  test('a tap beside a figure dials that figure', () => {
    for (const radices of [[10, 10, 10], [12, 20, 10]])
      radices.forEach((r, k) => {
        for (let d = 0; d < r; d++) {
          const a = -Math.PI / 2 + Math.PI / r + (d / r) * 2 * Math.PI;
          expect(dialDigit(radices, k, (1 - k) * 3.2 + 1.3 * Math.cos(a), 1.75 - 1.3 * Math.sin(a))).toBe(d);
        }
      });
  });
});
