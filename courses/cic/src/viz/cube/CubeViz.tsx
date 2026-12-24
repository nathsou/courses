// Barendregt's λ-cube in 3D (Canvas 2D, painted from back to front), with DOM labels. The edges are rods, coloured by
// the product rule they add; the faces and edges whose vertices all accept the reader's term are tinted green.
//
// Axes:  x = polymorphism (□,*)   y = type operators (□,□)   z = dependency (*,□)

import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import { calculi, type CalculusId } from '@kernel/core/calculus.ts';
import { envFor, check } from '../../app/kernel.ts';
import { Playground } from '../Playground.tsx';

interface Vertex {
  id: CalculusId;
  label: string;
  pos: [number, number, number];
  blurb: string;
  example: string;
}

const V: Vertex[] = [
  { id: 'stlc', label: 'λ→', pos: [0, 0, 0], blurb: 'Simply typed λ-calculus: terms depending on terms only.', example: 'variable (A : *)\n#check λ (f : A → A) (x : A) => f (f x)' },
  { id: 'f', label: 'λ2', pos: [1, 0, 0], blurb: 'System F: adds terms depending on types — polymorphism.', example: '#check λ (A : *) (x : A) => x' },
  { id: 'womega', label: 'λω̲', pos: [0, 1, 0], blurb: 'Adds types depending on types — type operators, but no polymorphism.', example: '#check λ (A : *) => A → A' },
  { id: 'fomega', label: 'λω', pos: [1, 1, 0], blurb: 'System Fω: polymorphism and type operators.', example: 'def And\' (A B : *) : * := Π (X : *), (A → B → X) → X\n#check λ (A B : *) (p : And\' A B) => p A (λ (a : A) (b : B) => a)' },
  { id: 'lp', label: 'λP', pos: [0, 0, 1], blurb: 'LF: adds types depending on terms — dependent types.', example: 'variable (N : *) (P : N → *)\n#check λ (n : N) (h : P n) => h' },
  { id: 'lp2', label: 'λP2', pos: [1, 0, 1], blurb: 'Dependent types and polymorphism: second-order predicate logic.', example: 'variable (N : *)\n#check λ (P : N → *) (n : N) (h : P n) => h' },
  { id: 'lpw', label: 'λPω̲', pos: [0, 1, 1], blurb: 'Dependent types and type operators, without polymorphism.', example: 'variable (N : *)\n#check λ (P : N → *) (n : N) => P n → P n' },
  { id: 'coc', label: 'λC', pos: [1, 1, 1], blurb: 'The Calculus of Constructions: all four dependencies.', example: '#check λ (A : *) (P : A → *) (a : A) (h : Π (Q : A → *), Q a) => h P' },
];

const EDGES: [number, number][] = [];
for (let i = 0; i < 8; i++)
  for (let j = i + 1; j < 8; j++) {
    const d = V[i].pos.map((x, k) => Math.abs(x - V[j].pos[k])).reduce((a, b) => a + b, 0);
    if (d === 1) EDGES.push([i, j]);
  }

type Vec3 = [number, number, number];

