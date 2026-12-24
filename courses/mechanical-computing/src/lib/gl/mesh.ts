/**
 * Procedural meshes for machine parts: pure TypeScript, no DOM, so they are built and tested in Node.
 *
 * A mesh is flat-shaded where a part has sharp edges (tooth flanks, faces) and smooth where it is round
 * (the circumference of a shaft). Edges are chamfered by default: no real part has a perfectly sharp edge, and
 * the thin bright line where a chamfer catches the light is most of what makes metal look like metal. Builders
 * also record feature lines (`edges`), which the drawing look inks. Units are arbitrary; the course uses one unit ≈ one centimetre.
 * Every builder returns a fresh MeshData; callers cache by key (see ./cache.ts).
 */
import { TAU } from './math.ts';

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  /** Texture coordinates for glyph decals; elsewhere u = 1 marks a face turned on a lathe about the z axis. */
  uvs: Float32Array;
  /** Feature lines, as pairs of points (x, y, z, x, y, z), drawn in the drawing look. */
  edges?: Float32Array;
  indices: Uint32Array;
  /** Bounding sphere in model space: centre and radius. */
  bounds: [number, number, number, number];
}

/** Accumulates vertices and triangles; `done()` produces typed arrays. */
export class Builder {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  i: number[] = [];
  /** Feature lines: six numbers per segment. */
  e: number[] = [];

  get count(): number {
    return this.p.length / 3;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0): number {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.t.push(u, v);
    return this.count - 1;
  }

  tri(a: number, b: number, c: number): void {
    this.i.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.i.push(a, b, c, a, c, d);
  }

  /** A feature line from (x0, y0, z0) to (x1, y1, z1). */
  line(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    this.e.push(x0, y0, z0, x1, y1, z1);
  }

