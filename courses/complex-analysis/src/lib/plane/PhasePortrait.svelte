<!--
  The course's core figure: a phase portrait of a `cx` expression, drawn by the shared WebGL renderer,
  with an SVG overlay (a snippet that receives the plane's coordinate transform) for handles and curves.
  Readers can zoom with the buttons, with ctrl/⌘ + wheel or a pinch, and pan by dragging when `pan` is on.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { parse, CxError, type Node } from '$lib/cx/parse';
  import { compileJs } from '$lib/cx/js';
  import { fmt, type C } from '$lib/complex/complex';
  import { colour } from '$lib/state/colour.svelte';
  import { renderer, type Mode } from './renderer';
  import { makePlane, type Plane, type View } from './plane';
  import ColourKey from './ColourKey.svelte';

  let {
    expr,
    variable = 'z',
    params = {},
    view = $bindable({ x: 0, y: 0, w: 2 }),
    mode = 'enhanced',
    gridStep = 0.25,
    aspect = 1.4,
    pan = false,
    zoom = true,
    readout = true,
    axes = true,
    label = 'Phase portrait',
    overlay,
    onerror,
    onpoint,
    class: klass = '',
  }: {
    expr: string;
    variable?: string;
    params?: Record<string, C>;
    view?: View;
    mode?: Mode;
    gridStep?: number;
    /** Width / height. */
    aspect?: number;
    pan?: boolean;
    zoom?: boolean;
    readout?: boolean;
    axes?: boolean;
    label?: string;
    overlay?: Snippet<[Plane]>;
    onerror?: (msg: string | null) => void;
    /** Called with the point under a click/tap when the background is clicked. */
    onpoint?: (z: C) => void;
    class?: string;
  } = $props();

  let box: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let width = $state(0);
  let height = $state(0);
  let visible = $state(false);
  let hover = $state<C | null>(null);
  let error = $state<string | null>(null);
  const home = { ...view };

  const paramNames = $derived(Object.keys(params));
  const compiled = $derived.by((): { node: Node; js: ReturnType<typeof compileJs> } | null => {
    try {
      const node = parse(expr, { variables: [variable], params: paramNames });
      return { node, js: compileJs(node) };
    } catch (e) {
      return null;
    }
  });
  // Report parse errors (and keep the last good tree drawn).
  let lastGood: { node: Node; js: ReturnType<typeof compileJs> } | null = null;
  $effect(() => {
    let msg: string | null = null;
    try {
      parse(expr, { variables: [variable], params: paramNames });
    } catch (e) {
      msg = e instanceof CxError || e instanceof Error ? e.message : String(e);
    }
    error = msg;
    onerror?.(msg);
  });
  const active = $derived(compiled ?? lastGood);
  $effect(() => {
    if (compiled) lastGood = compiled;
  });

  const plane = $derived(makePlane(view, width, height));

  let frame = 0;
  function schedule() {
    if (frame || !visible) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  }
  function draw() {
    if (!active || !canvas || width === 0) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(width * dpr);
    const H = Math.round(height * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    renderer().draw(canvas, {
      node: active.node,
      variable,
      params,
      cx: view.x,
      cy: view.y,
      scale: (2 * view.w) / W,
      width: W,
      height: H,
      mode,
      scheme: colour.scheme,
      gridStep,
    });
  }
  $effect(() => {
    // Dependencies: everything that changes the picture.
    void [active, view.x, view.y, view.w, width, height, mode, gridStep, colour.scheme, visible, JSON.stringify(params)];
    schedule();
  });

  onMount(() => {
    colour.load();
    const ro = new ResizeObserver(() => {
      width = box.clientWidth;
      height = Math.round(box.clientWidth / aspect);
    });
    ro.observe(box);
    const io = new IntersectionObserver((es) => (visible = es.some((e) => e.isIntersecting)), { rootMargin: '200px' });
    io.observe(box);
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  // ── Interaction ──
  const pointers = new Map<number, { x: number; y: number }>();
  let dragStart: { x: number; y: number; view: View; moved: boolean } | null = null;
  let pinchStart: { d: number; view: View } | null = null;
  function local(e: PointerEvent | WheelEvent): [number, number] {
    const r = box.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function zoomAt(factor: number, px = width / 2, py = height / 2) {
    const z = plane.toZ(px, py);
    const w = Math.min(1e4, Math.max(1e-5, view.w * factor));
    const k = w / view.w;
    view = { x: z.re - (z.re - view.x) * k, y: z.im - (z.im - view.y) * k, w };
  }
  function down(e: PointerEvent) {
    if ((e.target as Element).closest('[data-handle], button')) return;
    const [x, y] = local(e);
    pointers.set(e.pointerId, { x, y });
    if (pointers.size === 2 && zoom) {
      const [a, b] = [...pointers.values()];
      pinchStart = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), view: { ...view } };
      dragStart = null;
    } else dragStart = { x, y, view: { ...view }, moved: false };
    if (pan || pointers.size === 2) (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    const [x, y] = local(e);
    hover = plane.toZ(x, y);
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x, y });
    if (pinchStart && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      view = { ...pinchStart.view, w: Math.max(1e-5, (pinchStart.view.w * pinchStart.d) / Math.max(d, 1)) };
      return;
    }
    if (dragStart) {
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      if (Math.hypot(dx, dy) > 4) dragStart.moved = true;
      if (pan && dragStart.moved) {
        const u = (2 * dragStart.view.w) / width;
        view = { x: dragStart.view.x - dx * u, y: dragStart.view.y + dy * u, w: dragStart.view.w };
      }
    }
  }
  function up(e: PointerEvent) {
    if (dragStart && !dragStart.moved && onpoint) {
      const [x, y] = local(e);
      onpoint(plane.toZ(x, y));
    }
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (!pointers.size) dragStart = null;
  }
  function wheel(e: WheelEvent) {
    if (!zoom || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const [x, y] = local(e);
    zoomAt(Math.exp(e.deltaY * 0.002), x, y);
  }
  function key(e: KeyboardEvent) {
    if (e.target !== box) return;
    const step = view.w * 0.1;
    if (e.key === '+' || e.key === '=') zoomAt(0.8);
    else if (e.key === '-') zoomAt(1.25);
    else if (pan && e.key === 'ArrowLeft') view = { ...view, x: view.x - step };
    else if (pan && e.key === 'ArrowRight') view = { ...view, x: view.x + step };
    else if (pan && e.key === 'ArrowUp') view = { ...view, y: view.y + step };
    else if (pan && e.key === 'ArrowDown') view = { ...view, y: view.y - step };
    else if (e.key === '0') view = { ...home };
    else return;
    e.preventDefault();
  }

  const value = $derived(hover && active ? active.js({ ...params, [variable]: hover }) : null);
  const ticks = $derived.by(() => {
    // Axis ticks at a "nice" spacing.
    const raw = (2 * view.w) / 6;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? p * 10;
    return step;
  });
  const tickFmt = (x: number) => (Math.abs(x) < 1e-9 ? '0' : Number(x.toPrecision(6)).toString().replace('-', '−'));
</script>

<div
  class="portrait {klass}"
  class:pan
  bind:this={box}
  style:aspect-ratio={aspect}
  tabindex="0"
  role="img"
  aria-label={label}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onpointerleave={() => (hover = null)}
  onwheel={wheel}
  onkeydown={key}
>
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  <svg class="overlay" width={width} height={height} viewBox="0 0 {width} {height}" aria-hidden={overlay ? undefined : 'true'}>
    {#if axes && width}
      {@const [ox, oy] = plane.toPx({ re: 0, im: 0 })}
      <g class="axes">
        {#if oy >= 0 && oy <= height}<line x1="0" x2={width} y1={oy} y2={oy} />{/if}
        {#if ox >= 0 && ox <= width}<line y1="0" y2={height} x1={ox} x2={ox} />{/if}
        {#each Array.from({ length: 13 }, (_, k) => (Math.round(view.x / ticks) + k - 6) * ticks) as tx (tx)}
          {@const [px] = plane.toPx({ re: tx, im: 0 })}
          {#if Math.abs(tx) > 1e-12 && px > 14 && px < width - 14}
            <line class="tick" x1={px} x2={px} y1={Math.min(Math.max(oy, 0), height) - 3} y2={Math.min(Math.max(oy, 0), height) + 3} />
            <text x={px} y={Math.min(Math.max(oy + 14, 14), height - 4)} text-anchor="middle">{tickFmt(tx)}</text>
          {/if}
        {/each}
        {#each Array.from({ length: 13 }, (_, k) => (Math.round(view.y / ticks) + k - 6) * ticks) as ty (ty)}
          {@const [, py] = plane.toPx({ re: 0, im: ty })}
          {#if Math.abs(ty) > 1e-12 && py > 12 && py < height - 12}
            <line class="tick" y1={py} y2={py} x1={Math.min(Math.max(ox, 0), width) - 3} x2={Math.min(Math.max(ox, 0), width) + 3} />
            <text x={Math.min(Math.max(ox + 6, 4), width - 40)} y={py + 4}>{Math.abs(ty - 1) < 1e-12 ? 'i' : Math.abs(ty + 1) < 1e-12 ? '−i' : `${tickFmt(ty)}i`}</text>
          {/if}
        {/each}
      </g>
    {/if}
    {#if overlay && width}{@render overlay(plane)}{/if}
  </svg>
  {#if zoom}
    <div class="zoom ui">
      <button type="button" aria-label="Zoom in" onclick={() => zoomAt(0.7)}>+</button>
      <button type="button" aria-label="Zoom out" onclick={() => zoomAt(1 / 0.7)}>−</button>
      <button type="button" aria-label="Reset view" onclick={() => (view = { ...home })}>⟲</button>
    </div>
  {/if}
  <ColourKey />
  {#if readout && hover}
    <div class="readout ui" aria-hidden="true">
      <span>{variable} = {fmt(hover, 2)}</span>
      {#if value}<span>f = {fmt(value, 2)}</span>{/if}
    </div>
  {/if}
  {#if error}<div class="error ui" role="status">{error}</div>{/if}
</div>

<style>
  .portrait {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: var(--radius-sm);
    background: var(--pn);
    touch-action: pan-y pinch-zoom;
    user-select: none;
    -webkit-user-select: none;
    outline-offset: 2px;
  }
  .portrait.pan {
    touch-action: none;
    cursor: grab;
  }
  .portrait.pan:active {
    cursor: grabbing;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .overlay {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  .axes line {
    stroke: rgb(0 0 0 / 0.35);
    stroke-width: 1;
  }
  .axes text {
    font: 500 10px var(--font-mono);
    fill: rgb(0 0 0 / 0.7);
    paint-order: stroke;
    stroke: rgb(255 255 255 / 0.55);
    stroke-width: 2.5px;
  }
  .zoom {
    position: absolute;
    right: 0.5rem;
    top: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .zoom button {
    width: 1.7rem;
    height: 1.7rem;
    border: 0;
    border-radius: 4px;
    background: rgb(255 255 255 / 0.82);
    color: #16181d;
    font-size: 0.95rem;
    line-height: 1;
    cursor: pointer;
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
  }
  .zoom button:hover {
    background: #fff;
  }
  .readout {
    position: absolute;
    left: 0.5rem;
    bottom: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    background: rgb(255 255 255 / 0.85);
    color: #16181d;
    font-family: var(--font-mono);
    font-size: 0.72rem;
    pointer-events: none;
  }
  .error {
    position: absolute;
    left: 0.5rem;
    top: 0.5rem;
    max-width: calc(100% - 3.5rem);
    padding: 0.3rem 0.6rem;
    border-radius: 4px;
    background: var(--bad);
    color: #fff;
    font-size: 0.8rem;
  }
</style>
