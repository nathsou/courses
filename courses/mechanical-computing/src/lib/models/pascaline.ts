/**
 * A Pascaline, laid out after plate II of the Encyclopédie's article on the machine (figures 3 to 6) and the
 * surviving machines. Each column (units on the right) is one digit; from the operator to the back:
 *
 *   the input wheel in its fixed dial ring, turned clockwise with a stylus to the stop, on a vertical shaft
 *   → the crown wheel at the foot of the shaft, whose pins hang down among the pins of
 *   → the first pin wheel, on the long axle that runs from front to back. The axle carries
 *       the counting wheel, whose rim pins the click above it (which stops it turning back) and the pawl of the
 *       sautoir below it both work on;
 *       the two carry pins, which raise this column's sautoir as the digit goes from 4 to 9;
 *   → a last pin wheel, which turns the number drum above it, under the windows.
 *
 * The sautoir is pivoted on the next column's axle and forked over this column's carry pins; when they let go it
 * falls, and its sprung pawl pushes the next counting wheel round by one pin. Every contact here is
 * geometry, not a trick of timing: see ../mech/sautoir.ts for the lift. Proportions are opened out so that
 * every part can be seen, and the frame is reduced to rails.
 */
import { box, Builder, circleOutline, cylinderY, cylinderZ, disc, extrudePolygon, extrudeStar, faceDigits, gear, lathe, merge, pillar, rimDigits, spokedWheel, textQuad, type MeshData } from '$lib/gl/mesh';
import { TAU } from '$lib/gl/math';
import { nodeIndex, part, type CameraDef, type ModelDef, type NodeDef } from '$lib/gl/model';
import type { Pascaline } from '$lib/mech/pascaline';
import { pinAngle, SPACING as S, type SautoirShape } from '$lib/mech/sautoir';
import { fixed, hide, onAxis, Z_TO_NEG_Y, Z_TO_Y } from './util';

export interface PascalineView {
  machine: Pascaline;
  /** Which row of drum windows the bar leaves open, 0 = the digits, 1 = their complements (between while it slides). */
  bar: number;
  /** 0 = closed, 1 = the cover lifted away. */
  open: number;
  /** Hide the dials and everything in front of the counting wheels, to see the carry. */
  section: boolean;
}

// Depths (z towards the operator) and heights (y up; the top of the lid is y = 0).
const DIAL_Z = 1.75;
const AXLE_Y = -2.18;
const PIN_R = 0.9; // pin circle of the crown wheel and of the first pin wheel
const COUNT_Z = 0;
const CAM_Z = -0.46;
const FORK_Z = -0.73;
const LAST_Z = -1.5;
const DRUM_Y = AXLE_Y + 0.96;
const DRUM_Z = -2.7;
const DRUM_R = 1.07; // close under the lid, so that the figures are read without parallax
const ROW_Z = 0.36; // either row of figures, from the middle of the drum
const RIM_R = 0.98; // pin circle of the counting wheel
const RIM_PHASE = (-94.6 * Math.PI) / 180;
const FLOOR_Y = -3.55;
const BACK = -4, SPLIT = -1.72, FRONT = 3.62;
const CARRY_PIN = 0.055;
const RING_R = 1.5;

/** Where the pawl is hinged on the sautoir, and where its tooth meets the pins of the next counting wheel. */
const PAWL = [0.82, -1.04] as const;

/** The angle (seen from above, counter-clockwise from +x) where the stylus comes to rest against the stop. */
const restAngle = (r: number) => -Math.PI / 2 + Math.PI / r;

/** `n` pins parallel to z, from z0 to z1, on a circle of radius r. */
function pins(b: Builder, n: number, r: number, rad: number, z0: number, z1: number, phase = 0): void {
  const pin = cylinderZ(rad, z1 - z0, 12);
  for (let k = 0; k < n; k++) {
    const a = phase + (k / n) * TAU;
    b.append(pin, r * Math.cos(a), r * Math.sin(a), (z0 + z1) / 2);
  }
}