  /** A flat quad from four points in counter-clockwise order (seen from the front). */
  flatQuad(a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>, d: ArrayLike<number>): void {
    const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!;
    const vx = d[0]! - a[0]!, vy = d[1]! - a[1]!, vz = d[2]! - a[2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const i0 = this.vertex(a[0]!, a[1]!, a[2]!, nx, ny, nz);
    const i1 = this.vertex(b[0]!, b[1]!, b[2]!, nx, ny, nz);
    const i2 = this.vertex(c[0]!, c[1]!, c[2]!, nx, ny, nz);
    const i3 = this.vertex(d[0]!, d[1]!, d[2]!, nx, ny, nz);
    this.quad(i0, i1, i2, i3);
  }

  /** Append another mesh, transformed by a rigid placement (translation + rotation about z, then about x). */
  append(m: MeshData, tx = 0, ty = 0, tz = 0, rz = 0, rx = 0): void {
    const base = this.count;
    const cz = Math.cos(rz), sz = Math.sin(rz), cx = Math.cos(rx), sx = Math.sin(rx);
    // The rotation as a matrix, applied in place: this is the inner loop of every compound part.
    const xx = cz, xy = -sz, yx = sz * cx, yy = cz * cx, yz = -sx, zx = sz * sx, zy = cz * sx, zz = cx;
    const { positions: p, normals: n, uvs } = m;
    for (let k = 0, u = 0; k < p.length; k += 3, u += 2) {
      const x = p[k]!, y = p[k + 1]!, z = p[k + 2]!, a = n[k]!, b = n[k + 1]!, c = n[k + 2]!;
      this.vertex(xx * x + xy * y + tx, yx * x + yy * y + yz * z + ty, zx * x + zy * y + zz * z + tz, xx * a + xy * b, yx * a + yy * b + yz * c, zx * a + zy * b + zz * c, uvs[u]!, uvs[u + 1]!);
    }
    for (const idx of m.indices) this.i.push(idx + base);
    const e = m.edges;
    if (e) for (let k = 0; k < e.length; k += 3) this.e.push(xx * e[k]! + xy * e[k + 1]! + tx, yx * e[k]! + yy * e[k + 1]! + yz * e[k + 2]! + ty, zx * e[k]! + zy * e[k + 1]! + zz * e[k + 2]! + tz);
  }

  /** Apply `f` to every point from index `from` on, and `g` to its normal (for placements append cannot express). */
  warp(from: { v: number; e: number }, f: (p: [number, number, number]) => [number, number, number], g = f): void {
    for (let k = from.v * 3; k < this.p.length; k += 3) {
      [this.p[k], this.p[k + 1], this.p[k + 2]] = f([this.p[k]!, this.p[k + 1]!, this.p[k + 2]!]);
      [this.n[k], this.n[k + 1], this.n[k + 2]] = g([this.n[k]!, this.n[k + 1]!, this.n[k + 2]!]);
    }
    for (let k = from.e; k < this.e.length; k += 3) [this.e[k], this.e[k + 1], this.e[k + 2]] = f([this.e[k]!, this.e[k + 1]!, this.e[k + 2]!]);
  }

  /** Where the next append will start, for `warp`. */
  mark(): { v: number; e: number } {
    return { v: this.count, e: this.e.length };
  }

  done(): MeshData {
    const positions = new Float32Array(this.p);
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < positions.length; k += 3) {
      const x = positions[k]!, y = positions[k + 1]!, z = positions[k + 2]!;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    if (!positions.length) x0 = y0 = z0 = x1 = y1 = z1 = 0;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    let r2 = 0;
    for (let k = 0; k < positions.length; k += 3) r2 = Math.max(r2, (positions[k]! - cx) ** 2 + (positions[k + 1]! - cy) ** 2 + (positions[k + 2]! - cz) ** 2);
    return { positions, normals: new Float32Array(this.n), uvs: new Float32Array(this.t), indices: new Uint32Array(this.i), bounds: [cx, cy, cz, Math.sqrt(r2)], edges: new Float32Array(this.e) };
  }
}

/** Cosine of the crease angle: neighbouring side walls that turn by less than this are shaded as one curve. */
const SMOOTH = Math.cos((28 * Math.PI) / 180);

/** Default chamfer for a part of thickness w: enough to catch the light, never enough to change its shape. */
export const chamferFor = (w: number) => Math.min(0.035, w * 0.16);

/** Unit outward normals of each edge of a counter-clockwise outline. */
function edgeNormals(outline: [number, number][]): [number, number][] {
  return outline.map(([x0, y0], k) => {
    const [x1, y1] = outline[(k + 1) % outline.length]!;
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    return [(y1 - y0) / l, -(x1 - x0) / l];
  });
}

/**
 * The side of an extrusion: walls from z0 to z1, smooth where the outline is a curve and creased at corners,
 * with chamfers that step in to the two inner outlines (`inset`, at the faces). Records the feature lines.
 */
function sideWalls(b: Builder, outline: [number, number][], inset: [number, number][], z0: number, z1: number, c: number): void {
  const n = outline.length;
  const en = edgeNormals(outline);
  const q = Math.SQRT1_2;
  // One wall strip of edge k: between heights za and zb, on the outline or its inset, with normals tilted by nz.
  const strip = (a0: [number, number], a1: [number, number], za: number, b1: [number, number], b0: [number, number], zb: number, x0: number, y0: number, x1: number, y1: number, s: number, nz: number) =>
    b.quad(b.vertex(a0[0], a0[1], za, x0 * s, y0 * s, nz), b.vertex(a1[0], a1[1], za, x1 * s, y1 * s, nz), b.vertex(b1[0], b1[1], zb, x1 * s, y1 * s, nz), b.vertex(b0[0], b0[1], zb, x0 * s, y0 * s, nz));
  // Whether the corner before edge k is shallow enough to shade as a curve, and how sharply it turns.
  const turn = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const p = en[(k + n - 1) % n]!, c = en[k]!;
    turn[k] = p[0] * c[0] + p[1] * c[1];
  }
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    const p0 = outline[k]!, p1 = outline[k1]!, i0 = inset[k]!, i1 = inset[k1]!;
    const [ex, ey] = en[k]!;
    let x0 = ex, y0 = ey, x1 = ex, y1 = ey;
    if (turn[k]! >= SMOOTH) {
      const p = en[(k + n - 1) % n]!, l = Math.hypot(p[0] + ex, p[1] + ey) || 1;
      x0 = (p[0] + ex) / l; y0 = (p[1] + ey) / l;
    }
    if (turn[k1]! >= SMOOTH) {
      const p = en[k1]!, l = Math.hypot(p[0] + ex, p[1] + ey) || 1;
      x1 = (p[0] + ex) / l; y1 = (p[1] + ey) / l;
    }
    strip(p0, p1, z0 + c, p1, p0, z1 - c, x0, y0, x1, y1, 1, 0);
    if (c > 0) {
      strip(p0, p1, z1 - c, i1, i0, z1, x0, y0, x1, y1, q, q);
      strip(i0, i1, z0, p1, p0, z0 + c, x0, y0, x1, y1, q, -q);
    }
    b.line(p0[0], p0[1], z1, p1[0], p1[1], z1);
    b.line(p0[0], p0[1], z0, p1[0], p1[1], z0);
    if (turn[k]! < 0.6) b.line(p0[0], p0[1], z0, p0[0], p0[1], z1);
  }
}

