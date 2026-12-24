// Secondary figure: 2D Rayleigh–Bénard convection. A coarse grid solves the Boussinesq
// equations (incompressible flow driven by buoyancy, vorticity-streamfunction form) with a
// stable semi-Lagrangian advection scheme. Heated from below, cooled from above; crank the
// temperature difference (a proxy for the Rayleigh number) past onset and cells appear.

import { defineSim, Loop, createStage } from '../lib/runtime/sim';
import { Panel, fmt } from '../lib/ui/controls';

const NX = 96;
const NY = 56;

// Temperature ramp, cold to hot, in the order a glowing body takes: near-black, deep red, orange, pale yellow.
const HEAT = new Uint8ClampedArray(256 * 3);
{
  const stops = [[20, 14, 40], [74, 20, 62], [150, 34, 48], [214, 84, 34], [246, 158, 62], [255, 236, 190]];
  for (let i = 0; i < 256; i++) {
    const f = (i / 255) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(f));
    for (let c = 0; c < 3; c++) HEAT[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * (f - k);
  }
}

function idx(x: number, y: number) { return y * NX + x; }

export default defineSim({
  mount({ host, onDestroy }) {
    const stage = createStage(host, { aspect: NX / NY, maxDpr: 2 });
    const ctx2 = stage.canvas.getContext('2d')!;

    // Fields: T (temperature 0..1), vorticity w, streamfunction psi, velocity u,v
    const T = new Float64Array(NX * NY);
    const Tn = new Float64Array(NX * NY);
    const w = new Float64Array(NX * NY);
    const wn = new Float64Array(NX * NY);
    const psi = new Float64Array(NX * NY);
    const u = new Float64Array(NX * NY);
    const v = new Float64Array(NX * NY);
    // Tracer motes: position, and the smoothed velocity that sets their streak.
    const NT = 420, TRAIL = 5;
    const tx = new Float32Array(NT), ty = new Float32Array(NT), tu = new Float32Array(NT), tv = new Float32Array(NT);
    const scatter = (k: number) => { tx[k] = 1 + Math.random() * (NX - 3); ty[k] = 1 + Math.random() * (NY - 3); tu[k] = tv[k] = 0; };
    for (let k = 0; k < NT; k++) scatter(k);
    const img = ctx2.createImageData(NX, NY);
    const off = document.createElement('canvas');
    off.width = NX; off.height = NY;
    const offCtx = off.getContext('2d')!;

    const s = { deltaT: 1.2, viscosity: 0.06 };

    function initFields() {
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        const frac = 1 - y / (NY - 1); // 1 at bottom (hot), 0 at top (cold)
        T[idx(x, y)] = frac + 0.01 * (Math.random() - 0.5);
        w[idx(x, y)] = 0; psi[idx(x, y)] = 0;
      }
    }
    initFields();

    // Jacobi relaxation for del^2 psi = -w with psi=0 on boundaries.
    function solvePoisson() {
      for (let it = 0; it < 24; it++) {
        for (let y = 1; y < NY - 1; y++) {
          for (let x = 1; x < NX - 1; x++) {
            const i = idx(x, y);
            psi[i] = 0.25 * (psi[idx(x - 1, y)] + psi[idx(x + 1, y)] + psi[idx(x, y - 1)] + psi[idx(x, y + 1)] + w[i]);
          }
        }
      }
    }

    function velocityFromPsi() {
      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = idx(x, y);
          u[i] = (psi[idx(x, y + 1)] - psi[idx(x, y - 1)]) * 0.5;
          v[i] = -(psi[idx(x + 1, y)] - psi[idx(x - 1, y)]) * 0.5;
        }
      }
    }

    function sampleBilinear(field: Float64Array, fx: number, fy: number) {
      fx = Math.min(Math.max(fx, 0), NX - 1.001);
      fy = Math.min(Math.max(fy, 0), NY - 1.001);
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const a = field[idx(x0, y0)], b = field[idx(x0 + 1, y0)];
      const c = field[idx(x0, y0 + 1)], d = field[idx(x0 + 1, y0 + 1)];
      return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
    }

    function step(h: number) {
      solvePoisson();
      velocityFromPsi();
      // Advect T and w semi-Lagrangian (unconditionally stable), then diffuse and force.
      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = idx(x, y);
          const bx = x - u[i] * h * 40, by = y - v[i] * h * 40;
          Tn[i] = sampleBilinear(T, bx, by);
          wn[i] = sampleBilinear(w, bx, by);
        }
      }
      const kappa = 0.02, nu = s.viscosity;
      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = idx(x, y);
          const lapT = T[idx(x - 1, y)] + T[idx(x + 1, y)] + T[idx(x, y - 1)] + T[idx(x, y + 1)] - 4 * T[i];
          const lapW = w[idx(x - 1, y)] + w[idx(x + 1, y)] + w[idx(x, y - 1)] + w[idx(x, y + 1)] - 4 * w[i];
          const dTdx = (T[idx(x + 1, y)] - T[idx(x - 1, y)]) * 0.5;
          Tn[i] += kappa * lapT;
          // buoyancy torque: hot fluid rises, generating vorticity from the horizontal T gradient
          wn[i] += nu * lapW + s.deltaT * 2.0 * dTdx * h * 60;
        }
      }
      for (let x = 0; x < NX; x++) {
        Tn[idx(x, 0)] = 1; Tn[idx(x, NY - 1)] = 0; // hot floor, cold ceiling
        wn[idx(x, 0)] = 0; wn[idx(x, NY - 1)] = 0;
      }
      for (let y = 0; y < NY; y++) {
        // side walls: no-slip-ish, insulating (zero-gradient temperature)
        Tn[idx(0, y)] = Tn[idx(1, y)]; Tn[idx(NX - 1, y)] = Tn[idx(NX - 2, y)];
        wn[idx(0, y)] = 0; wn[idx(NX - 1, y)] = 0;
      }
      T.set(Tn); w.set(wn);
      for (let k = 0; k < NT; k++) {
        const uu = sampleBilinear(u, tx[k], ty[k]), vv = sampleBilinear(v, tx[k], ty[k]);
        tu[k] += 0.25 * (uu - tu[k]); tv[k] += 0.25 * (vv - tv[k]); // smoothed, so that streaks bend rather than jump
        tx[k] += uu * h * 40; ty[k] += vv * h * 40;
        if (Math.random() < 0.004 || tx[k] < 1 || tx[k] > NX - 2 || ty[k] < 1 || ty[k] > NY - 2) scatter(k);
      }
    }

    function render() {
      const w2 = stage.canvas.width, h2 = stage.canvas.height;
      // Grid row y = 0 is the (hot) floor, so flip vertically: image row 0 is the top of the box.
      for (let i = 0; i < NX * NY; i++) {
        const gx = i % NX, gy = (i / NX) | 0;
        const t = Math.min(1, Math.max(0, T[idx(gx, NY - 1 - gy)]));
        const k = Math.round(t * 255) * 3;
        img.data[i * 4] = HEAT[k]; img.data[i * 4 + 1] = HEAT[k + 1]; img.data[i * 4 + 2] = HEAT[k + 2]; img.data[i * 4 + 3] = 255;
      }
      offCtx.putImageData(img, 0, 0);
      ctx2.imageSmoothingEnabled = true;
      ctx2.imageSmoothingQuality = 'high';
      ctx2.drawImage(off, 0, 0, w2, h2);
      // tracers: motes carried by the flow, drawn as short streaks along their last few positions
      ctx2.lineCap = 'round';
      ctx2.strokeStyle = '#fff'; ctx2.globalAlpha = 0.5; ctx2.lineWidth = Math.max(1, w2 / 900);
      const sx = w2 / NX, sy = h2 / NY;
      ctx2.beginPath();
      for (let k = 0; k < NT; k++) {
        const x = (tx[k] + 0.5) * sx, y = h2 - (ty[k] + 0.5) * sy;
        ctx2.moveTo(x, y);
        ctx2.lineTo(x - tu[k] * TRAIL * sx, y + tv[k] * TRAIL * sy);
      }
      ctx2.stroke(); ctx2.globalAlpha = 1;
    }

    let showRa = () => {};
    const loop = new Loop(step, () => { render(); showRa(); }, 1 / 60);
    const panel = new Panel(host);
    const rayleighish = () => s.deltaT / s.viscosity;
    const rRa = panel.readout('ΔT / ν  (Rayleigh proxy)');
    panel.slider('Temperature difference ΔT', { min: 0, max: 3, value: s.deltaT, step: 0.02 }, (v) => { s.deltaT = v; });
    panel.slider('Viscosity ν', { min: 0.02, max: 0.3, value: s.viscosity, step: 0.005 }, (v) => { s.viscosity = v; });
    panel.button('Randomise seed', () => initFields());
    panel.playPause(() => loop.paused, (p) => { loop.paused = p; });

    showRa = () => rRa.set(fmt(rayleighish(), 3) + (rayleighish() > 6 ? '  — convecting' : '  — stable, conducting'));
    stage.onResize(() => loop.invalidate());
    onDestroy(() => {});
    return { setVisible: (vv) => loop.setVisible(vv), destroy: () => loop.destroy() };
  },
});
