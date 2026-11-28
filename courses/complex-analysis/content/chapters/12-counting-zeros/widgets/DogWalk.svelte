<!--
  Rouché's theorem as a walk: the walker is f(γ(t)) = z³ on the unit circle, the dog is (f + g)(γ(t)), and
  the leash is g. While the leash is shorter than the walker's distance to the lamp post (0), the dog must
  circle the post as often as the walker.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import { pathOf } from '$lib/plane/plane';
  import { abs, add, arg, c, mul, polar, scale, type C } from '$lib/complex/complex';

  let k = $state(0.6);
  let t = $state(0);
  let playing = $state(true);
  const M = 600;
  const zs = Array.from({ length: M + 1 }, (_, j) => polar(1, (2 * Math.PI * j) / M));
  const f = (z: C) => mul(z, mul(z, z));
  const g = (z: C) => scale(add(mul(c(0.6, 0.3), z), c(0.8, -0.2)), k);
  const walker = $derived(zs.map(f));
  const dog = $derived(zs.map((z) => add(f(z), g(z))));
  const maxLeash = $derived(Math.max(...zs.map((z) => abs(g(z)))));
  function winding(pts: C[]) {
    let s = 0;
    for (let j = 0; j < pts.length - 1; j++) {
      let d = arg(pts[j + 1]!) - arg(pts[j]!);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      s += d;
    }
    return Math.round(s / (2 * Math.PI));
  }
  const wDog = $derived(winding(dog));
  const i = $derived(Math.round(t * M));

  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) playing = false;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      if (playing) t = (t + Math.max(0, now - last) / 9000) % 1;
      last = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  });
</script>

<Widget title="A dog on a leash" subtitle="The walker (blue) goes round the lamp post 3 times. The dog (red) is tied to the walker by a leash of length |g|. Lengthen the leash." onreset={() => { k = 0.6; t = 0; }}>
  {#snippet controls()}
    <label class="rng ui">Leash strength <input type="range" min="0" max="2.5" step="0.01" bind:value={k} /></label>
    <button type="button" class="pill" onclick={() => (playing = !playing)}>{playing ? 'Pause' : 'Play'}</button>
    <label class="rng ui">Time <input type="range" min="0" max="1" step="0.001" bind:value={t} /></label>
  {/snippet}
  <PlaneSvg view={{ x: 0, y: 0, w: 3.3 }} aspect={1.4} label="The walker f(γ) and the dog (f + g)(γ) circling the origin">
    {#snippet children(plane)}
      <path class="walk" d={pathOf(plane, walker)} />
      <path class="dogp" d={pathOf(plane, dog)} />
      {@const [ox, oy] = plane.toPx(c(0))}
      <circle class="post" cx={ox} cy={oy} r="6" />
      {@const [wx, wy] = plane.toPx(walker[i]!)}
      {@const [dx, dy] = plane.toPx(dog[i]!)}
      <line class="leash" x1={wx} y1={wy} x2={dx} y2={dy} />
      <circle class="walker" cx={wx} cy={wy} r="6" />
      <circle class="dog" cx={dx} cy={dy} r="6" />
    {/snippet}
  </PlaneSvg>
  <p class="read ui">
    Walker's distance to the post: always 1. Longest leash: {maxLeash.toFixed(2)}.
    {#if maxLeash < 1}Shorter than 1, so the dog must circle the post 3 times too.{:else}Longer than 1 somewhere: Rouché no longer applies.{/if}
    The dog circles it <strong>{wDog}</strong> {Math.abs(wDog) === 1 ? 'time' : 'times'}, so z³ + g(z) has {wDog} zeros in the unit disc.
  </p>
</Widget>

<style>
  .walk {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.4;
    opacity: 0.6;
  }
  .dogp {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 1.4;
    opacity: 0.6;
  }
  .post {
    fill: var(--fg);
  }
  .leash {
    stroke: var(--fg);
    stroke-width: 1.5;
    stroke-dasharray: 3 2;
  }
  .walker {
    fill: var(--series-1);
  }
  .dog {
    fill: var(--series-2);
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-size: 0.85rem;
    color: var(--ink-2);
  }
  .rng {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--ink-2);
  }
  .pill {
    font-size: 0.8rem;
    padding: 0.15rem 0.6rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
</style>