/**
 * Extrude a closed 2D outline that is star-shaped about the origin (every ray from the origin crosses it
 * once: gears, cams, discs, ratchets) between z = -w/2 and z = +w/2, with an optional circular bore.
 * Points must go counter-clockwise.
 */
export function extrudeStar(outline: [number, number][], w: number, bore = 0, b = new Builder(), chamfer = chamferFor(w)): Builder {
  const n = outline.length;
  const z0 = -w / 2, z1 = w / 2;
  const inset = outline.map(([x, y]) => {
    const f = 1 - chamfer / Math.max(chamfer * 2, Math.hypot(x, y));
    return [x * f, y * f] as [number, number];
  });
  // Faces (front +z and back -z): a ring of quads between the bore and the outline, or a fan.
  for (const [z, nz] of [[z1, 1], [z0, -1]] as const) {
    const ring: number[] = [], inner: number[] = [];
    for (const [x, y] of inset) {
      ring.push(b.vertex(x, y, z, 0, 0, nz, 1));
      const a = Math.atan2(y, x);
      inner.push(b.vertex(bore * Math.cos(a), bore * Math.sin(a), z, 0, 0, nz, 1));
    }
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      if (nz > 0) b.quad(inner[k]!, ring[k]!, ring[k1]!, inner[k1]!);
      else b.quad(inner[k]!, inner[k1]!, ring[k1]!, ring[k]!);
    }
  }
  sideWalls(b, outline, inset, z0, z1, chamfer);
  if (bore > 0) {
    // The bore wall, smooth, facing inwards.
    const seg = n;
    const idx: number[] = [];
    for (let k = 0; k < seg; k++) {
      const a = Math.atan2(outline[k]![1], outline[k]![0]);
      const c = Math.cos(a), s = Math.sin(a);
      idx.push(b.vertex(bore * c, bore * s, z0, -c, -s, 0), b.vertex(bore * c, bore * s, z1, -c, -s, 0));
    }
    for (let k = 0; k < seg; k++) {
      const k1 = (k + 1) % seg;
      b.quad(idx[2 * k]!, idx[2 * k + 1]!, idx[2 * k1 + 1]!, idx[2 * k1]!);
      const o0 = idx[2 * k]! * 3, o1 = idx[2 * k1]! * 3;
      b.line(b.p[o0]!, b.p[o0 + 1]!, z0, b.p[o1]!, b.p[o1 + 1]!, z0);
      b.line(b.p[o0]!, b.p[o0 + 1]!, z1, b.p[o1]!, b.p[o1 + 1]!, z1);
    }
  }
  return b;
}

