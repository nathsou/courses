import type { C } from '$lib/complex/complex';

/** A view of the plane: centre (x, y) and half-width w (world units from the centre to the left edge). */
export interface View {
  x: number;
  y: number;
  w: number;
}

/** Coordinate transforms between the complex plane and a figure's CSS pixels. */
export interface Plane {
  width: number;
  height: number;
  view: View;
  /** World units per CSS pixel. */
  unit: number;
  toPx(z: C): [number, number];
  toZ(x: number, y: number): C;
}

export function makePlane(view: View, width: number, height: number): Plane {
  const unit = width > 0 ? (2 * view.w) / width : 1;
  return {
    width,
    height,
    view,
    unit,
    toPx: (z) => [width / 2 + (z.re - view.x) / unit, height / 2 - (z.im - view.y) / unit],
    toZ: (x, y) => ({ re: view.x + (x - width / 2) * unit, im: view.y - (y - height / 2) * unit }),
  };
}

/** An SVG path through the points (in world coordinates). */
export function pathOf(plane: Plane, pts: C[], closed = false): string {
  let d = '';
  let pen = false;
  for (const p of pts) {
    if (!Number.isFinite(p.re) || !Number.isFinite(p.im) || Math.abs(p.re) > 1e6 || Math.abs(p.im) > 1e6) {
      pen = false;
      continue;
    }
    const [x, y] = plane.toPx(p);
    d += `${pen ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    pen = true;
  }
  return closed && d ? d + 'Z' : d;
}
