// The contract between chapter pages and simulation modules.
//
// A sim module lives in src/sims/<name>.ts and default-exports `defineSim(...)`.
// The island loader (scripts/islands.ts) lazily imports it when the figure scrolls near the
// viewport, calls `mount`, and toggles `setVisible` as it enters/leaves the screen so
// offscreen sims cost nothing.

import { onThemeChange } from '../ui/theme';

export interface SimContext {
  /** The figure's host element. Sims own everything inside it. */
  host: HTMLElement;
  /** String params passed from MDX: <Sim name="x" params={{ mode: 'rk4' }} /> */
  params: Record<string, string>;
  /** Register cleanup to run on destroy (listeners, GPU buffers…). */
  onDestroy(fn: () => void): void;
}

export interface SimInstance {
  /** Called when the figure enters/leaves the viewport (and on tab visibility change). */
  setVisible?(visible: boolean): void;
  destroy?(): void;
}

export interface SimDefinition {
  /** Whether this sim needs WebGPU (loader shows a fallback message if unavailable). */
  gpu?: boolean;
  mount(ctx: SimContext): SimInstance | Promise<SimInstance>;
}

export const defineSim = (def: SimDefinition) => def;

// Every loop on screen. A paused loop goes to sleep once nothing has touched its figure for a moment, so a
// paused or finished sim costs nothing; any input inside a figure, a resize or a theme change wakes it.
const onScreen = new Set<Loop>();
export const wakeAll = () => onScreen.forEach((l) => l.wake());
if (typeof document !== 'undefined') {
  const touched = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('[data-sim]')) wakeAll();
  };
  for (const type of ['pointermove', 'pointerdown', 'pointerup', 'pointerout', 'wheel', 'click', 'input', 'change', 'keydown'])
    document.addEventListener(type, touched, { passive: true, capture: true });
  onThemeChange(wakeAll);
}
/** Frames a paused loop still draws after the last input, so readouts and eased motion can settle. */
const LINGER = 45;

/**
 * Fixed-timestep simulation loop decoupled from rendering.
 * `step(dt)` runs at a fixed rate × timeScale; `render(alpha)` runs once per animation frame.
 * Automatically stops when not visible, and sleeps while paused and untouched.
 */
export class Loop {
  timeScale = 1;
  /** Upper limit on frames per second. GPU sims that step once per frame set 60, so that they run at the same speed (and half the cost) on a 120 Hz screen. */
  maxFps = Infinity;
  /** Max physics steps per frame, to avoid the spiral of death. */
  maxSteps = 240;
  simTime = 0;
  /**
   * Opt-in, for loops without a `step` (static figures): render only when needed, i.e. on
   * `invalidate()` and when the figure becomes visible, instead of on every animation frame.
   * Leave it false for render-only loops that animate using `frameDt`.
   */
  onDemand = false;
  private fontWait = false;
  private acc = 0;
  private last = 0;
  private raf = 0;
  private visible = false;
  private idle = 0;
  private asleep = false;
  private _paused = false;

  constructor(
    private step: ((dt: number) => void) | null,
    private render: (alpha: number, frameDt: number) => void,
    public dt = 1 / 120,
  ) {}

  get paused() { return this._paused; }
  set paused(p: boolean) {
    this._paused = p;
    this.wake();
  }

  setVisible(v: boolean) {
    if (v === this.visible) return;
    this.visible = v;
    if (v) {
      onScreen.add(this);
      this.asleep = false;
      this.idle = 0;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    } else {
      onScreen.delete(this);
      cancelAnimationFrame(this.raf);
    }
  }

  /** Something may have changed: keep drawing for a moment even if paused. */
  wake() {
    this.idle = 0;
    if (!this.asleep || !this.visible) return;
    this.asleep = false;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  /** Request one render even while paused (e.g. after a parameter change). */
  invalidate() {
    this.idle = 0;
    if (!this.visible) return;
    if (this.asleep) return this.wake();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    if (now - this.last < 1000 / this.maxFps - 2 && now >= this.last) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const frameDt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    if (this.step && !this.paused) {
      this.acc += frameDt * this.timeScale;
      let n = 0;
      while (this.acc >= this.dt && n < this.maxSteps) {
        this.step(this.dt);
        this.simTime += this.dt;
        this.acc -= this.dt;
        n++;
      }
      if (n === this.maxSteps) this.acc = 0;
    }
    this.render(this.step ? this.acc / this.dt : 1, this.paused ? 0 : frameDt);
    if (this.onDemand && !this.step) {
      // Text drawn before the web fonts arrive would otherwise keep the fallback font.
      if (!this.fontWait && document.fonts?.status === 'loading') {
        this.fontWait = true;
        document.fonts.ready.then(() => this.invalidate());
      }
      return;
    }
    if (!this.visible) return;
    if (this._paused && ++this.idle > LINGER) this.asleep = true;
    else this.raf = requestAnimationFrame(this.tick);
  };

  destroy() {
    this.setVisible(false);
  }
}

export interface Stage {
  /** Wrapper that holds the canvas and overlays. */
  el: HTMLDivElement;
  canvas: HTMLCanvasElement;
  /** Absolutely-positioned overlay for HTML labels (pointer-events: none). */
  overlay: HTMLDivElement;
  /** CSS pixel size. */
  width: number;
  height: number;
  dpr: number;
  onResize(fn: (w: number, h: number, dpr: number) => void): void;
}

/**
 * Create a responsive canvas inside `host`. Height follows `aspect` (w/h) unless `height` (CSS px) is given.
 * The canvas backing store tracks devicePixelRatio (capped by `maxDpr`).
 */
export function createStage(
  host: HTMLElement,
  opts: { aspect?: number; height?: number; maxDpr?: number; before?: Element | null } = {},
): Stage {
  const el = document.createElement('div');
  el.className = 'sim-stage';
  const canvas = document.createElement('canvas');
  const overlay = document.createElement('div');
  overlay.className = 'sim-overlay';
  el.append(canvas, overlay);
  host.insertBefore(el, opts.before ?? null);
  if (opts.height) el.style.height = `${opts.height}px`;
  else el.style.aspectRatio = String(opts.aspect ?? 16 / 9);

  const listeners: ((w: number, h: number, dpr: number) => void)[] = [];
  const stage: Stage = {
    el, canvas, overlay, width: 1, height: 1, dpr: 1,
    onResize(fn) { listeners.push(fn); fn(stage.width, stage.height, stage.dpr); },
  };
  const apply = () => {
    const r = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr ?? 2);
    stage.width = Math.max(1, r.width);
    stage.height = Math.max(1, r.height);
    stage.dpr = dpr;
    canvas.width = Math.round(stage.width * dpr);
    canvas.height = Math.round(stage.height * dpr);
    for (const l of listeners) l(stage.width, stage.height, dpr);
    wakeAll(); // resizing clears a canvas, even one whose loop is asleep
  };
  apply();
  new ResizeObserver(apply).observe(el);
  return stage;
}

export { onThemeChange };