/** Outline of an involute spur gear: `teeth` teeth of module `m` (pitch radius m·teeth/2), 20° pressure angle. */
export function gearOutline(teeth: number, m: number, samples = 4): [number, number][] {
  const rp = (m * teeth) / 2;
  const ra = rp + m * 0.95;
  const rr = Math.max(rp - 1.2 * m, m * 0.6);
  const alpha = (20 * Math.PI) / 180;
  const rb = rp * Math.cos(alpha);
  const inv = (phi: number) => Math.tan(phi) - phi;
  const half = (r: number) => Math.PI / (2 * teeth) + inv(alpha) - (r <= rb ? 0 : inv(Math.acos(rb / r)));
  const pts: [number, number][] = [];
  const step = TAU / teeth;
  const rs = Math.max(rb, rr);
  for (let t = 0; t < teeth; t++) {
    const c = t * step;
    // Root arc before this tooth.
    const prevRight = c - step + half(rs);
    const left = c - half(rs);
    for (let k = 1; k < samples; k++) {
      const a = prevRight + ((left - prevRight) * k) / samples;
      pts.push([rr * Math.cos(a), rr * Math.sin(a)]);
    }
    // Left flank, going out.
    for (let k = 0; k <= samples; k++) {
      const r = rs + ((ra - rs) * k) / samples;
      const a = c - half(r);
      const rr2 = k === 0 && rs > rr ? rr : r;
      if (k === 0 && rs > rr) pts.push([rr2 * Math.cos(a), rr2 * Math.sin(a)]);
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    // Right flank, coming in.
    for (let k = samples; k >= 0; k--) {
      const r = rs + ((ra - rs) * k) / samples;
      const a = c + half(r);
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
      if (k === 0 && rs > rr) pts.push([rr * Math.cos(a), rr * Math.sin(a)]);
    }
  }
  return pts;
}

export function gear(teeth: number, m: number, w: number, bore = 0): MeshData {
  return extrudeStar(gearOutline(teeth, m), w, bore).done();
}

/** A ratchet wheel: `teeth` saw teeth between radii r0 and r1. */
export function ratchetOutline(teeth: number, r0: number, r1: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let t = 0; t < teeth; t++) {
    const a = (t / teeth) * TAU, a2 = ((t + 0.96) / teeth) * TAU;
    pts.push([r0 * Math.cos(a), r0 * Math.sin(a)], [r1 * Math.cos(a2), r1 * Math.sin(a2)]);
  }
  return pts;
}

export function circleOutline(r: number, seg = 48): [number, number][] {
  return Array.from({ length: seg }, (_, k) => [r * Math.cos((k / seg) * TAU), r * Math.sin((k / seg) * TAU)] as [number, number]);
}

/** A plain disc (cylinder about z) with optional bore. */
export function disc(r: number, w: number, bore = 0, seg = 48): MeshData {
  return extrudeStar(circleOutline(r, seg), w, bore).done();
}

/**
 * Surface of revolution about the y axis. `profile` is a list of (radius, y) points; it is smooth around the
 * axis, smooth along the profile where the profile bends gently, and creased where it turns a corner.
 */
