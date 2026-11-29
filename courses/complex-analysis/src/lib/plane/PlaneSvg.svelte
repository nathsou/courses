<!--
  A plain coordinate plane in SVG (grid, axes, tick labels), for geometric figures without a phase portrait.
  The `children` snippet receives the plane's coordinate transform.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { makePlane, type Plane, type View } from './plane';

  let {
    view = { x: 0, y: 0, w: 2 },
    aspect = 1.4,
    grid = true,
    label = 'Coordinate plane',
    unitCircle = false,
    real = false,
    children,
    onpoint,
  }: {
    view?: View;
    aspect?: number;
    grid?: boolean;
    label?: string;
    unitCircle?: boolean;
    /** Label the vertical axis with real numbers (for graphs of real functions). */
    real?: boolean;
    children?: Snippet<[Plane]>;
    onpoint?: (z: { re: number; im: number }) => void;
  } = $props();

  let box: HTMLDivElement;
  let width = $state(0);
  const height = $derived(Math.round(width / aspect));
  const plane = $derived(makePlane(view, width, height));
  onMount(() => {
    const ro = new ResizeObserver(() => (width = box.clientWidth));
    ro.observe(box);
    return () => ro.disconnect();
  });
  const step = $derived.by(() => {
    const raw = (2 * view.w) / 8;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? p * 10;
  });
  const xs = $derived(Array.from({ length: 41 }, (_, k) => (Math.floor((view.x - view.w) / step) + k) * step).filter((x) => x <= view.x + view.w));
  const yh = $derived(view.w / aspect);
  const ys = $derived(Array.from({ length: 41 }, (_, k) => (Math.floor((view.y - yh) / step) + k) * step).filter((y) => y <= view.y + yh));
  const fmt = (x: number) => (Math.abs(x) < 1e-9 ? '0' : Number(x.toPrecision(6)).toString().replace('-', '−'));
  function click(e: MouseEvent) {
    if (!onpoint || (e.target as Element).closest('[data-handle]')) return;
    const r = box.getBoundingClientRect();
    onpoint(plane.toZ(e.clientX - r.left, e.clientY - r.top));
  }
</script>

<div class="plane-svg" bind:this={box} style:aspect-ratio={aspect}>
  <svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-label={label} onclick={click}>
    {#if width}
      {#if grid}
        <g class="grid">
          {#each xs as x (x)}{@const [px] = plane.toPx({ re: x, im: 0 })}<line x1={px} x2={px} y1="0" y2={height} />{/each}
          {#each ys as y (y)}{@const [, py] = plane.toPx({ re: 0, im: y })}<line y1={py} y2={py} x1="0" x2={width} />{/each}
        </g>
      {/if}
      {@const [ox, oy] = plane.toPx({ re: 0, im: 0 })}
      <g class="axes">
        <line x1="0" x2={width} y1={oy} y2={oy} />
        <line y1="0" y2={height} x1={ox} x2={ox} />
        {#each xs as x (x)}
          {@const [px] = plane.toPx({ re: x, im: 0 })}
          {#if Math.abs(x) > 1e-9 && px > 12 && px < width - 12}<text x={px} y={Math.min(Math.max(oy + 14, 12), height - 3)} text-anchor="middle">{fmt(x)}</text>{/if}
        {/each}
        {#each ys as y (y)}
          {@const [, py] = plane.toPx({ re: 0, im: y })}
          {#if Math.abs(y) > 1e-9 && py > 10 && py < height - 10}<text x={Math.min(Math.max(ox + 5, 3), width - 36)} y={py + 4}>{real ? fmt(y) : Math.abs(y - 1) < 1e-9 ? 'i' : Math.abs(y + 1) < 1e-9 ? '−i' : `${fmt(y)}i`}</text>{/if}
        {/each}
      </g>
      {#if unitCircle}
        <circle class="unit" cx={ox} cy={oy} r={1 / plane.unit} />
      {/if}
      {@render children?.(plane)}
    {/if}
  </svg>
</div>

<style>
  .plane-svg {
    width: 100%;
    position: relative;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius-sm);
    overflow: hidden;
    touch-action: pan-y pinch-zoom;
    user-select: none;
    -webkit-user-select: none;
  }
  svg {
    display: block;
    overflow: hidden;
  }
  .grid line {
    stroke: var(--grid);
    stroke-width: 1;
  }
  .axes line {
    stroke: var(--axis);
    stroke-width: 1;
  }
  .axes text {
    font: 500 10px var(--font-mono);
    fill: var(--mute);
  }
  .unit {
    fill: none;
    stroke: var(--axis);
    stroke-dasharray: 3 3;
  }
  .plane-svg :global(.handle .dot) {
    stroke: var(--surface);
  }
  .plane-svg :global(.handle[data-kind='handle'] .dot) {
    fill: var(--surface);
    stroke: var(--fg);
  }
  .plane-svg :global(.handle text) {
    fill: var(--fg);
    stroke: var(--surface);
  }
  .plane-svg :global(.handle .dot) {
    fill: var(--c, var(--fg));
  }
</style>
