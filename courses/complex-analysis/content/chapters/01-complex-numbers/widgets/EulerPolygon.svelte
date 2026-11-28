<!--
  (1 + iθ/n)^n as n small rotate-and-scale steps: the polygon closes onto the unit circle at angle θ.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import { c, mul, abs, arg, type C } from '$lib/complex/complex';

  let theta = $state(Math.PI);
  let logn = $state(Math.log2(4));
  const n = $derived(Math.round(2 ** logn));
  const pts = $derived.by(() => {
    const step = c(1, theta / n);
    const out: C[] = [c(1)];
    let z = c(1);
    for (let k = 0; k < n; k++) {
      z = mul(z, step);
      out.push(z);
    }
    return out;
  });
  const end = $derived(pts[pts.length - 1]!);
</script>

<Widget title="Compound interest in the complex plane" subtitle="Start at 1. Each step multiplies by 1 + iθ/n: turn a little, grow a little. Increase n." onreset={() => { theta = Math.PI; logn = 2; }}>
  {#snippet controls()}
    <label class="rng ui">θ <input type="range" min="0" max={2 * Math.PI} step="0.01" bind:value={theta} /> <span class="num">{theta.toFixed(2)}</span></label>
    <label class="rng ui">n <input type="range" min="0" max="10" step="1" bind:value={logn} /> <span class="num">{n}</span></label>
  {/snippet}
  <PlaneSvg view={{ x: -0.3, y: 0.8, w: 3 }} aspect={1.5} unitCircle label="The polygon (1 + iθ/n)^k for k = 0 to n">
    {#snippet children(plane)}
      {@const [ox, oy] = plane.toPx(c(0))}
      {#if n <= 64}
        {#each pts as p, i (i)}{@const [x, y] = plane.toPx(p)}<line class="spoke" x1={ox} y1={oy} x2={x} y2={y} />{/each}
      {/if}
      <polyline class="poly" points={pts.map((p) => plane.toPx(p).join(',')).join(' ')} />
      {@const [tx, ty] = plane.toPx(c(Math.cos(theta), Math.sin(theta)))}
      <circle class="target" cx={tx} cy={ty} r="7" />
      {@const [ex, ey] = plane.toPx(end)}
      <circle class="end" cx={ex} cy={ey} r="4.5" />
    {/snippet}
  </PlaneSvg>
  <p class="read ui">(1 + iθ/n)<sup>n</sup> has modulus {abs(end).toFixed(4)} and argument {arg(end).toFixed(4)}; the ring marks e<sup>iθ</sup> = cos θ + i sin θ.</p>
</Widget>

<style>
  .spoke {
    stroke: var(--grid);
    stroke-width: 1;
  }
  .poly {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.8;
  }
  .target {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 2;
  }
  .end {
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
    min-width: 2.5rem;
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-size: 0.84rem;
    color: var(--ink-2);
  }
</style>