export function lathe(profile: [number, number][], seg = 40, b = new Builder()): Builder {
  const m = profile.length;
  const sn: [number, number][] = [];
  for (let k = 0; k < m - 1; k++) {
    // Normal of the profile segment in the (r, y) plane.
    const nr = profile[k + 1]![1] - profile[k]![1], ny = -(profile[k + 1]![0] - profile[k]![0]);
    const l = Math.hypot(nr, ny) || 1;
    sn.push([nr / l, ny / l]);
  }
  const normal = (v: number, k: number): [number, number] => {
    const a = sn[v - 1], c = sn[v];
    if (!a || !c || a[0] * c[0] + a[1] * c[1] < SMOOTH) return sn[k]!;
    const l = Math.hypot(a[0] + c[0], a[1] + c[1]) || 1;
    return [(a[0] + c[0]) / l, (a[1] + c[1]) / l];
  };
  let lastRing = Infinity;
  for (let k = 0; k < m - 1; k++) {
    const [r0, y0] = profile[k]!, [r1, y1] = profile[k + 1]!;
    const n0 = normal(k, k), n1 = normal(k + 1, k);
    const ring: number[] = [];
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * TAU, c = Math.cos(a), sa = Math.sin(a);
      ring.push(b.vertex(r0 * c, y0, r0 * sa, n0[0] * c, n0[1], n0[0] * sa), b.vertex(r1 * c, y1, r1 * sa, n1[0] * c, n1[1], n1[0] * sa));
    }
    // Counter-clockwise seen from outside: up the profile, then round.
    for (let s = 0; s < seg; s++) b.quad(ring[2 * s]!, ring[2 * s + 1]!, ring[2 * s + 3]!, ring[2 * s + 2]!);
    // One inked ring per corner (the two lines of a small chamfer would only blur into each other).
    const prev = sn[k - 1];
    if (prev && r0 > 0 && prev[0] * sn[k]![0] + prev[1] * sn[k]![1] < 0.78 && Math.abs(y0 - lastRing) > 0.06) {
      lastRing = y0;
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * TAU, a1 = ((s + 1) / seg) * TAU;
        b.line(r0 * Math.cos(a), y0, r0 * Math.sin(a), r0 * Math.cos(a1), y0, r0 * Math.sin(a1));
      }
    }
  }
  return b;
}

/** A sphere of radius r about the origin. */
export function sphere(r: number, seg = 24): MeshData {
  const n = seg / 2;
  return lathe(Array.from({ length: n + 1 }, (_, k) => [r * Math.sin((k / n) * Math.PI), -r * Math.cos((k / n) * Math.PI)] as [number, number]), seg).done();
}

/** A turned pillar of height h standing on y = 0: a foot, a waist and a cap, as clockmakers made them. */
export function pillar(h: number, r = 0.13): MeshData {
  return lathe([[0, 0], [2 * r, 0], [2 * r, 0.9 * r], [1.25 * r, 1.4 * r], [r, 2.5 * r], [1.35 * r, 3.1 * r], [r, 3.7 * r], [0.85 * r, h * 0.55], [r, h - 2.4 * r], [1.5 * r, h - 1.6 * r], [r, h - 0.8 * r], [1.2 * r, h], [0, h]], 24).done();
}

/** A closed cylinder along y from y0 to y1, its ends chamfered. */
export function cylinderY(r: number, y0: number, y1: number, seg = 32): MeshData {
  const c = Math.min(0.03, r * 0.2, (y1 - y0) * 0.2);
  return lathe([[0, y0], [r - c, y0], [r, y0 + c], [r, y1 - c], [r - c, y1], [0, y1]], seg).done();
}

/** A closed cylinder along z, centred on the origin, length `len`. */
export function cylinderZ(r: number, len: number, seg = 32): MeshData {
  return rotateToZ(cylinderY(r, -len / 2, len / 2, seg));
}

/** Rotate a mesh built along y so that its axis is z (x stays x). */
export function rotateToZ(m: MeshData): MeshData {
  const b = new Builder();
  b.append(m, 0, 0, 0, 0, Math.PI / 2);
  return b.done();
}

