<!--
  The contour lab: a closed (or open) path over the phase portrait of f, and what integration sees of it.
  Panels (choose with `show`):
    integral  — ∮ f(z) dz, computed numerically, also in units of 2πi
    arrows    — the Riemann sum Σ f(z_k) Δz_k drawn as arrows head to tail (N pieces)
    image     — the image curve f(γ) in the w-plane and its winding number round 0 (the argument principle)
    residues  — the given poles inside the path, their residues and the 2πi Σ Res tally
  Path kinds: circle (drag centre and rim), loop (drag control points), semicircle (radius slider), rect,
  segment (an open path between two points). With `draw`, the reader can sketch a path freehand.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { pathOf, type Plane } from '$lib/plane/plane';
  import { fn } from '$lib/cx/js';
  import { add, abs, arg, c, div, fmt, mul, scale, sub, type C } from '$lib/complex/complex';

  type PathSpec =
    | { kind: 'circle'; c: [number, number]; r: number }
    | { kind: 'loop'; points: [number, number][] }
    | { kind: 'semicircle'; R: number; Rmax?: number }
    | { kind: 'rect'; x0: number; x1: number; y0: number; y1: number; ymax?: number }
    | { kind: 'segment'; a: [number, number]; b: [number, number] };

  let {
    expr,
    variable = 'z',
    title = 'Contour lab',
    subtitle,
    caption,
    view: view0 = [0, 0, 2] as [number, number, number],
    path: path0 = { kind: 'circle', c: [0, 0], r: 1 } as PathSpec,
    show = ['integral'] as string[],
    poles = [] as [number, number][],
    zeros = [] as [number, number][],
    draw = false,
    compress = false,
    examples = [] as string[],
    editable = false,
    n: n0 = 12,
    aspect = 1.3,
  }: {
    expr: string;
    variable?: string;
    title?: string;
    subtitle?: string;
    caption?: string;
    view?: [number, number, number];
    path?: PathSpec;
    show?: string[];
    poles?: [number, number][];
    zeros?: [number, number][];
    draw?: boolean;
    /** Shrink large values in the image panel (keeps directions, so winding is unchanged). */
    compress?: boolean;
    examples?: string[];
    editable?: boolean;
    n?: number;
    aspect?: number;
  } = $props();

  let fexpr = $state(expr);
  let text = $state(expr);
  let view = $state({ x: view0[0], y: view0[1], w: view0[2] });

  // ── Path state ──
  const initState = () => ({
    centre: path0.kind === 'circle' ? c(...path0.c) : c(0),
    rim: path0.kind === 'circle' ? c(path0.c[0] + path0.r, path0.c[1]) : c(1),
    points: path0.kind === 'loop' ? path0.points.map(([x, y]) => c(x, y)) : [],
    R: path0.kind === 'semicircle' ? path0.R : 1,
    y1: path0.kind === 'rect' ? path0.y1 : 1,
    a: path0.kind === 'segment' ? c(...path0.a) : c(-1),
    b: path0.kind === 'segment' ? c(...path0.b) : c(1),
  });
  const s0 = initState();
  let centre = $state(s0.centre);
  let rim = $state(s0.rim);
  let points = $state(s0.points);
  let R = $state(s0.R);
  let y1 = $state(s0.y1);
  let a = $state(s0.a);
  let b = $state(s0.b);
  let drawn: C[] | null = $state(null);
  let drawing = $state(false);
  let N = $state(n0);
  let trace = $state(0);
  let playing = $state(false);

  const closed = $derived(path0.kind !== 'segment' || drawn !== null);

  /** Dense samples of the path, plus where the "arc" part starts (semicircle). */
  const samples = $derived.by((): C[] => {
    const M = 4000;
    if (drawn) return drawn.length > 2 ? [...drawn, drawn[0]!] : [];
    switch (path0.kind) {
      case 'circle': {
        const r = abs(sub(rim, centre));
        return Array.from({ length: M + 1 }, (_, k) => add(centre, c(r * Math.cos((2 * Math.PI * k) / M), r * Math.sin((2 * Math.PI * k) / M))));
      }
      case 'loop':
        return catmull(points, M);
      case 'semicircle': {
        const seg = Array.from({ length: M / 2 + 1 }, (_, k) => c(-R + (2 * R * k) / (M / 2)));
        const arc = Array.from({ length: M / 2 }, (_, k) => c(R * Math.cos((Math.PI * (k + 1)) / (M / 2)), R * Math.sin((Math.PI * (k + 1)) / (M / 2))));
        return [...seg, ...arc];
      }
      case 'rect': {
        const { x0, x1, y0 } = path0;
        const side = (p: C, q: C, m: number) => Array.from({ length: m }, (_, k) => add(p, scale(sub(q, p), k / m)));
        const m = M / 4;
        return [...side(c(x0, y0), c(x1, y0), m), ...side(c(x1, y0), c(x1, y1), m * 2), ...side(c(x1, y1), c(x0, y1), m), ...side(c(x0, y1), c(x0, y0), m * 2), c(x0, y0)];
      }
      case 'segment':
        return Array.from({ length: M + 1 }, (_, k) => add(a, scale(sub(b, a), k / M)));
    }
  });

  function catmull(ps: C[], M: number): C[] {
    const n = ps.length;
    if (n < 3) return [];
    const out: C[] = [];
    const per = Math.ceil(M / n);
    for (let i = 0; i < n; i++) {
      const p0 = ps[(i - 1 + n) % n]!;
      const p1 = ps[i]!;
      const p2 = ps[(i + 1) % n]!;
      const p3 = ps[(i + 2) % n]!;
      for (let k = 0; k < per; k++) {
        const t = k / per;
        const t2 = t * t;
        const t3 = t2 * t;
        const w0 = -0.5 * t3 + t2 - 0.5 * t;
        const w1 = 1.5 * t3 - 2.5 * t2 + 1;
        const w2 = -1.5 * t3 + 2 * t2 + 0.5 * t;
        const w3 = 0.5 * t3 - 0.5 * t2;
        out.push(c(w0 * p0.re + w1 * p1.re + w2 * p2.re + w3 * p3.re, w0 * p0.im + w1 * p1.im + w2 * p2.im + w3 * p3.im));
      }
    }
    out.push(out[0]!);
    return out;
  }

  const f = $derived.by(() => {
    try {
      const g = fn(fexpr, { variables: [variable] });
      return (z: C) => g(z);
    } catch {
      return null;
    }
  });

  /** ∫ f dz along samples (midpoint rule), split at index `split` for the semicircle breakdown. */
  function integrate(pts: C[], g: (z: C) => C, from = 0, to = pts.length - 1): C {
    let s = c(0);
    for (let k = from; k < to; k++) {
      const p = pts[k]!;
      const q = pts[k + 1]!;
      s = add(s, mul(g(scale(add(p, q), 0.5)), sub(q, p)));
    }
    return s;
  }
  const integral = $derived(f && samples.length > 1 ? integrate(samples, f) : null);
  const split = $derived(path0.kind === 'semicircle' && !drawn ? 2000 : -1);
  const parts = $derived(f && split > 0 ? { seg: integrate(samples, f, 0, split), arc: integrate(samples, f, split, samples.length - 1) } : null);

  /** Winding number of the closed polyline pts around q. */
  function windingAround(pts: C[], q: C): number {
    let t = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      let d = arg(sub(pts[k + 1]!, q)) - arg(sub(pts[k]!, q));
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      t += d;
    }
    return Math.round(t / (2 * Math.PI));
  }

  const image = $derived(f && show.includes('image') ? samples.map((z) => f(z)) : []);
  const imageWinding = $derived.by(() => {
    if (!image.length || !closed) return null;
    let t = 0;
    for (let k = 0; k + 1 < image.length; k++) {
      const p = image[k]!;
      const q = image[k + 1]!;
      if (!Number.isFinite(p.re + p.im + q.re + q.im)) return null;
      let d = arg(q) - arg(p);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      t += d;
    }
    return Math.round(t / (2 * Math.PI));
  });
  const shown = $derived(compress ? image.map((w) => (abs(w) > 0 ? scale(w, Math.pow(abs(w), -0.75)) : w)) : image);

  // Residues of the listed poles (numerically, by a small circle) and their winding numbers.
  const ledger = $derived.by(() => {
    if (!f || !show.includes('residues')) return [];
    return poles.map(([x, y]) => {
      const p = c(x, y);
      const r = 1e-3;
      const M = 256;
      const circle = Array.from({ length: M + 1 }, (_, k) => add(p, c(r * Math.cos((2 * Math.PI * k) / M), r * Math.sin((2 * Math.PI * k) / M))));
      const res = div(integrate(circle, f), c(0, 2 * Math.PI));
      return { p, res, w: closed && samples.length ? windingAround(samples, p) : 0 };
    });
  });
  const tally = $derived(ledger.reduce((s, e) => add(s, scale(e.res, e.w)), c(0)));
  const zerosInside = $derived(closed && samples.length ? zeros.reduce((s, [x, y]) => s + windingAround(samples, c(x, y)), 0) : 0);
  const polesInside = $derived(closed && samples.length ? poles.reduce((s, [x, y]) => s + windingAround(samples, c(x, y)), 0) : 0);

  // Riemann-sum arrows with N pieces.
  const arrows = $derived.by(() => {
    if (!f || !show.includes('arrows') || samples.length < 2) return [];
    const M = samples.length - 1;
    const pts = Array.from({ length: N + 1 }, (_, k) => samples[Math.round((k * M) / N)]!);
    let acc = c(0);
    const out: { from: C; to: C; at: C }[] = [];
    for (let k = 0; k < N; k++) {
      const term = mul(f(pts[k]!), sub(pts[k + 1]!, pts[k]!));
      out.push({ from: acc, to: add(acc, term), at: pts[k]! });
      acc = add(acc, term);
    }
    return out;
  });

  // Auto-fit view for the right-hand panel.
  function fit(pts: C[]): { x: number; y: number; w: number } {
    const ok = pts.filter((p) => Number.isFinite(p.re) && Number.isFinite(p.im) && abs(p) < 1e6);
    if (!ok.length) return { x: 0, y: 0, w: 1 };
    let [xa, xb, ya, yb] = [0, 0, 0, 0];
    for (const p of ok) {
      xa = Math.min(xa, p.re);
      xb = Math.max(xb, p.re);
      ya = Math.min(ya, p.im);
      yb = Math.max(yb, p.im);
    }
    const w = Math.max((xb - xa) / 2, ((yb - ya) / 2) * 1.0, 1e-6) * 1.2;
    return { x: (xa + xb) / 2, y: (ya + yb) / 2, w };
  }
  const arrowView = $derived(fit(arrows.flatMap((a) => [a.from, a.to]).concat(integral ? [integral] : [])));
  const imageView = $derived(fit(shown.concat([c(0)])));

  // Keep a growing semicircle in view.
  $effect(() => {
    if (path0.kind !== 'semicircle' || drawn) return;
    const need = R * 1.15;
    if (need > view.w || (view.w > view0[2] && need < view.w * 0.8)) view = { x: 0, y: R * 0.4, w: Math.max(view0[2], need) };
  });

  // Tracing dot.
  const traceIdx = $derived(Math.min(samples.length - 1, Math.round(trace * (samples.length - 1))));
  $effect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      trace = (trace + Math.max(0, now - last) / 6000) % 1;
      last = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  });

  // Freehand drawing.
  let current: C[] = [];
  function drawDown(e: PointerEvent, plane: Plane) {
    if (!drawing) return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const r = (e.currentTarget as SVGElement).ownerSVGElement!.getBoundingClientRect();
    current = [plane.toZ(e.clientX - r.left, e.clientY - r.top)];
    drawn = [...current];
  }
  function drawMove(e: PointerEvent, plane: Plane) {
    if (!drawing || !current.length) return;
    const r = (e.currentTarget as SVGElement).ownerSVGElement!.getBoundingClientRect();
    const z = plane.toZ(e.clientX - r.left, e.clientY - r.top);
    if (abs(sub(z, current[current.length - 1]!)) > plane.unit * 2) {
      // Fill in densely so the integral is accurate.
      const last = current[current.length - 1]!;
      const k = Math.ceil(abs(sub(z, last)) / (plane.unit * 2));
      for (let j = 1; j <= k; j++) current.push(add(last, scale(sub(z, last), j / k)));
      drawn = [...current];
    }
  }
  function drawUp() {
    if (!drawing) return;
    current = [];
    drawing = false;
  }

  function reset() {
    const s = initState();
    centre = s.centre;
    rim = s.rim;
    points = s.points;
    R = s.R;
    y1 = s.y1;
    a = s.a;
    b = s.b;
    drawn = null;
    drawing = false;
    N = n0;
    trace = 0;
    playing = false;
    fexpr = expr;
    text = expr;
    view = { x: view0[0], y: view0[1], w: view0[2] };
  }

  const twoPiI = (v: C) => div(v, c(0, 2 * Math.PI));
  const num = (x: number) => (Math.abs(x) < 5e-7 ? '0' : Number(x.toPrecision(4)).toString().replace('-', '−'));
  const cfmt = (v: C) => {
    const tol = 2e-5 * Math.max(1, abs(v));
    const re = Math.abs(v.re) < tol ? 0 : v.re;
    const im = Math.abs(v.im) < tol ? 0 : v.im;
    if (!im) return num(re);
    if (!re) return `${num(im)}i`;
    return `${num(re)} ${im < 0 ? '−' : '+'} ${num(Math.abs(im))}i`;
  };
  const panels = $derived(show.filter((s) => s === 'arrows' || s === 'image'));
