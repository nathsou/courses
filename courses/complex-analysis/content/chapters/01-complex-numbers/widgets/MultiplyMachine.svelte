<!--
  Multiplication as rotate-and-scale: drag z and w; the product zw is drawn with the triangle 0, 1, w and
  its similar copy 0, z, zw. Toggle to add instead.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { abs, add, arg, c, fmt, mul, type C } from '$lib/complex/complex';

  let z: C = $state(c(1.2, 0.5));
  let w: C = $state(c(0.6, 0.9));
  let op: 'mul' | 'add' = $state('mul');
  const zw = $derived(op === 'mul' ? mul(z, w) : add(z, w));
  const deg = (x: number) => `${((x * 180) / Math.PI).toFixed(0)}°`;
</script>

<Widget title="Multiplying is rotating and scaling" subtitle="Drag z and w. The two shaded triangles are always similar." onreset={() => { z = c(1.2, 0.5); w = c(0.6, 0.9); }}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Operation">
      <button type="button" class:on={op === 'mul'} onclick={() => (op = 'mul')} role="radio" aria-checked={op === 'mul'}>z × w</button>
      <button type="button" class:on={op === 'add'} onclick={() => (op = 'add')} role="radio" aria-checked={op === 'add'}>z + w</button>
    </span>
  {/snippet}
  <PlaneSvg view={{ x: 0.3, y: 0.9, w: 2.4 }} aspect={1.5} unitCircle label="The points z, w and their product">
    {#snippet children(plane)}
      {@const P = (q: C) => plane.toPx(q).join(',')}
      {#if op === 'mul'}
        <polygon class="tri a" points="{P(c(0))} {P(c(1))} {P(w)}" />
        <polygon class="tri b" points="{P(c(0))} {P(z)} {P(zw)}" />
      {:else}
        <polygon class="tri a" points="{P(c(0))} {P(z)} {P(zw)} {P(w)}" />
      {/if}
      {#each [z, w, zw] as q, i (i)}
        {@const [x, y] = plane.toPx(q)}
        {@const [ox, oy] = plane.toPx(c(0))}
        <line class="ray r{i}" x1={ox} y1={oy} x2={x} y2={y} />
      {/each}
      {@const [px, py] = plane.toPx(zw)}
      <circle class="prod" cx={px} cy={py} r="7" />
      <text class="lab" x={px + 10} y={py - 8}>{op === 'mul' ? 'zw' : 'z + w'}</text>
      <Handle {plane} bind:z label="z" text="z" color="var(--series-1)" kind="zero" />
      <Handle {plane} bind:z={w} label="w" text="w" color="var(--series-2)" kind="zero" />
    {/snippet}
  </PlaneSvg>
  <div class="table ui">
    <span></span><span>modulus</span><span>argument</span>
    <span class="n">z</span><span>{abs(z).toFixed(3)}</span><span>{deg(arg(z))}</span>
    <span class="n">w</span><span>{abs(w).toFixed(3)}</span><span>{deg(arg(w))}</span>
    <span class="n">{op === 'mul' ? 'zw' : 'z + w'}</span><span>{abs(zw).toFixed(3)}</span><span>{deg(arg(zw))}</span>
  </div>
  <p class="read ui">z = {fmt(z, 2)}, w = {fmt(w, 2)}, {op === 'mul' ? 'zw' : 'z + w'} = {fmt(zw, 3)}</p>
</Widget>

<style>
  .tri {
    stroke-width: 1;
  }
  .tri.a {
    fill: color-mix(in srgb, var(--series-2) 14%, transparent);
    stroke: var(--series-2);
  }
  .tri.b {
    fill: color-mix(in srgb, var(--series-1) 14%, transparent);
    stroke: var(--series-1);
  }
  .ray {
    stroke: var(--mute);
    stroke-width: 1;
    stroke-dasharray: 3 3;
  }
  .prod {
    fill: var(--fg);
  }
  .lab {
    font: 600 13px var(--font-mono);
    fill: var(--fg);
  }
  .table {
    display: grid;
    grid-template-columns: 4rem 6rem 6rem;
    gap: 0.1rem 0.5rem;
    margin-top: 0.6rem;
    font-size: 0.84rem;
    font-family: var(--font-mono);
    color: var(--ink-2);
  }
  .table .n {
    color: var(--ink);
    font-weight: 600;
  }
  .read {
    margin: 0.4rem 0 0 !important;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    color: var(--mute);
  }
  .seg {
    display: inline-flex;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    overflow: hidden;
  }
  .seg button {
    border: 0;
    background: transparent;
    padding: 0.2rem 0.75rem;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    color: var(--ink-2);
    cursor: pointer;
  }
  .seg button.on {
    background: var(--accent);
    color: var(--on-accent);
  }
</style>