/** An axis-aligned box centred on (cx, cy, cz), with chamfered edges. */
export function box(w: number, h: number, d: number, cx = 0, cy = 0, cz = 0, b = new Builder(), chamfer = Math.min(0.04, 0.14 * Math.min(w, h, d))): Builder {
  const H = [w / 2, h / 2, d / 2], C = [cx, cy, cz], c = chamfer;
  // A corner point: signs of the three axes, and which axis (if any) keeps its full extent.
  const P = (s: number[], full: number): [number, number, number] => [0, 1, 2].map((a) => C[a]! + s[a]! * (H[a]! - (a === full ? 0 : c))) as [number, number, number];
  const quadOut = (pts: [number, number, number][], out: number[]) => {
    const [p, q, r] = pts as [[number, number, number], [number, number, number], [number, number, number]];
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const nx = u[1]! * v[2]! - u[2]! * v[1]!, ny = u[2]! * v[0]! - u[0]! * v[2]!, nz = u[0]! * v[1]! - u[1]! * v[0]!;
    if (nx * out[0]! + ny * out[1]! + nz * out[2]! < 0) pts.reverse();
    const l = Math.hypot(out[0]!, out[1]!, out[2]!);
    const idx = pts.map((t) => b.vertex(t[0], t[1], t[2], out[0]! / l, out[1]! / l, out[2]! / l));
    if (idx.length === 4) b.quad(idx[0]!, idx[1]!, idx[2]!, idx[3]!);
    else b.tri(idx[0]!, idx[1]!, idx[2]!);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    const sg = (sa: number, su: number, sv: number) => {
      const s = [0, 0, 0];
      s[a] = sa; s[u] = su; s[v] = sv;
      return s;
    };
    for (const sa of S) quadOut([P(sg(sa, -1, -1), a), P(sg(sa, 1, -1), a), P(sg(sa, 1, 1), a), P(sg(sa, -1, 1), a)], sg(sa, 0, 0));
    // The four edges parallel to axis a: a chamfer strip and an inked line each.
    for (const su of S)
      for (const sv of S) {
        const lo = sg(-1, su, sv), hi = sg(1, su, sv);
        if (c > 0) quadOut([P(lo, u), P(hi, u), P(hi, v), P(lo, v)], sg(0, su, sv));
        b.line(cx + lo[0]! * H[0]!, cy + lo[1]! * H[1]!, cz + lo[2]! * H[2]!, cx + hi[0]! * H[0]!, cy + hi[1]! * H[1]!, cz + hi[2]! * H[2]!);
      }
  }
  if (c > 0) for (const x of S) for (const y of S) for (const z of S) quadOut([P([x, y, z], 0), P([x, y, z], 1), P([x, y, z], 2)], [x, y, z]);
  return b;
}

/**
 * Extrude any simple polygon (counter-clockwise, no holes) along z by `w`, centred on z = 0. Faces are
 * triangulated by ear clipping; edges are chamfered. Used for levers, plates and frames.
 */
export function extrudePolygon(outline: [number, number][], w: number, b = new Builder(), chamfer = chamferFor(w)): Builder {
  const en = edgeNormals(outline);
  const n = outline.length;
  const inset = outline.map(([x, y], k) => {
    // Step in along the mitre of the two edges that meet here (limited at very sharp corners).
    const [ax, ay] = en[(k + n - 1) % n]!, [bx, by] = en[k]!;
    const s = chamfer / Math.max(0.35, 1 + ax * bx + ay * by);
    return [x - (ax + bx) * s, y - (ay + by) * s] as [number, number];
  });
  const tris = earClip(inset);
  for (const [z, nz] of [[w / 2, 1], [-w / 2, -1]] as const) {
    const idx = inset.map(([x, y]) => b.vertex(x, y, z, 0, 0, nz));
    for (const [p, q, r] of tris) nz > 0 ? b.tri(idx[p]!, idx[q]!, idx[r]!) : b.tri(idx[p]!, idx[r]!, idx[q]!);
  }
  sideWalls(b, outline, inset, -w / 2, w / 2, chamfer);
  return b;
}

/** Ear-clipping triangulation of a simple counter-clockwise polygon; returns index triples. */
export function earClip(poly: [number, number][]): [number, number, number][] {
  const idx = poly.map((_, i) => i);
  const out: [number, number, number][] = [];
  const cross = (a: number, b: number, c: number) => {
    const [ax, ay] = poly[a]!, [bx, by] = poly[b]!, [cx, cy] = poly[c]!;
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  };
  const inside = (p: number, a: number, b: number, c: number) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let clipped = false;
    for (let k = 0; k < idx.length; k++) {
      const a = idx[(k + idx.length - 1) % idx.length]!, b = idx[k]!, c = idx[(k + 1) % idx.length]!;
      if (cross(a, b, c) <= 1e-12) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && inside(p, a, b, c))) continue;
      out.push([a, b, c]);
      idx.splice(k, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) out.push([idx[0]!, idx[1]!, idx[2]!]);
  return out;
}