</script>

<Widget {title} {subtitle} {caption} onreset={reset}>
  {#snippet controls()}
    {#if editable}
      <form class="ctl" onsubmit={(e) => { e.preventDefault(); fexpr = text; }}>
        <label>f({variable}) = <input bind:value={text} oninput={() => (fexpr = text)} spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Function" /></label>
      </form>
    {/if}
    {#if examples.length}
      <span class="examples">
        {#each examples as ex (ex)}<button type="button" class:on={ex === fexpr} onclick={() => { fexpr = ex; text = ex; }}>{ex}</button>{/each}
      </span>
    {/if}
    {#if draw}
      <button type="button" class="pill" class:on={drawing} onclick={() => (drawing = !drawing)}>{drawing ? 'Drawing: sketch a loop' : 'Draw a path'}</button>
      {#if drawn}<button type="button" class="pill" onclick={() => (drawn = null)}>Back to the {path0.kind}</button>{/if}
    {/if}
    {#if path0.kind === 'semicircle' && !drawn}
      <label class="rng">R <input type="range" min="0.5" max={path0.Rmax ?? 10} step="0.05" bind:value={R} /> <span class="num">{R.toFixed(2)}</span></label>
    {/if}
    {#if path0.kind === 'rect' && !drawn}
      <label class="rng">Height T <input type="range" min={path0.y0 + 1} max={path0.ymax ?? 60} step="0.1" bind:value={y1} /> <span class="num">{y1.toFixed(1)}</span></label>
    {/if}
    {#if show.includes('arrows')}
      <label class="rng">Pieces N <input type="range" min="2" max="64" step="1" bind:value={N} /> <span class="num">{N}</span></label>
    {/if}
    {#if show.includes('image')}
      <label class="rng">Trace <input type="range" min="0" max="1" step="0.001" bind:value={trace} /></label>
      <button type="button" class="pill" onclick={() => (playing = !playing)}>{playing ? 'Pause' : 'Play'}</button>
    {/if}
  {/snippet}

  <div class="panes" class:two={panels.length > 0}>
    <div class="pane">
      <PhasePortrait expr={fexpr} {variable} bind:view {aspect} mode="phase" label="Phase portrait of {fexpr} with the path">
        {#snippet overlay(plane)}
          {#if drawing}
            <rect class="catch" x="0" y="0" width={plane.width} height={plane.height} role="presentation" onpointerdown={(e) => drawDown(e, plane)} onpointermove={(e) => drawMove(e, plane)} onpointerup={drawUp} />
          {/if}
          {#if samples.length > 1}
            <path class="path halo" d={pathOf(plane, samples)} />
            <path class="path" d={pathOf(plane, samples)} />
            {@const k = Math.floor(samples.length * 0.3)}
            {@const p = samples[k]}
            {@const q = samples[Math.min(samples.length - 1, k + 8)]}
            {#if p && q}
              {@const [px, py] = plane.toPx(p)}
              {@const [qx, qy] = plane.toPx(q)}
              {@const ang = (Math.atan2(qy - py, qx - px) * 180) / Math.PI}
              <path class="arrowhead" d="M-6,-5 L4,0 L-6,5 Z" transform="translate({px},{py}) rotate({ang})" />
            {/if}
          {/if}
          {#each arrows as ar, i (i)}
            {@const [x, y] = plane.toPx(ar.at)}
            <circle class="node" cx={x} cy={y} r="2.5" />
          {/each}
          {#if show.includes('image') && samples[traceIdx]}
            {@const [tx, ty] = plane.toPx(samples[traceIdx]!)}
            <circle class="tracer" cx={tx} cy={ty} r="6" />
          {/if}
          {#each poles as [x, y], i (i)}
            {@const [px, py] = plane.toPx(c(x, y))}
            <circle class="pole" cx={px} cy={py} r="6" />
          {/each}
          {#if !drawn && !drawing}
            {#if path0.kind === 'circle'}
              <Handle {plane} bind:z={centre} label="centre" kind="small" onchange={(v) => (rim = add(v, sub(rim, centre)))} />
              <Handle {plane} bind:z={rim} label="radius" kind="handle" />
            {:else if path0.kind === 'loop'}
              {#each points as _, i (i)}<Handle {plane} bind:z={points[i]!} label="control point {i + 1}" kind="handle" r={6} />{/each}
            {:else if path0.kind === 'segment'}
              <Handle {plane} bind:z={a} label="start" kind="handle" text="a" />
              <Handle {plane} bind:z={b} label="end" kind="handle" text="b" />
            {/if}
          {/if}
        {/snippet}
      </PhasePortrait>
    </div>
    {#if panels.includes('arrows')}
      <div class="pane">
        <p class="pane-title ui">The sum Σ f(z<sub>k</sub>) Δz<sub>k</sub>, term by term</p>
        <PlaneSvg view={arrowView} aspect={1} label="The terms of the Riemann sum drawn head to tail">
          {#snippet children(plane)}
            {#each arrows as ar, i (i)}
              {@const [x0, y0] = plane.toPx(ar.from)}
              {@const [x1, y1p] = plane.toPx(ar.to)}
              <line class="term" x1={x0} y1={y0} x2={x1} y2={y1p} />
              <circle class="tip" cx={x1} cy={y1p} r="2" />
            {/each}
            {#if integral}
              {@const [ix, iy] = plane.toPx(integral)}
              <circle class="target" cx={ix} cy={iy} r="6" />
            {/if}
          {/snippet}
        </PlaneSvg>
      </div>
    {/if}
    {#if panels.includes('image')}
      <div class="pane">
        <p class="pane-title ui">The image curve f(γ){compress ? ' (sizes compressed)' : ''}</p>
        <PlaneSvg view={imageView} aspect={1} label="The image of the path under f">
          {#snippet children(plane)}
            <path class="img" d={pathOf(plane, shown)} />
            {@const [ox, oy] = plane.toPx(c(0))}
            <circle class="origin" cx={ox} cy={oy} r="5" />
            {#if shown[traceIdx]}
              {@const [tx, ty] = plane.toPx(shown[traceIdx]!)}
              <line class="ray" x1={ox} y1={oy} x2={tx} y2={ty} />
              <circle class="tracer" cx={tx} cy={ty} r="6" />
            {/if}
          {/snippet}
        </PlaneSvg>
      </div>
    {/if}
  </div>

  <div class="results ui" aria-live="polite">
    {#if show.includes('integral') && integral}
      <p><span class="k">{closed ? '∮' : '∫'} f(z) dz</span> ≈ <strong>{cfmt(integral)}</strong>{#if closed && abs(integral) > 1e-6}&nbsp; = <strong>{cfmt(twoPiI(integral))}</strong> × 2πi{/if}</p>
    {/if}
    {#if parts}
      <p><span class="k">along [−R, R]</span> {cfmt(parts.seg)} &nbsp;·&nbsp; <span class="k">along the arc</span> {cfmt(parts.arc)}</p>
    {/if}
    {#if show.includes('arrows') && arrows.length}
      {@const last = arrows[arrows.length - 1]!.to}
      <p><span class="k">Sum with N = {N}</span> {cfmt(last)}</p>
    {/if}
    {#if show.includes('image') && imageWinding !== null}
      <p><span class="k">f(γ) winds round 0</span> <strong>{imageWinding}</strong> {Math.abs(imageWinding) === 1 ? 'time' : 'times'}{#if zeros.length || poles.length}&nbsp;· zeros inside: {zerosInside}{#if poles.length}, poles inside: {polesInside}{/if}{/if}</p>
    {/if}
    {#if show.includes('residues') && ledger.length}
      <table>
        <thead><tr><th>pole</th><th>residue</th><th>winding</th></tr></thead>
        <tbody>
          {#each ledger as e, i (i)}<tr class:out={e.w === 0}><td>{cfmt(e.p)}</td><td>{cfmt(e.res)}</td><td>{e.w}</td></tr>{/each}
        </tbody>
      </table>
      <p><span class="k">2πi × Σ winding × residue</span> <strong>{cfmt(scale(mul(c(0, 2 * Math.PI), tally), 1))}</strong></p>
    {/if}
  </div>
</Widget>

<style>
  .panes {
    display: grid;
    gap: 0.75rem;
  }
  .panes.two {
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    align-items: end;
  }
  @media (max-width: 640px) {
    .panes.two {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .pane-title {
    margin: 0 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .catch {
    fill: transparent;
    cursor: crosshair;
    touch-action: none;
  }
  .path {
    fill: none;
    stroke: #fff;
    stroke-width: 2.2;
  }
  .path.halo {
    stroke: rgb(0 0 0 / 0.55);
    stroke-width: 4.5;
  }
  .arrowhead {
    fill: #fff;
    stroke: rgb(0 0 0 / 0.6);
  }
  .node {
    fill: #16181d;
    stroke: #fff;
  }
  .tracer {
    fill: var(--accent);
    stroke: #fff;
    stroke-width: 2;
  }
  .pole {
    fill: none;
    stroke: #fff;
    stroke-width: 2.5;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .term {
    stroke: var(--series-1);
    stroke-width: 1.6;
  }
  .tip {
    fill: var(--series-1);
  }
  .target {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 2;
  }
  .img {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.6;
  }
  .origin {
    fill: var(--fg);
  }
  .ray {
    stroke: var(--mute);
    stroke-dasharray: 3 3;
  }
  .results {
    margin-top: 0.6rem;
    font-size: 0.86rem;
    color: var(--ink-2);
  }
  .results p {
    margin: 0.15rem 0 !important;
  }
  .results .k {
    color: var(--mute);
    margin-right: 0.3rem;
  }
  .results strong {
    font-family: var(--font-mono);
    color: var(--ink);
    font-weight: 600;
  }
  table {
    border-collapse: collapse;
    margin: 0.4rem 0;
    font-family: var(--font-mono);
    font-size: 0.8rem;
  }
  th,
  td {
    padding: 0.15rem 0.8rem 0.15rem 0;
    text-align: left;
    border-bottom: 1px solid var(--rule);
  }
  th {
    font-family: var(--font-ui);
    font-weight: 500;
    color: var(--mute);
  }
  tr.out {
    color: var(--mute);
  }
  .rng {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--ink-2);
  }
  .num {
    font-family: var(--font-mono);
    font-size: 0.8rem;
    min-width: 2.5rem;
  }
  .pill,
  .examples button {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    padding: 0.15rem 0.6rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
  .examples button {
    font-family: var(--font-mono);
  }
  .pill.on,
  .examples button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
  .examples {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .ctl {
    margin: 0;
  }
  .ctl label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: var(--font-mono);
    font-size: 0.85rem;
  }
  .ctl input {
    font-family: var(--font-mono);
    font-size: 0.9rem;
    width: min(14rem, 50vw);
    padding: 0.3rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    background: var(--surface);
    color: var(--ink);
  }
</style>
