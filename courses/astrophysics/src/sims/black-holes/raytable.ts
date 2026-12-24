// All the light rays a camera at distance rc from a Schwarzschild hole can receive, in one small table.
//
// Every ray lies in a plane through the centre, and within that plane its shape depends on a single number:
// the angle ψ between the line of sight and the direction to the hole. So instead of integrating a geodesic
// per pixel we integrate one per ψ (a thousand or so, on the CPU, whenever rc changes) and store
//     u(ψ, φ) = 1/r along the ray, φ = angle swept around the hole since the camera, and
//     φ_end(ψ), where the ray reaches infinity (u = 0) or the horizon (u = 1).
// The shader then finds disk crossings and escape directions by looking them up.
// Units: r_s = 1.

export const COLS = 512; // per side of the shadow's edge
export const ROWS = 256; // samples along each ray, equally spaced in φ/φ_end
const B_CRIT = Math.sqrt(27) / 2;

export interface RayTable {
  /** 2·COLS columns × (ROWS + 1) rows; the last row holds φ_end. Columns 0…COLS−1 fall in, the rest escape. */
  data: Float32Array<ArrayBuffer>;
  /** Angular radius of the shadow for this camera. */
  psiC: number;
}

/** Angular radius of the shadow seen by a static observer at rc > 1.5 r_s. */
export const shadowAngle = (rc: number) => {
  const s = Math.asin(Math.min(1, (B_CRIT / rc) * Math.sqrt(1 - 1 / rc)));
  return rc >= 1.5 ? s : Math.PI - s;
};

/** ψ for a column. Columns crowd towards the shadow's edge, where φ_end grows like −ln|ψ − ψ_c|. */
export function columnAngle(c: number, psiC: number): number {
  if (c < COLS) {
    const s = c / (COLS - 1);
    return Math.max(1e-7, psiC * (1 - Math.max((1 - s) ** 3, 1e-9)));
  }
  const s = (c - COLS) / (COLS - 1);
  return Math.min(Math.PI - 1e-7, psiC + (Math.PI - psiC) * Math.max(s ** 3, 1e-9));
}

const MAX = 4000;
const phi = new Float64Array(MAX), uu = new Float64Array(MAX), du = new Float64Array(MAX);

/**
 * Integrate the ray leaving radius rc at angle ψ from the hole's direction, with RK4 on the photon's path in its
 * plane: x″ = −(3/2) h² x/r⁵, which is the Binet equation u″ + u = (3/2)u² in Cartesian form.
 * Fills phi, uu, du (u and du/dφ against φ) and returns the number of samples.
 */
function trace(rc: number, psi: number, step: number): number {
  const alpha = Math.sqrt(1 - 1 / rc);
  // Local direction → coordinate direction: the radial part shrinks by √(1 − 1/r).
  let vx = -Math.cos(psi) * alpha, vy = Math.sin(psi);
  const l = Math.hypot(vx, vy);
  vx /= l; vy /= l;
  let x = rc, y = 0, a = 0;
  const h = rc * vy, k = 1.5 * h * h;
  phi[0] = 0; uu[0] = 1 / rc; du[0] = -vx / h;
  let n = 1;
  while (n < MAX - 1) {
    const r = Math.hypot(x, y);
    if (r > 300 && x * vx + y * vy > 0) {
      // From here on the path is straight: it leaves in the direction of its velocity.
      phi[n] = a + Math.atan2(x * vy - y * vx, x * vx + y * vy);
      uu[n] = 0; du[n] = -Math.hypot(vx, vy) / h;
      return n + 1;
    }
    const dt = step * r, hd = dt / 2;
    const f = (X: number, Y: number) => { const q = X * X + Y * Y; return -k / (q * q * Math.sqrt(q)); };
    const f1 = f(x, y), ax1 = f1 * x, ay1 = f1 * y;
    const x2 = x + hd * vx, y2 = y + hd * vy, f2 = f(x2, y2), ax2 = f2 * x2, ay2 = f2 * y2;
    const x3 = x2 + hd * hd * ax1, y3 = y2 + hd * hd * ay1, f3 = f(x3, y3), ax3 = f3 * x3, ay3 = f3 * y3;
    const x4 = x + dt * vx + dt * hd * ax2, y4 = y + dt * vy + dt * hd * ay2, f4 = f(x4, y4);
    const nx = x + dt * vx + ((dt * dt) / 6) * (ax1 + ax2 + ax3), ny = y + dt * vy + ((dt * dt) / 6) * (ay1 + ay2 + ay3);
    vx += (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + f4 * x4);
    vy += (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + f4 * y4);
    a += Math.atan2(x * ny - y * nx, x * nx + y * ny);
    x = nx; y = ny;
    const rn = Math.hypot(x, y);
    phi[n] = a; uu[n] = 1 / rn; du[n] = -(x * vx + y * vy) / (rn * h);
    n++;
    if (rn < 1) return n;
  }
  return n;
}

/** Cubic Hermite interpolation of u(φ) inside sample interval i. */
function hermite(i: number, p: number): number {
  const w = phi[i + 1] - phi[i] || 1e-30, t = (p - phi[i]) / w, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * uu[i] + (t3 - 2 * t2 + t) * w * du[i] + (3 * t2 - 2 * t3) * uu[i + 1] + (t3 - t2) * w * du[i + 1];
}

export function rayTable(rc: number, out = new Float32Array(2 * COLS * (ROWS + 1)), step = 0.08): RayTable {
  const psiC = shadowAngle(rc), W = 2 * COLS;
  for (let c = 0; c < W; c++) {
    const n = trace(rc, columnAngle(c, psiC), step);
    let end = phi[n - 1];
    if (c < COLS && uu[n - 1] > 1) {
      // End exactly at the horizon.
      let lo = phi[n - 2], hi = end;
      for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (hermite(n - 2, m) < 1) lo = m; else hi = m; }
      end = hi;
    }
    out[ROWS * W + c] = end;
    for (let j = 0, i = 0; j < ROWS; j++) {
      const p = (end * j) / (ROWS - 1);
      while (i < n - 2 && phi[i + 1] < p) i++;
      out[j * W + c] = hermite(i, p);
    }
  }
  return { data: out, psiC };
}
