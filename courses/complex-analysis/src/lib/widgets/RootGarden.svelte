<!--
  The root garden: a phase portrait of a rational function given by its zeros and poles, which the reader
  drags. Optionally a circle that counts how many times the colours wind around it.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { c, type C } from '$lib/complex/complex';
  import { fn } from '$lib/cx/js';
  import { winding } from '$lib/cx/check';
  import type { Mode } from '$lib/plane/renderer';

  type Pt = [number, number, number?];
  let {
    title = 'The root garden',
    subtitle = 'Drag the zeros. Click the picture to add a zero; double-click a zero to remove it.',
    zeros: zeros0 = [[-0.8, 0.3], [0.6, -0.5]] as Pt[],
    poles: poles0 = [] as Pt[],
    circle: circle0 = 0,
    editable = true,
    allowPoles = true,
    hideHandles = false,
    w = 2,
    caption,
    mode: mode0 = 'enhanced' as Mode,
  }: {
    title?: string;
    subtitle?: string;
    zeros?: Pt[];
    poles?: Pt[];
    /** Radius of a counting circle (0 = none). */
    circle?: number;
    editable?: boolean;
    allowPoles?: boolean;
    /** Hide the markers (for "what is the degree?" puzzles). */
    hideHandles?: boolean;
    w?: number;
    caption?: string;
    mode?: Mode;
  } = $props();

  interface P {
    z: C;
    m: number;
  }
  const init = () => ({
    zeros: zeros0.map(([re, im, m]) => ({ z: c(re, im), m: m ?? 1 })),
    poles: poles0.map(([re, im, m]) => ({ z: c(re, im), m: m ?? 1 })),
  });
  let zeros: P[] = $state(init().zeros);
  let poles: P[] = $state(init().poles);
  let addKind: 'zero' | 'pole' = $state('zero');
  let mode: Mode = $state(mode0);
  let radius = $state(circle0);
  let view = $state({ x: 0, y: 0, w });

  const expr = $derived.by(() => {
    const top = zeros.map((p, i) => `(z-a${i})${p.m > 1 ? `^${p.m}` : ''}`).join('');
    const bottom = poles.map((p, i) => `(z-b${i})${p.m > 1 ? `^${p.m}` : ''}`).join('');
    return `${top || '1'}${bottom ? `/(${bottom})` : ''}`;
  });
  const params = $derived(Object.fromEntries([...zeros.map((p, i) => [`a${i}`, p.z]), ...poles.map((p, i) => [`b${i}`, p.z])]) as Record<string, C>);
  const count = $derived.by(() => {
    if (!radius) return null;
    const f = fn(expr, { params: Object.keys(params) });
    const n = winding((z) => f(z, params), c(0), radius, 1024);
    return Number.isFinite(n) ? Math.round(n) : null;
  });

  function add(z: C) {
    if (!editable) return;
    if (addKind === 'zero') zeros.push({ z, m: 1 });
    else poles.push({ z, m: 1 });
  }
  function reset() {
    const s = init();
    zeros = s.zeros;
    poles = s.poles;
    radius = circle0;
    view = { x: 0, y: 0, w };
    mode = mode0;
  }
  const degree = $derived(zeros.reduce((s, p) => s + p.m, 0) - poles.reduce((s, p) => s + p.m, 0));
</script>

<Widget {title} {subtitle} onreset={reset} {caption}>
  {#snippet controls()}
    {#if editable}
      <label class="ctl">Click adds a
        <select bind:value={addKind}><option value="zero">zero</option>{#if allowPoles}<option value="pole">pole</option>{/if}</select>
      </label>
    {/if}
    <label class="ctl">Colouring
      <select bind:value={mode}><option value="phase">phase</option><option value="enhanced">phase and modulus</option></select>
    </label>
    {#if circle0}
      <label class="ctl">Circle radius <input type="range" min="0.2" max={w * 0.95} step="0.01" bind:value={radius} /> <span class="num">{radius.toFixed(2)}</span></label>
    {/if}
  {/snippet}
  <PhasePortrait {expr} {params} bind:view {mode} onpoint={add} label="Phase portrait of {expr}">
    {#snippet overlay(plane)}
      {#if radius}
        {@const [cx, cy] = plane.toPx(c(0))}
        <circle class="count" {cx} {cy} r={radius / plane.unit} />
      {/if}
      {#if !hideHandles}
        {#each zeros as p, i (i)}
          <g role="presentation" ondblclick={() => editable && zeros.length > 0 && zeros.splice(i, 1)}>
            <Handle {plane} bind:z={zeros[i]!.z} kind="zero" label="zero {i + 1}{p.m > 1 ? ` of order ${p.m}` : ''}" text={p.m > 1 ? `×${p.m}` : undefined} />
          </g>
        {/each}
        {#each poles as p, i (i)}
          <g role="presentation" ondblclick={() => editable && poles.splice(i, 1)}>
            <Handle {plane} bind:z={poles[i]!.z} kind="pole" label="pole {i + 1}{p.m > 1 ? ` of order ${p.m}` : ''}" text={p.m > 1 ? `×${p.m}` : undefined} />
          </g>
        {/each}
      {/if}
    {/snippet}
  </PhasePortrait>
  <div class="facts ui">
    {#if !hideHandles}
      <span>{zeros.length} {zeros.length === 1 ? 'zero' : 'zeros'}{#if poles.length}, {poles.length} {poles.length === 1 ? 'pole' : 'poles'}{/if}</span>
      {#if editable}
        <span class="orders">
          {#each zeros as p, i (i)}<button type="button" onclick={() => (p.m = (p.m % 3) + 1)} title="Change the order">zero {i + 1}: order {p.m}</button>{/each}
          {#each poles as p, i (i)}<button type="button" onclick={() => (p.m = (p.m % 3) + 1)} title="Change the order">pole {i + 1}: order {p.m}</button>{/each}
        </span>
      {/if}
    {/if}
    {#if radius && count !== null}
      <span class="wind">Colours wind <strong>{count}</strong> {Math.abs(count) === 1 ? 'time' : 'times'} anticlockwise round the circle{#if !hideHandles}&nbsp;(zeros − poles inside){/if}</span>
    {:else if !hideHandles && !radius}
      <span>Far away, the colours wind {degree} {Math.abs(degree) === 1 ? 'time' : 'times'}.</span>
    {/if}
  </div>
</Widget>

<style>
  .ctl {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--ink-2);
  }
  select,
  input[type='range'] {
    font: inherit;
  }
  select {
    padding: 0.15rem 0.3rem;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: var(--surface);
    color: var(--ink);
  }
  .count {
    fill: none;
    stroke: #fff;
    stroke-width: 2;
    stroke-dasharray: 6 4;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.7));
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    margin-top: 0.6rem;
    font-size: 0.85rem;
    color: var(--ink-2);
    align-items: center;
  }
  .orders {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .orders button {
    font-size: 0.78rem;
    padding: 0.1rem 0.45rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
  .wind strong {
    color: var(--ink);
  }
  .num {
    font-family: var(--font-mono);
    font-size: 0.8rem;
  }
</style>