/**
 * A pin wheel: a disc of radius r and width w with `pins` cylindrical pins of radius pr standing out of its
 * +z face at radius pinR, each `pinLen` long. The Pascaline's wheels and lantern pinions are built from it.
 */
export function pinWheel(r: number, w: number, pins: number, pinR: number, pinRadius: number, pinLen: number, bore = 0): MeshData {
  const b = extrudeStar(circleOutline(r, 48), w, bore);
  const pin = cylinderZ(pinRadius, pinLen, 10);
  for (let k = 0; k < pins; k++) {
    const a = (k / pins) * TAU;
    b.append(pin, pinR * Math.cos(a), pinR * Math.sin(a), w / 2 + pinLen / 2);
  }
  return b.done();
}

/** Spokes: a ring with `n` radial spokes and a hub (a wheel you can see through). */
export function spokedWheel(r: number, w: number, n: number, rim: number, hub: number, spokeW: number): MeshData {
  const b = new Builder();
  // Rim as an annulus.
  const outer = circleOutline(r, 64);
  extrudeStar(outer, w, r - rim, b);
  extrudeStar(circleOutline(hub, 24), w, 0, b);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU;
    const spoke = box(r - rim - hub + 0.02, spokeW, w * 0.8, (r - rim + hub) / 2, 0, 0).done();
    b.append(spoke, 0, 0, 0, a);
  }
  return b.done();
}

/** A rectangular rack or bar with teeth along its top edge (pitch p, tooth height h), length len, along x. */
export function rack(len: number, height: number, w: number, p: number, h: number): MeshData {
  const pts: [number, number][] = [[-len / 2, -height / 2], [len / 2, -height / 2], [len / 2, height / 2]];
  const n = Math.floor(len / p);
  for (let k = n - 1; k >= 0; k--) {
    const x = -len / 2 + k * p;
    pts.push([x + p * 0.75, height / 2], [x + p * 0.6, height / 2 + h], [x + p * 0.4, height / 2 + h], [x + p * 0.25, height / 2]);
  }
  pts.push([-len / 2, height / 2]);
  return extrudePolygon(pts, w).done();
}

// ───────────── Glyph decals ─────────────
// Glyphs live in a 8×8 atlas (src/lib/gl/glyphs.ts draws it in the browser). A decal is a quad whose
// UVs pick one cell; the decal shader keeps only the glyph's ink.

export const GLYPHS = '0123456789+−×÷=.,:ABCDEFGHIJKLMNOPQRSTUVWXYZ?!-/()<>*#%abcdefghijklmnopqrstu';
export const ATLAS = 8;

export function glyphCell(ch: string): [number, number, number, number] {
  let i = GLYPHS.indexOf(ch);
  if (i < 0) i = GLYPHS.indexOf('?');
  const cx = i % ATLAS, cy = Math.floor(i / ATLAS);
  return [cx / ATLAS, cy / ATLAS, (cx + 1) / ATLAS, (cy + 1) / ATLAS];
}

/**
 * Add one glyph quad centred at `c`, spanning `right` (half-width vector) and `up` (half-height vector), with
 * normal right × up. The small `lift` along the normal keeps it clear of the surface beneath.
 */
export function glyph(b: Builder, ch: string, c: ArrayLike<number>, right: ArrayLike<number>, up: ArrayLike<number>, lift = 0.004): void {
  if (ch === ' ') return;
  let nx = right[1]! * up[2]! - right[2]! * up[1]!, ny = right[2]! * up[0]! - right[0]! * up[2]!, nz = right[0]! * up[1]! - right[1]! * up[0]!;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  const [u0, v0, u1, v1] = glyphCell(ch);
  const px = c[0]! + nx * lift, py = c[1]! + ny * lift, pz = c[2]! + nz * lift;
  const at = (sx: number, sy: number, u: number, v: number) =>
    b.vertex(px + right[0]! * sx + up[0]! * sy, py + right[1]! * sx + up[1]! * sy, pz + right[2]! * sx + up[2]! * sy, nx, ny, nz, u, v);
  const a = at(-1, -1, u0, v1), bb = at(1, -1, u1, v1), cc = at(1, 1, u1, v0), d = at(-1, 1, u0, v0);
  b.quad(a, bb, cc, d);
}

