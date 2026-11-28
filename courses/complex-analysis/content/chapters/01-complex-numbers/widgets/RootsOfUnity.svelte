<!-- The n solutions of z^n = w form a regular n-gon; drag w and the polygon turns n times more slowly. -->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { abs, arg, c, polar, type C } from '$lib/complex/complex';

  let w: C = $state(c(1, 0));
  let n = $state(5);
  const roots = $derived(Array.from({ length: n }, (_, k) => polar(Math.pow(abs(w), 1 / n), (arg(w) + 2 * Math.PI * k) / n)));
</script>

<Widget title="The n-th roots of w" subtitle="Drag w (the ring). The dots are the n solutions of zⁿ = w." onreset={() => { w = c(1, 0); n = 5; }}>
  {#snippet controls()}
    <label class="rng ui">n <input type="range" min="2" max="12" step="1" bind:value={n} /> <span class="num">{n}</span></label>
  {/snippet}
  <PlaneSvg view={{ x: 0, y: 0, w: 2 }} aspect={1.5} unitCircle label="The n-th roots of w">
    {#snippet children(plane)}
      <polygon class="poly" points={roots.map((r) => plane.toPx(r).join(',')).join(' ')} />
      {#each roots as r, i (i)}
        {@const [x, y] = plane.toPx(r)}
        <circle class="root" cx={x} cy={y} r="5" />
      {/each}
      <Handle {plane} bind:z={w} label="w" text="w" kind="handle" />
    {/snippet}
  </PlaneSvg>
</Widget>

<style>
  .poly {
    fill: color-mix(in srgb, var(--series-1) 10%, transparent);
    stroke: var(--series-1);
    stroke-width: 1.4;
  }
  .root {
    fill: var(--series-1);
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
  }
</style>