/** A brass plate in the xz plane, y from −t to 0: the rectangle x0..x1 × z0..z1 with a round hole in it. */
function plateWithHole(b: Builder, x0: number, x1: number, z0: number, z1: number, cx: number, cz: number, r: number, t: number): void {
  const angles = Array.from({ length: 64 }, (_, k) => (k / 64) * TAU);
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) angles.push((Math.atan2(z - cz, x - cx) + TAU) % TAU);
  angles.sort((a, c) => a - c);
  const edge = (a: number): [number, number] => {
    const c = Math.cos(a), s = Math.sin(a);
    const d = Math.min(c > 1e-9 ? (x1 - cx) / c : c < -1e-9 ? (x0 - cx) / c : Infinity, s > 1e-9 ? (z1 - cz) / s : s < -1e-9 ? (z0 - cz) / s : Infinity);
    return [cx + c * d, cz + s * d];
  };
  angles.forEach((a, k) => {
    const a1 = angles[(k + 1) % angles.length]!;
    const [ox, oz] = edge(a), [px, pz] = edge(a1);
    const ix = cx + r * Math.cos(a), iz = cz + r * Math.sin(a), jx = cx + r * Math.cos(a1), jz = cz + r * Math.sin(a1);
    b.flatQuad([ix, 0, iz], [jx, 0, jz], [px, 0, pz], [ox, 0, oz]);
    b.flatQuad([ix, -t, iz], [ox, -t, oz], [px, -t, pz], [jx, -t, jz]);
    b.flatQuad([ix, 0, iz], [ix, -t, iz], [jx, -t, jz], [jx, 0, jz]);
    b.line(ix, 0, iz, jx, 0, jz);
  });
}

/** The fork, seen from the front with its pivot at the origin, at rest. */
function forkOutline(s: SautoirShape): [number, number][] {
  const half = s.max / 2;
  const g1 = -s.max / 4, g2 = g1 - half; // directions of the pins' centres along the two prongs
  const T = 0.17;
  const at = (g: number, d: number, off: number): [number, number] => [d * Math.cos(g) - off * Math.sin(g), d * Math.sin(g) + off * Math.cos(g)];
  const hub: [number, number][] = [];
  for (let k = 0; k <= 8; k++) {
    const a = (0.62 + (k / 8) * 0.9) * Math.PI;
    hub.push([0.3 * Math.cos(a), 0.3 * Math.sin(a)]);
  }
  const root = at(g2, 2.12, CARRY_PIN);
  return [
    ...hub,
    [0.42, -0.62], [0.58, -1.05], [0.66, -1.2], [0.98, -1.2], [1.06, -1.04], [1.12, Math.max(-0.92, root[1] - 0.12)],
    root, at(g2, s.reach - 0.06, CARRY_PIN), at(g2, s.reach, CARRY_PIN + 0.05), at(g2, s.reach - 0.05, CARRY_PIN + T), at(g2, 2.2, CARRY_PIN + T),
    at(g1, 2.16, CARRY_PIN), at(g1, s.reach - 0.06, CARRY_PIN), at(g1, s.reach, CARRY_PIN + 0.05), at(g1, s.reach - 0.05, CARRY_PIN + T), at(g1, 1.95, CARRY_PIN + T + 0.08),
    [1.2, 0.3], [0.45, 0.36],
  ];
}

const frac = (x: number) => x - Math.floor(x);
const smooth = (a: number, b: number, x: number) => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};

const PLACE_NAMES = (r: number, k: number) => (r === 12 ? 'deniers' : r === 20 ? 'sols' : k === 0 ? 'units' : `${10 ** k}s`);