function project(p: Vec3, yaw: number, pitch: number, W: number, H: number): { x: number; y: number; z: number; s: number } {
  // centre the cube
  let [x, y, z] = [p[0] - 0.5, -(p[1] - 0.5), p[2] - 0.5];
  // yaw around y
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  // pitch around x
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  const dist = 3.2;
  const f = Math.min(W, H) * 1.3;
  const s = f / (dist + z);
  return { x: W / 2 + x * s, y: H / 2 + y * s, z, s };
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${c.map((x) => Math.round(x * 255)).join(',')},${a})`;

/** The six faces, each as its corners in order. */
const FACES: number[][] = [0, 1, 2].flatMap((axis) =>
  [0, 1].map((side) => {
    const [a, b] = [0, 1, 2].filter((k) => k !== axis);
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => V.findIndex((w) => w.pos[axis] === side && w.pos[a] === u && w.pos[b] === v));
  }),
);

function rgb(name: string): RGB {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const c = document.createElement('canvas').getContext('2d')!;
  c.fillStyle = v || '#888';
  const s = c.fillStyle as string;
  if (s.startsWith('#')) {
    const n = parseInt(s.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const m = /\(([^)]+)\)/.exec(s);
  const [r, g, b] = (m ? m[1] : '128,128,128').split(',').map((x) => parseFloat(x) / 255);
  return [r, g, b];
}

export function CubeViz(props: { initial?: string }) {
  let canvas!: HTMLCanvasElement;
  let wrap!: HTMLDivElement;
  const labels: HTMLDivElement[] = [];
  const [sel, setSel] = createSignal<number>(Math.max(0, V.findIndex((v) => v.id === props.initial)));
  const [probe, setProbe] = createSignal('λ (A : *) (x : A) => x');
  let yaw = -0.6;
  let pitch = 0.42;
  let drag: { x: number; y: number; yaw: number; pitch: number } | undefined;
  let lastInteraction = 0;
  let raf = 0;
  let visible = false;
  let palette: Record<'ink' | 'ok' | 'accent' | 'card' | 'x' | 'y' | 'z', RGB> | undefined;

  const accepted = createMemo(() => {
    const src = probe().trim();
    if (!src) return V.map(() => false);
    return V.map((v) => {
      try {
        const r = check(`#check ${src}`, envFor(v.id));
        return !r.messages.some((m) => m.severity === 'error');
      } catch {
        return false;
      }
    });
  });

  /** One frame. While the cube turns by itself or is dragged, it asks for the next one. */
  const draw = () => {
    raf = 0;
    const W = wrap.clientWidth;
    const H = wrap.clientHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx || !W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const idle = !drag && performance.now() - lastInteraction > 4000;
    if (idle && turning) yaw += 0.003;
    palette ??= { ink: rgb('--ink-3'), ok: rgb('--ok'), accent: rgb('--accent'), card: rgb('--card'), x: rgb('--c-type'), y: rgb('--c-sort'), z: rgb('--c-prop') };
    const pal = palette;
    const P = V.map((v) => project(v.pos, yaw, pitch, W, H));
    const sel0 = sel();
    const acceptedV = accepted();
    /** 0 far … 1 near. */
    const near = (z: number) => Math.max(0, Math.min(1, 0.5 - z / 1.8));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // The shadow on a floor below the cube.
    const S = V.filter((v) => v.pos[1] === 0).map((v) => project([v.pos[0] * 1.06 - 0.03, -0.24, v.pos[2] * 1.06 - 0.03], yaw, pitch, W, H));
    if (pitch > 0.03) {
      ctx.save();
      ctx.filter = 'blur(9px)';
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.beginPath();
      for (const k of [0, 1, 3, 2]) ctx.lineTo(S[k].x, S[k].y);
      ctx.fill();
      ctx.restore();
    }

    const jobs: { z: number; paint: () => void }[] = [];
    for (const f of FACES) {
      const all = f.every((k) => acceptedV[k]);
      const c = all ? pal.ok : pal.ink;
      jobs.push({
        z: f.reduce((a, k) => a + P[k].z, 0) / 4 + 0.02,
        paint: () => {
          ctx.fillStyle = css(c, all ? 0.16 : 0.035);
          ctx.beginPath();
          for (const k of f) ctx.lineTo(P[k].x, P[k].y);
          ctx.fill();
        },
      });
    }
    for (const [i, j] of EDGES) {
      const axis = V[i].pos.findIndex((x, t) => x !== V[j].pos[t]);
      const base = [pal.x, pal.y, pal.z][axis];
      jobs.push({
        z: (P[i].z + P[j].z) / 2,
        paint: () => {
          const a = P[i];
          const b = P[j];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const nx = -(b.y - a.y) / len;
          const ny = (b.x - a.x) / len;
          const wa = a.s * 0.0125;
          const wb = b.s * 0.0125;
          // Far ends fade into the page; across the rod, light from above.
          const at = (t: number) => mix(pal.card, base, 0.45 + 0.55 * near(a.z + (b.z - a.z) * t));
          const quad = (o0: number, o1: number, k: number, white: number) => {
            const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            const tint = (c: RGB): RGB => mix(mix([0, 0, 0], c, k), [1, 1, 1], white);
            g.addColorStop(0, css(tint(at(0))));
            g.addColorStop(1, css(tint(at(1))));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(a.x + nx * wa * o0, a.y + ny * wa * o0);
            ctx.lineTo(b.x + nx * wb * o0, b.y + ny * wb * o0);
            ctx.lineTo(b.x + nx * wb * o1, b.y + ny * wb * o1);
            ctx.lineTo(a.x + nx * wa * o1, a.y + ny * wa * o1);
            ctx.fill();
          };
          if (acceptedV[i] && acceptedV[j]) {
            ctx.strokeStyle = css(pal.ok, 0.3);
            ctx.lineWidth = wa * 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
          const up = ny < 0 ? 1 : -1; // the side of the rod that faces up
          quad(-1, 1, 0.78, 0);
          quad(-0.45 * up, up, 1, 0);
          quad(0.25 * up, 0.7 * up, 1, 0.42);
        },
      });
    }
    P.forEach((p, i) =>
      jobs.push({
        z: p.z - 0.02,
        paint: () => {
          const c = mix(pal.card, i === sel0 ? pal.accent : acceptedV[i] ? pal.ok : pal.ink, 0.5 + 0.5 * near(p.z));
          const r = p.s * 0.034;
          const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.45, r * 0.1, p.x, p.y, r);
          g.addColorStop(0, css(mix(c, [1, 1, 1], 0.6)));
          g.addColorStop(0.45, css(c));
          g.addColorStop(1, css(mix([0, 0, 0], c, 0.68)));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        },
      }),
    );
    jobs.sort((a, b) => b.z - a.z);
    for (const q of jobs) q.paint();

    // Labels stand just outside their vertices, on the side away from the centre.
    const c = project([0.5, 0.5, 0.5], yaw, pitch, W, H);
    P.forEach((p, i) => {
      const el = labels[i];
      if (!el) return;
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      const out = Math.min(1, d / 40) * (24 + 10 * near(p.z));
      const x = p.x + ((p.x - c.x) / (d || 1)) * out * 1.25;
      const y = p.y + ((p.y - c.y) / (d || 1)) * out;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${0.75 + 0.35 * near(p.z)})`;
      el.style.zIndex = String(Math.round(100 - p.z * 50));
      el.classList.toggle('on', i === sel0);
      el.classList.toggle('ok', acceptedV[i]);
    });
    if (visible && (turning || drag)) raf = requestAnimationFrame(draw);
  };
  const wake = () => {
    if (visible && !raf) raf = requestAnimationFrame(draw);
  };
  let turning = true;

  onMount(() => {
    turning = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      wake();
    });
    io.observe(wrap);
    const ro = new ResizeObserver(wake);
    ro.observe(wrap);
    const theme = new MutationObserver(() => {
      palette = undefined;
      wake();
    });
    theme.observe(document.documentElement, { attributes: true });
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    const onScheme = () => {
      palette = undefined;
      wake();
    };
    scheme.addEventListener('change', onScheme);
    onCleanup(() => {
      io.disconnect();
      ro.disconnect();
      theme.disconnect();
      scheme.removeEventListener('change', onScheme);
    });
  });
  createEffect(() => {
    sel();
    accepted();
    wake();
  });
  onCleanup(() => cancelAnimationFrame(raf));

  const v = () => V[sel()];
  const rules = () => (calculi[v().id].cube?.rules ?? []).map(([a, b]) => `(${a ? '□' : '*'}, ${b ? '□' : '*'})`);

  return (
    <div class="widget wide cube">
      <div class="widget-head">
        <span class="widget-title">The λ-cube</span>
        <span class="legend" style={{ 'margin-left': '0.6rem' }}>
          <span style={{ color: 'var(--c-type)' }}>→ polymorphism (□,*)</span>
          <span style={{ color: 'var(--c-sort)' }}>↑ type operators (□,□)</span>
          <span style={{ color: 'var(--c-prop)' }}>↗ dependent types (*,□)</span>
        </span>
      </div>
      <div class="cube-grid">
        <div
          class="cube-stage"
          ref={wrap}
          onPointerDown={(e) => {
            drag = { x: e.clientX, y: e.clientY, yaw, pitch };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag) return;
            yaw = drag.yaw + (e.clientX - drag.x) * 0.008;
            pitch = Math.max(-1.2, Math.min(1.2, drag.pitch + (e.clientY - drag.y) * 0.008));
            lastInteraction = performance.now();
            wake();
          }}
          onPointerUp={() => {
            drag = undefined;
            lastInteraction = performance.now();
          }}
        >
          <canvas ref={canvas} />
          <For each={V}>
            {(vx, i) => (
              <div class="cube-label" ref={(el) => (labels[i()] = el)} onPointerDown={(e) => e.stopPropagation()} onClick={() => setSel(i())}>
                {vx.label}
              </div>
            )}
          </For>
        </div>
        <div class="cube-side sans">
          <div class="cube-name">
            {v().label} <span class="muted">· {calculi[v().id].name}</span>
          </div>
          <p>{v().blurb}</p>
          <div class="label">product rules R</div>
          <div class="cube-rules">
            <For each={rules()}>{(r) => <code>{r}</code>}</For>
          </div>
          <div class="label" style={{ 'margin-top': '0.9rem' }}>
            where does this term live?
          </div>
          <input class="input" style={{ width: '100%' }} value={probe()} onInput={(e) => setProbe(e.currentTarget.value)} spellcheck={false} />
          <div class="cube-accept">
            <For each={V}>
              {(vx, i) => (
                <span class={`badge ${accepted()[i()] ? 'ok' : ''}`} title={accepted()[i()] ? 'typechecks here' : 'rejected here'}>
                  {vx.label}
                </span>
              )}
            </For>
          </div>
          <div class="muted" style={{ 'font-size': '0.75rem', 'margin-top': '0.4rem' }}>
            Green vertices accept the term. Drag the cube to rotate it; click a vertex to select that calculus.
          </div>
        </div>
      </div>
      <Show when={v()} keyed>
        {(vx) => <Playground code={vx.example} calculus={vx.id} title={`Try ${vx.label}`} class="cube-pg" />}
      </Show>
    </div>
  );
}
