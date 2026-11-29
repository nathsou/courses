<!--
  A branch of the logarithm with its cut along the ray at angle α. Turning α moves the seam (where the
  colours jump) without changing the function anywhere else, except by 2πi.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import { c, polar } from '$lib/complex/complex';

  let alpha = $state(Math.PI);
  let fnName: 'log' | 'sqrt' = $state('log');
  // log(a z) − b has its cut where arg(a z) = π, i.e. along arg z = α, and agrees with a branch of log.
  const params = $derived({ a: polar(1, Math.PI - alpha), b: c(0, Math.PI - alpha), h: polar(1, (alpha - Math.PI) / 2) });
  const expr = $derived(fnName === 'log' ? 'log(a z) - b' : 'h sqrt(a z)');
</script>

<Widget title="Where to cut" subtitle="A branch of {fnName === 'log' ? 'log z' : '√z'} with its cut along the ray at angle α (the white line). Turn the cut." onreset={() => (alpha = Math.PI)}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Function">
      <button type="button" class:on={fnName === 'log'} onclick={() => (fnName = 'log')}>log z</button>
      <button type="button" class:on={fnName === 'sqrt'} onclick={() => (fnName = 'sqrt')}>√z</button>
    </span>
    <label class="rng ui">Cut angle α <input type="range" min={-Math.PI} max={Math.PI} step="0.01" bind:value={alpha} /> <span class="num">{((alpha * 180) / Math.PI).toFixed(0)}°</span></label>
  {/snippet}
  <PhasePortrait {expr} {params} view={{ x: 0, y: 0, w: 2 }} mode="enhanced" label="Phase portrait of a branch of {fnName} with a cut at angle α">
    {#snippet overlay(plane)}
      {@const [ox, oy] = plane.toPx(c(0))}
      {@const [ex, ey] = plane.toPx(polar(10, alpha))}
      <line class="cut" x1={ox} y1={oy} x2={ex} y2={ey} />
    {/snippet}
  </PhasePortrait>
</Widget>

<style>
  .cut {
    stroke: #fff;
    stroke-width: 2.5;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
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