export function pascalineModel(radices: number[], sautoirs: SautoirShape[]): ModelDef<PascalineView> {
  const n = radices.length;
  const accounting = radices[0] === 12;
  const colX = (k: number) => ((n - 1) / 2 - k) * S;
  const labelsFor = (r: number) => Array.from({ length: r }, (_, d) => String(d));
  const complementFor = (r: number) => Array.from({ length: r }, (_, d) => String(r - 1 - d));
  const kinds = [...new Set(radices)];
  const W = n * S + 1.5; // the box, inside its walls
  const xs = radices.map((_, k) => colX(k));

  const rail = (y: number, z: number, h: number, d: number) => box(W, h, d, 0, y, z);
  const meshes: ModelDef['meshes'] = {
    base: () => merge(box(W + 0.9, 0.4, FRONT - BACK + 0.5, 0, FLOOR_Y - 0.2, (FRONT + BACK) / 2).done(), box(W + 0.5, -FLOOR_Y - 0.12, 0.25, 0, (FLOOR_Y - 0.12) / 2, BACK + 0.125).done()),
    frame: () => {
      const b = new Builder();
      b.append(rail(-1.78, DIAL_Z, 0.16, 0.34).done()); // under the feet of the input shafts
      b.append(rail(AXLE_Y, 0.3, 0.32, 0.12).done()); // the axles' front bearings
      b.append(rail(AXLE_Y, -1.2, 0.32, 0.12).done()); // and their back ones
      b.append(rail(-0.2, DIAL_Z - RING_R + 0.14, 0.14, 0.16).done()); // the dial rings lie on these two
      b.append(rail(-0.2, DIAL_Z + RING_R - 0.14, 0.14, 0.16).done());
      for (const x of xs) {
        b.append(cylinderZ(0.17, 0.2, 20), x, AXLE_Y, 0.3);
        b.append(cylinderZ(0.17, 0.2, 20), x, AXLE_Y, -1.2);
        // The bracket that carries the front end of the drum's shaft.
        b.append(box(0.2, 0.96, 0.1, 0, 0, 0).done(), x, AXLE_Y + 0.48, -1.24);
        b.append(cylinderZ(0.15, 0.16, 20), x, DRUM_Y, -1.24);
      }
      for (const s of [-1, 1]) {
        const x = (s * (W - 0.5)) / 2;
        for (const [y, z] of [[-1.86, DIAL_Z], [AXLE_Y - 0.16, 0.3], [AXLE_Y - 0.16, -1.2], [-0.92, -0.42]] as const) b.append(pillar(y - FLOOR_Y), x, FLOOR_Y, z);
        for (const z of [DIAL_Z - RING_R + 0.14, DIAL_Z + RING_R - 0.14]) b.append(pillar(-0.27 - FLOOR_Y), x + s * 0.02, FLOOR_Y, z);
      }
      return b.done();
    },
    clickRail: () => rail(-0.86, -0.42, 0.13, 0.1).done(),
    stops: () => {
      // The blocks each sautoir comes to rest on.
      const b = new Builder();
      for (let k = 1; k < n; k++) box(0.5, 0.17, 0.42, xs[k]! + 0.82, FLOOR_Y + 0.085, FORK_Z, b);
      return b.done();
    },
    // The cover: the front of the lid, pierced for the dials, on a wooden box without a bottom.
    lid: () => {
      const b = new Builder();
      const x0 = -W / 2 - 0.25, x1 = W / 2 + 0.25;
      for (const x of xs) plateWithHole(b, x - S / 2, x + S / 2, SPLIT, FRONT, x, DIAL_Z, RING_R - 0.02, 0.1);
      const edgeW = x1 - (xs[0]! + S / 2);
      for (const [a, c] of [[x0, x0 + edgeW], [x1 - edgeW, x1]] as const) box(c - a, 0.1, FRONT - SPLIT, (a + c) / 2, -0.05, (FRONT + SPLIT) / 2, b, 0);
      for (const x of [x0 + 0.3, x1 - 0.3]) for (const z of [FRONT - 0.3, SPLIT + 0.35]) b.append(cylinderY(0.12, 0, 0.07, 16), x, 0, z);
      return b.done();
    },
    walls: () => {
      const b = new Builder();
      box(W + 0.5, -FLOOR_Y - 0.12, 0.22, 0, (FLOOR_Y - 0.12) / 2, FRONT - 0.11, b);
      for (const s of [-1, 1]) box(0.22, -FLOOR_Y - 0.12, FRONT - BACK - 0.5, s * (W / 2 + 0.14), (FLOOR_Y - 0.12) / 2, (FRONT + BACK) / 2 + 0.02, b);
      return b.done();
    },
    // The back of the lid, with two rows of windows, stays in place: it is what the machine is read by.
    windows: () => {
      const b = new Builder();
      const x0 = -W / 2 - 0.25, x1 = W / 2 + 0.25, hw = 0.42, hz = 0.29;
      const zs = [BACK, DRUM_Z - ROW_Z - hz, DRUM_Z - ROW_Z + hz, DRUM_Z + ROW_Z - hz, DRUM_Z + ROW_Z + hz, SPLIT - 0.02];
      for (const j of [0, 2, 4]) box(x1 - x0, 0.1, zs[j + 1]! - zs[j]!, 0, -0.05, (zs[j]! + zs[j + 1]!) / 2, b, 0);
      for (const j of [1, 3]) {
        let from = x0;
        for (const x of [...xs].reverse()) {
          box(x - hw - from, 0.1, zs[j + 1]! - zs[j]!, (from + x - hw) / 2, -0.05, (zs[j]! + zs[j + 1]!) / 2, b, 0);
          from = x + hw;
        }
        box(x1 - from, 0.1, zs[j + 1]! - zs[j]!, (from + x1) / 2, -0.05, (zs[j]! + zs[j + 1]!) / 2, b, 0);
      }
      for (const s of [-1, 1]) for (const z of [BACK + 0.3, SPLIT - 0.3]) b.append(cylinderY(0.12, 0, 0.07, 16), s * (x1 - 0.3), 0, z);
      return b.done();
    },
    places: () => {
      // The place of each column, engraved in front of its window.
      const b = new Builder();
      radices.forEach((r, k) => {
        const text = r === 12 ? 'DENIERS' : r === 20 ? 'SOLS' : accounting ? (k === 2 ? 'LIVRES' : String(10 ** (k - 2))) : String(10 ** k);
        b.append(textQuad(text, xs[k]!, 0, 0.27), 0, 0.001, SPLIT - 0.17, 0, -Math.PI / 2);
      });
      return b.done();
    },
    bar: () => {
      const b = new Builder();
      box(W - 0.3, 0.06, 0.68, 0, 0, 0, b);
      for (const s of [-1, 1]) b.append(lathe([[0, 0], [0.16, 0], [0.16, 0.05], [0.08, 0.09], [0.08, 0.2], [0.17, 0.27], [0.15, 0.36], [0, 0.38]], 20).done(), s * (W / 2 - 0.55), 0.03, 0);
      return b.done();
    },
    ring: () => extrudeStar(circleOutline(RING_R - 0.03, 72), 0.14, 1.17).done(),
    stop: () => {
      // A lug on the ring with a blade that reaches in over the wheel.
      const b = new Builder();
      box(0.34, 0.14, 0.24, 0, 0.13, 1.42, b);
      box(0.07, 0.16, 0.62, 0, 0.16, 1.1, b);
      return b.done();
    },
    shaft: () => cylinderY(0.1, -1.72, 0.1, 18),
    axle: () => cylinderZ(0.075, 1.0 - LAST_Z, 16),
    drumShaft: () => merge([cylinderZ(0.065, 2.7, 14), 0, 0, -0.8]),
    stylus: () => lathe([[0, 0], [0.035, 0.04], [0.055, 0.5], [0.06, 1.5], [0.1, 1.7], [0.13, 2.3], [0.12, 3.1], [0.05, 3.35], [0, 3.38]], 18).done(),
    click: () => {
      // Hinged at the origin; its tip hangs between two pins near the top of the counting wheel.
      return extrudePolygon([[-0.1, -0.09], [0.1, -0.1], [0.72, -0.2], [0.93, -0.44], [1.0, -0.42], [0.98, -0.18], [0.76, -0.04], [0.08, 0.1], [-0.1, 0.09]], 0.16).done();
    },
    clickPin: () => cylinderZ(0.06, 0.34, 14),
  };
  for (const r of kinds) {
    const step = TAU / r, fine = r > 10, pin = r === 10 ? 0.06 : r === 12 ? 0.052 : 0.04;
    meshes[`ringDigits${r}`] = () => faceDigits(labelsFor(r), 1.335, 0.071, fine ? (r === 20 ? 0.19 : 0.23) : 0.27, restAngle(r), 1);
    meshes[`wheel${r}`] = () => {
      const b = new Builder();
      b.append(spokedWheel(1.13, 0.1, r, 0.1, 0.3, fine ? 0.13 : 0.2), 0, 0, 0, -Math.PI / 2);
      const boss = lathe([[0.3, 0.04], [0.29, 0.1], [0.2, 0.15], [0.17, 0.15], [0.17, 0.2], [0.13, 0.24], [0, 0.25]], 28).done();
      b.append(boss, 0, 0, 0, 0, Math.PI / 2);
      return b.done();
    };
    // Built with the pins towards +z; Z_TO_NEG_Y turns them down. Seen from below, angles run the other way.
    meshes[`crown${r}`] = () => {
      const b = new Builder();
      extrudeStar(circleOutline(1.04, 56), 0.09, 0.1, b);
      b.append(cylinderZ(0.24, 0.2, 24), 0, 0, -0.1);
      pins(b, r, PIN_R, pin, 0.04, 0.54);
      return b.done();
    };
    meshes[`first${r}`] = () => {
      const b = new Builder();
      b.append(spokedWheel(1.04, 0.09, 4, 0.28, 0.24, 0.22));
      pins(b, r, PIN_R, pin, 0.04, 0.54);
      return b.done();
    };
    meshes[`count${r}`] = () => {
      const b = new Builder();
      b.append(spokedWheel(1.1, 0.09, 4, 0.22, 0.22, 0.13));
      pins(b, r, RIM_R, r === 20 ? 0.036 : 0.045, -0.4, -0.04, RIM_PHASE);
      return b.done();
    };
    meshes[`last${r}`] = () => {
      const b = new Builder();
      extrudeStar(circleOutline(0.58, 40), 0.08, 0.05, b);
      pins(b, r, 0.48, r === 20 ? 0.03 : 0.045, -0.42, -0.03, Math.PI / 2);
      return b.done();
    };
    meshes[`drumGear${r}`] = () => {
      const b = new Builder();
      b.append(gear(r, 0.96 / r, 0.16, 0.06), 0, 0, 0, -Math.PI / 2 + step / 2);
      b.append(cylinderZ(0.14, 0.3, 16));
      return b.done();
    };
    const size = r === 10 ? 0.52 : r === 12 ? 0.36 : 0.23;
    // Set back a little, to stand in the middle of the window for someone looking from the front.
    const back = 0.1;
    meshes[`drumDigits${r}`] = () => merge(rimDigits(labelsFor(r), DRUM_R + 0.004, size, Math.PI / 2, -1, 'axial', ROW_Z - back), rimDigits(complementFor(r), DRUM_R + 0.004, size, Math.PI / 2, -1, 'axial', -ROW_Z - back));
  }
  meshes.drum = () => cylinderZ(DRUM_R, 1.5, 64);
  meshes.drumCaps = () => {
    const b = new Builder();
    for (const s of [-1, 1]) b.append(disc(DRUM_R - 0.12, 0.03, 0, 48), 0, 0, s * 0.755);
    b.append(cylinderZ(0.14, 1.64, 16));
    return b.done();
  };
  // One fork and one set of carry pins per shape: they depend on the wheel below and the wheel above.
  const shapeKey = (k: number) => `${radices[k]}-${radices[k + 1]}`;
  for (let k = 0; k + 1 < n; k++) {
    const s = sautoirs[k]!, key = shapeKey(k);
    meshes[`carryPins${key}`] ??= () => {
      const b = new Builder();
      b.append(cylinderZ(0.17, 0.12, 24));
      for (const p of [0, 1] as const) {
        const a = pinAngle(s, p, 0);
        // An arm from the axle to each pin, slender enough to see the prongs behind.
        b.append(extrudePolygon([[0, -0.1], [s.pinR, -0.075], [s.pinR + 0.075, 0], [s.pinR, 0.075], [0, 0.1]], 0.06).done(), 0, 0, 0, a);
        b.append(cylinderZ(CARRY_PIN, 0.44, 14), s.pinR * Math.cos(a), s.pinR * Math.sin(a), -0.2);
      }
      return b.done();
    };
    meshes[`fork${key}`] ??= () => {
      const b = new Builder();
      extrudePolygon(forkOutline(s), 0.2, b, 0.018);
      b.append(cylinderZ(0.2, 0.3, 24)); // the boss round the axle
      const g = -s.max / 4 - 0.12;
      b.append(cylinderZ(0.36, 0.2, 32), 1.42 * Math.cos(g), 1.42 * Math.sin(g), -0.16); // the weight
      b.append(cylinderZ(0.06, 0.62, 14), PAWL[0], PAWL[1], 0.28); // the pawl's hinge
      return b.done();
    };
    const nextR = radices[k + 1]!;
    meshes[`pawl${nextR}`] ??= () => {
      // Hinged at the origin (PAWL on the sautoir); its tooth stands up behind a pin of the next counting wheel.
      const a = RIM_PHASE;
      const face = RIM_R * Math.cos(a) + (nextR === 20 ? 0.036 : 0.045) - PAWL[0], y = RIM_R * Math.sin(a) - PAWL[1];
      return extrudePolygon([[-0.1, 0.02], [-0.02, -0.1], [0.1, -0.03], [0.08, 0.08], [-0.02, 0.09], [face + 0.3, y - 0.04], [face, y + 0.07], [face, y - 0.2], [face + 0.12, y - 0.24]].reverse() as [number, number][], 0.16).done();
    };
  }

  const nodes: NodeDef[] = [
    { name: 'base', parts: [part('base', 'wood')] },
    { name: 'frame', parts: [part('frame', 'darkBrass')] },
    { name: 'clickRail', parts: [part('clickRail', 'darkBrass')] },
    { name: 'stops', label: 'Buffer stops', info: 'Each falling sautoir comes to rest on one, so that it can push the next wheel by exactly one step.', parts: [part('stops', 'iron')] },
    { name: 'lid', label: 'Lid', info: 'The dials are sunk in it. Press “Look inside” to lift it off.', parts: [part('lid', 'brass')] },
    { name: 'walls', parts: [part('walls', 'wood')] },
    { name: 'windows', label: 'Windows', info: 'Two rows: the front row shows the digits, the back row their complements.', parts: [part('windows', 'brass'), part('places', 'decal')] },
    { name: 'bar', label: 'Sliding bar', info: 'Covers one row of windows: slide it to read the digits, or their nines’ complements for subtraction.', parts: [part('bar', 'darkBrass')] },
    { name: 'stylus', label: 'Stylus', info: 'Goes between two spokes of the input wheel, opposite the digit to add, and turns it to the stop.', parts: [part('stylus', 'steel')] },
  ];
  for (let k = 0; k < n; k++) {
    const r = radices[k]!;
    const place = PLACE_NAMES(r, k);
    nodes.push(
      { name: `ring${k}`, label: `Dial ring (${place})`, info: 'Fixed. Tap a figure to dial it: the stylus goes in opposite the figure and turns the wheel clockwise to the stop.', parts: [part('ring', 'steel'), part(`ringDigits${r}`, 'decal')] },
      { name: `stop${k}`, label: 'Stop', info: 'The stylus is turned until it meets this blade: the wheel has then moved on by the digit dialled.', parts: [part('stop', 'iron')] },
      { name: `wheel${k}`, label: `Input wheel (${place})`, info: `Turned clockwise only. It has ${r} spaces, one for each position.`, parts: [part(`wheel${r}`, 'brass')] },
      { name: `shaft${k}`, parts: [part('shaft', 'steel')] },
      { name: `crown${k}`, label: 'Crown wheel', info: 'Its pins hang down among the pins of the upright wheel behind it and push them sideways: a turn about a vertical shaft becomes a turn about a horizontal one.', parts: [part(`crown${r}`, 'brass')] },
      { name: `first${k}`, label: 'First pin wheel', info: 'Pins against pins, as in the lantern gears of mills and tower clocks: strong, forgiving, and easy to make.', parts: [part(`first${r}`, 'brass')] },
      { name: `axle${k}`, label: 'Main axle', info: 'Carries the first pin wheel, the counting wheel, the carry pins and, at the back, the pin wheel that turns the drum. The sautoir of the column to the right hangs on it, free to swing.', parts: [part('axle', 'steel')] },
      { name: `count${k}`, label: `Counting wheel (${place})`, info: 'One pin for each position. The click above holds it in place; the pawl of the sautoir below pushes it on when the column to the right carries.', parts: [part(`count${r}`, 'brass')] },
      { name: `click${k}`, label: 'Click', info: 'Drops behind each pin as it passes: the wheel can turn forwards but not back, and always comes to rest on a whole digit.', parts: [part('click', 'steel'), part('clickPin', 'steel')] },
      { name: `last${k}`, label: 'Drum pin wheel', info: 'Passes the main axle’s turn up to the number drum.', parts: [part(`last${r}`, 'brass')] },
      { name: `gear${k}`, parts: [part(`drumGear${r}`, 'steel'), part('drumShaft', 'steel')] },
      { name: `drum${k}`, label: `Number drum (${place})`, info: 'Two rows of figures: the digit, and its complement. One row shows through the windows.', parts: [part('drum', 'ivory'), part('drumCaps', 'darkBrass'), part(`drumDigits${r}`, 'decal')] },
    );
    if (k + 1 < n) {
      const key = shapeKey(k);
      nodes.push(
        { name: `pins${k}`, label: 'Carry pins', info: 'As the digit goes from 4 to 9 these two pins, one after the other, lift the prongs of the sautoir; halfway from 9 to 0 the second lets go.', parts: [part(`carryPins${key}`, 'blue')] },
        { name: `fork${k}`, label: 'Sautoir', info: 'A weighted fork, free to swing on the next column’s axle. Lifted slowly by this column’s carry pins, it falls at the carry and pushes the next column on by one.', parts: [part(`fork${key}`, 'red')] },
        { name: `pawl${k}`, label: 'Sautoir’s pawl', info: 'Springs past the next counting wheel’s pins as the sautoir rises, and pushes one of them as it falls.', parts: [part(`pawl${radices[k + 1]}`, 'steel')] },
      );
    }
  }
  const ix = nodeIndex(nodes);
  const N = (name: string) => ix[name] ?? -1;
  const cols = radices.map((r, k) => ({
    ring: N(`ring${k}`), stop: N(`stop${k}`), wheel: N(`wheel${k}`), shaft: N(`shaft${k}`), crown: N(`crown${k}`), first: N(`first${k}`), axle: N(`axle${k}`), count: N(`count${k}`), click: N(`click${k}`), last: N(`last${k}`), gear: N(`gear${k}`), drum: N(`drum${k}`), pins: N(`pins${k}`), fork: N(`fork${k}`), pawl: N(`pawl${k}`), x: xs[k]!, r,
    // The driving crown pin just touches the pin it pushes.
    lash: (r === 10 ? 0.12 : r === 12 ? 0.104 : 0.08) / PIN_R,
  }));
  const [iBase, iFrame, iClickRail, iStops, iLid, iWalls, iWindows, iBar, iStylus] = ['base', 'frame', 'clickRail', 'stops', 'lid', 'walls', 'windows', 'bar', 'stylus'].map(N) as [number, number, number, number, number, number, number, number, number];

  return {
    key: `pascaline-${radices.join('-')}`,
    meshes,
    nodes,
    camera: pascalineCameras(n).open,
    pose(m, s) {
      const M = s.machine;
      fixed(m, iBase, 0, 0, 0);
      fixed(m, iFrame, 0, 0, 0);
      fixed(m, iClickRail, 0, 0, 0);
      fixed(m, iStops, 0, 0, 0);
      fixed(m, iWindows, 0, 0, 0);
      fixed(m, iBar, 0, 0.035, DRUM_Z - ROW_Z + 2 * ROW_Z * s.bar);
      if (s.open >= 0.999) {
        hide(m, iLid);
        hide(m, iWalls);
      } else {
        const up = 14 * s.open * s.open;
        fixed(m, iLid, 0, up, 0);
        fixed(m, iWalls, 0, up, 0);
      }
      if (s.section) hide(m, iFrame);
      const st = M.stylus();
      if (st && !s.section) {
        const c = cols[st.wheel]!;
        const a = restAngle(c.r) + (st.left / c.r) * TAU;
        // Leaning a little towards the operator, as a hand holds it.
        fixed(m, iStylus, c.x + 0.84 * Math.cos(a), -0.12 + st.up * 1.6, DIAL_Z - 0.84 * Math.sin(a), 1, 0, 0, 0.3);
      } else hide(m, iStylus);

      for (let k = 0; k < n; k++) {
        const c = cols[k]!;
        const pos = M.position(k);
        const turn = (pos / c.r) * TAU;
        if (s.section) {
          hide(m, c.ring); hide(m, c.stop); hide(m, c.wheel); hide(m, c.shaft); hide(m, c.crown); hide(m, c.first);
        } else {
          // Seen from above the input wheel turns clockwise, so the crown wheel's hindmost pins move right …
          onAxis(m, c.ring, Z_TO_Y, c.x, 0.0, DIAL_Z, 0);
          fixed(m, c.stop, c.x, 0, DIAL_Z);
          onAxis(m, c.wheel, Z_TO_Y, c.x, 0.0, DIAL_Z, -turn);
          fixed(m, c.shaft, c.x, 0, DIAL_Z, 0, 1, 0, -turn);
          onAxis(m, c.crown, Z_TO_NEG_Y, c.x, -0.95, DIAL_Z, turn - Math.PI / 2);
          // … and the top of the upright pin wheel with them: clockwise again, seen from the front.
          fixed(m, c.first, c.x, AXLE_Y, 0.57, 0, 0, 1, Math.PI / 2 - turn - c.lash);
        }
        fixed(m, c.axle, c.x, AXLE_Y, (1.0 + LAST_Z) / 2, 0, 0, 1, -turn);
        fixed(m, c.count, c.x, AXLE_Y, COUNT_Z, 0, 0, 1, -turn);
        // The click rides up over each pin and drops behind it.
        const f = frac(pos);
        fixed(m, c.click, c.x - 0.97, AXLE_Y + 1.32, -0.22, 0, 0, 1, 0.13 * smooth(0.45, 0.82, f) * (1 - smooth(0.92, 1, f)));
        fixed(m, c.last, c.x, AXLE_Y, LAST_Z, 0, 0, 1, -turn);
        // The drum turns the other way; it shows the digit at its top.
        fixed(m, c.gear, c.x, DRUM_Y, -1.74, 0, 0, 1, turn);
        fixed(m, c.drum, c.x, DRUM_Y, DRUM_Z, 0, 0, 1, turn);
        if (c.fork < 0) continue;
        const next = cols[k + 1]!;
        const lift = M.sautoir(k);
        fixed(m, c.pins, c.x, AXLE_Y, CAM_Z, 0, 0, 1, -turn);
        fixed(m, c.fork, next.x, AXLE_Y, FORK_Z, 0, 0, 1, lift);
        // The pawl springs outwards as a pin of the next wheel goes by, whichever of the two is moving.
        let u = frac((lift / TAU) * next.r + M.position(k + 1));
        if (u > 0.9995) u = 0;
        const flex = 0.24 * smooth(0.6, 0.86, u) * (1 - smooth(0.95, 0.9995, u));
        const cl = Math.cos(lift), sl = Math.sin(lift);
        fixed(m, c.pawl, next.x + PAWL[0] * cl - PAWL[1] * sl, AXLE_Y + PAWL[0] * sl + PAWL[1] * cl, -0.24, 0, 0, 1, lift + flex);
      }
    },
  };
}

