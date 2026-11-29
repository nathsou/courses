<!--
  A draggable point in a portrait's SVG overlay. Drag it, or focus it and use the arrow keys
  (Shift for bigger steps). `kind` sets the marker: a filled dot (zero), a ring (pole) or a plain handle.
-->
<script lang="ts">
  import { fmt, type C } from '$lib/complex/complex';
  import type { Plane } from './plane';

  let {
    plane,
    z = $bindable(),
    kind = 'handle',
    label = 'point',
    text,
    color,
    snap = 0,
    r = 7,
    onchange,
    clamp,
  }: {
    plane: Plane;
    z: C;
    kind?: 'zero' | 'pole' | 'handle' | 'small';
    label?: string;
    text?: string;
    color?: string;
    /** Snap to multiples of this (0 = off). */
    snap?: number;
    r?: number;
    onchange?: (z: C) => void;
    clamp?: (z: C) => C;
  } = $props();

  const pos = $derived(plane.toPx(z));
  let dragging = $state(false);
  let offset: [number, number] = [0, 0];

  function set(next: C) {
    let v = next;
    if (snap) v = { re: Math.round(v.re / snap) * snap, im: Math.round(v.im / snap) * snap };
    if (clamp) v = clamp(v);
    z = v;
    onchange?.(v);
  }
  function svgPoint(e: PointerEvent): [number, number] {
    const svg = (e.currentTarget as SVGElement).ownerSVGElement!;
    const rect = svg.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }
  function down(e: PointerEvent) {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const [x, y] = svgPoint(e);
    offset = [pos[0] - x, pos[1] - y];
    dragging = true;
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    const [x, y] = svgPoint(e);
    set(plane.toZ(x + offset[0], y + offset[1]));
  }
  function up() {
    dragging = false;
  }
  function key(e: KeyboardEvent) {
    const step = (e.shiftKey ? 20 : 4) * plane.unit;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    set({ re: z.re + m[0], im: z.im + m[1] });
  }
</script>

<g
  class="handle"
  data-kind={kind}
  class:dragging
  data-handle
  transform="translate({pos[0]},{pos[1]})"
  role="slider"
  tabindex="0"
  aria-label="{label} at {fmt(z, 2)}"
  aria-valuetext={fmt(z, 2)}
  aria-valuenow={0}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onkeydown={key}
  style:--c={color}
>
  <circle class="hit" r={Math.max(r + 9, 16)} />
  {#if kind === 'pole'}
    <circle class="ring" r={r} />
  {:else if kind === 'small'}
    <circle class="dot" r={r - 2.5} />
  {:else}
    <circle class="dot" r={r} />
  {/if}
  {#if text}<text x={r + 5} y={-r - 2}>{text}</text>{/if}
</g>

<style>
  .handle {
    cursor: grab;
    outline: none;
  }
  .handle.dragging {
    cursor: grabbing;
  }
  .hit {
    fill: transparent;
  }
  .dot {
    fill: var(--c, #16181d);
    stroke: #fff;
    stroke-width: 2;
  }
  .handle[data-kind='handle'] .dot {
    fill: var(--c, #fff);
    stroke: #16181d;
    stroke-width: 2;
  }
  .ring {
    fill: none;
    stroke: #fff;
    stroke-width: 3;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .handle:focus-visible .dot,
  .handle:focus-visible .ring {
    stroke: var(--focus);
    stroke-width: 3.5;
  }
  text {
    font: 600 12px var(--font-mono);
    fill: #16181d;
    paint-order: stroke;
    stroke: rgb(255 255 255 / 0.85);
    stroke-width: 3px;
    pointer-events: none;
  }
</style>