/**
 * Digits round the +z face of a wheel: `n` labels at radius r, the k-th at angle start + dir·k·2π/n, each
 * upright as read from outside the wheel (the glyph's "up" points outward).
 */
export function faceDigits(labels: string[], r: number, z: number, size: number, start = Math.PI / 2, dir = -1): MeshData {
  const b = new Builder();
  const n = labels.length;
  labels.forEach((label, k) => {
    const a = start + (dir * k * TAU) / n;
    const ux = Math.cos(a), uy = Math.sin(a);
    const rx = uy, ry = -ux; // right = up rotated −90°
    const chars = [...label];
    chars.forEach((ch, j) => {
      const off = (j - (chars.length - 1) / 2) * size * 1.1;
      glyph(b, ch, [r * ux + rx * off, r * uy + ry * off, z], [rx * size * 0.55, ry * size * 0.55, 0], [ux * size * 0.55, uy * size * 0.55, 0]);
    });
  });
  return b.done();
}

/**
 * Digits round the rim of a drum whose axis is z: label k at angle start + dir·k·2π/n, at height z0.
 *  - 'axial' (default): each glyph reads across the drum, its top towards −z — a drum seen from its +z end
 *    and above, like the Pascaline's number drums under their windows;
 *  - 'tangent': each glyph runs round the circumference, its top along the direction of rotation;
 *  - 'upright': each glyph stands along the axis, its top towards +z.
 */
export function rimDigits(labels: string[], r: number, size: number, start = 0, dir = 1, mode: 'axial' | 'tangent' | 'upright' = 'axial', z0 = 0): MeshData {
  const b = new Builder();
  const n = labels.length;
  const s = size * 0.55;
  labels.forEach((label, k) => {
    const a = start + (dir * k * TAU) / n;
    const ox = Math.cos(a), oy = Math.sin(a);
    const tx = -oy, ty = ox; // tangent (counter-clockwise)
    const chars = [...label];
    chars.forEach((ch, j) => {
      const off = (j - (chars.length - 1) / 2) * size * 1.05;
      if (mode === 'axial') glyph(b, ch, [r * ox - tx * off, r * oy - ty * off, z0], [-tx * s, -ty * s, 0], [0, 0, -s]);
      else if (mode === 'upright') glyph(b, ch, [r * ox + tx * off, r * oy + ty * off, z0], [tx * s, ty * s, 0], [0, 0, s]);
      else glyph(b, ch, [r * ox, r * oy, z0 + off], [0, 0, -s], [tx * s, ty * s, 0]);
    });
  });
  return b.done();
}

/** A line of text on the z = 0 plane, centred on (x, y), reading along +x. */
export function textQuad(text: string, x: number, y: number, size: number): MeshData {
  const b = new Builder();
  const chars = [...text];
  chars.forEach((ch, j) => {
    const off = (j - (chars.length - 1) / 2) * size * 1.05;
    glyph(b, ch, [x + off, y, 0], [size * 0.55, 0, 0], [0, size * 0.55, 0]);
  });
  return b.done();
}

/** Merge several meshes into one (for parts that never move relative to each other). */
export function merge(...parts: (MeshData | [MeshData, number, number, number, number?, number?])[]): MeshData {
  const b = new Builder();
  for (const p of parts) {
    if (Array.isArray(p)) b.append(p[0], p[1], p[2], p[3], p[4] ?? 0, p[5] ?? 0);
    else b.append(p);
  }
  return b.done();
}