/** Ways of looking at a machine of n columns. */
export function pascalineCameras(n: number): Record<'closed' | 'open' | 'carry' | 'close', CameraDef> {
  const w = n * S;
  return {
    closed: { target: [0, -1.6, -0.1], distance: w * 1.0 + 9, yaw: 0.3, pitch: 0.78, fov: 0.5, aspect: 2.35 },
    open: { target: [0, -1.75, 0], distance: w * 0.98 + 9, yaw: 0.4, pitch: 0.42, fov: 0.5, aspect: 2.35 },
    carry: { target: [0, -1.85, -0.5], distance: w * 0.84 + 5, yaw: 0.16, pitch: 0.3, fov: 0.5, aspect: 2.35 },
    close: { target: [((n - 1) / 2 - 1) * S, -2.05, -0.5], distance: 10.5, yaw: 0.2, pitch: 0.1, fov: 0.5, aspect: 2.0 },
  };
}

/** Which digit a tap on a dial means: the digit engraved nearest to world point (x, z) on column k's ring. */
export function dialDigit(radices: number[], k: number, x: number, z: number): number {
  const r = radices[k]!;
  const cx = ((radices.length - 1) / 2 - k) * S;
  const a = Math.atan2(-(z - DIAL_Z), x - cx);
  return ((Math.round(((a - restAngle(r)) / TAU) * r) % r) + r) % r;
}
