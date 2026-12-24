import test from 'node:test';
import assert from 'node:assert/strict';
import { rayTable, columnAngle, shadowAngle, COLS, ROWS } from '../src/sims/black-holes/raytable.ts';

const W = 2 * COLS;
const end = (t, c) => t.data[ROWS * W + c];

test('the shadow has the critical impact parameter √27/2 r_s, seen from far away', () => {
  assert.ok(Math.abs(shadowAngle(1e4) * 1e4 - Math.sqrt(27) / 2) < 1e-3);
});

test('rays inside the shadow reach the horizon, rays outside escape', () => {
  const t = rayTable(24);
  for (let c = 0; c < W; c += 37) {
    assert.ok(Math.abs(t.data[(ROWS - 1) * W + c] - (c < COLS ? 1 : 0)) < 2e-3, `column ${c}`);
    assert.ok(Math.abs(t.data[c] - 1 / 24) < 1e-6);
  }
});

test('weak deflection approaches 2 r_s / b', () => {
  // From rc = 5000 past the hole at b ≈ 100: total sweep is (π − ψ-ish straight part) + 2/b + O(b⁻²).
  const rc = 5000, t = rayTable(rc);
  let best = 0;
  for (let c = COLS; c < W; c++) if (Math.abs(rc * Math.sin(columnAngle(c, t.psiC)) - 100) < Math.abs(rc * Math.sin(columnAngle(best || COLS, t.psiC)) - 100)) best = c;
  const psi = columnAngle(best, t.psiC), b = (rc * Math.sin(psi)) / Math.sqrt(1 - 1 / rc);
  const deflection = end(t, best) - (Math.PI - psi);
  const second = ((15 * Math.PI) / 16) / (b * b); // next term of the series, in units of r_s
  assert.ok(Math.abs(deflection - (2 / b + second)) < 3e-4, `${deflection} vs ${2 / b + second}`);
});

test('the sweep diverges logarithmically at the edge of the shadow: one e-fold of ψ − ψ_c adds one radian', () => {
  const t = rayTable(24), a = COLS + 20, b = COLS + 60;
  const da = columnAngle(a, t.psiC) - t.psiC, db = columnAngle(b, t.psiC) - t.psiC;
  assert.ok(Math.abs((end(t, a) - end(t, b)) / Math.log(db / da) - 1) < 0.03);
});

test('a finer step changes nothing a pixel could show', () => {
  const a = rayTable(8), b = rayTable(8, undefined, 0.02);
  let worst = 0;
  for (let c = 0; c < W; c++) {
    if (Math.abs(columnAngle(c, a.psiC) - a.psiC) < 1e-4) continue; // a tenth of a pixel from the critical ray
    for (let j = 0; j <= ROWS; j++) worst = Math.max(worst, Math.abs(a.data[j * W + c] - b.data[j * W + c]));
  }
  assert.ok(worst < 0.01, `worst ${worst}`);
});
