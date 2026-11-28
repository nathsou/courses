<!--
  Taylor discs: the partial sum of the Taylor series of f about a draggable centre, beside f itself. They
  agree inside the disc reaching to the nearest singularity and nowhere outside it. Below, the same two
  functions along the real axis.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { fn } from '$lib/cx/js';
  import { abs, add, c, mul, polar, sub, type C } from '$lib/complex/complex';
  import type { Plane } from '$lib/plane/plane';

  const FUNS = [
    { expr: '1/(1 + z^2)', sing: [c(0, 1), c(0, -1)] },
    { expr: '1/(1 - z)', sing: [c(1)] },
    { expr: 'tan(z)', sing: [-3, -1, 1, 3].map((k) => c((k * Math.PI) / 2)) },
    { expr: 'exp(z)', sing: [] as C[] },
  ];
  let fi = $state(0);
  let centre: C = $state(c(0));
  let N = $state(8);
  const F = $derived(FUNS[fi]!);
  const f = $derived(fn(F.expr));
  const R = $derived(F.sing.length ? Math.min(...F.sing.map((s) => abs(sub(s, centre)))) : Infinity);

  // Taylor coefficients by the Cauchy integral (trapezoidal rule on a circle, exact up to aliasing).
  const coeffs = $derived.by(() => {
    const r = Number.isFinite(R) ? 0.6 * R : 1.5;
    const M = 128;
    const vals = Array.from({ length: M }, (_, j) => f(add(centre, polar(r, (2 * Math.PI * j) / M))));
    return Array.from({ length: 41 }, (_, k) => {
      let s = c(0);
      for (let j = 0; j < M; j++) s = add(s, mul(vals[j]!, polar(1, (-2 * Math.PI * j * k) / M)));
      return c(s.re / M / Math.pow(r, k), s.im / M / Math.pow(r, k));
    });
  });
  // Horner form: p0 + (z − c)(p1 + (z − c)(p2 + …)).
  const sumExpr = $derived.by(() => {
    let e = `p${N}`;
    for (let k = N - 1; k >= 0; k--) e = `p${k} + (z - c)(${e})`;
    return e;
  });
  const params = $derived(Object.fromEntries([['c', centre], ...coeffs.slice(0, N + 1).map((a, k) => [`p${k}`, a])]) as Record<string, C>);
  const S = $derived.by(() => {
    const g = fn(sumExpr, { params: Object.keys(params) });
    return (z: C) => g(z, params);
  });

  const xs = Array.from({ length: 401 }, (_, k) => -2.5 + (5 * k) / 400);
  const view = { x: 0, y: 0, w: 2.5 };
</script>

{#snippet disc(plane: Plane, draggable: boolean)}
  {@const [cx, cy] = plane.toPx(centre)}
  {#if Number.isFinite(R)}<circle class="disc" {cx} {cy} r={R / plane.unit} />{/if}
  {#each F.sing as s, i (i)}{@const [x, y] = plane.toPx(s)}<circle class="sing" cx={x} cy={y} r="6" />{/each}
  {#if draggable}<Handle {plane} bind:z={centre} label="centre of the series" text="c" kind="handle" />{:else}<circle class="ctr" {cx} {cy} r="4" />{/if}
{/snippet}

<Widget title="Taylor discs" subtitle="Left: f. Right: the first terms of its Taylor series about c. Drag c and add terms." onreset={() => { centre = c(0); N = 8; }}>
  {#snippet controls()}
    <span class="funs">f(z) =
      {#each FUNS as g, i (g.expr)}<button type="button" class:on={i === fi} onclick={() => (fi = i)}>{g.expr}</button>{/each}
    </span>
    <label class="rng ui">Terms N <input type="range" min="1" max="40" step="1" bind:value={N} /> <span class="num">{N}</span></label>
  {/snippet}
  <div class="panes">
    <div>
      <p class="pt ui">f(z)</p>
      <PhasePortrait expr={F.expr} {view} aspect={1} label="Phase portrait of {F.expr}">
        {#snippet overlay(plane)}{@render disc(plane, true)}{/snippet}
      </PhasePortrait>
    </div>
    <div>
      <p class="pt ui">Σ<sub>k ≤ N</sub> a<sub>k</sub>(z − c)<sup>k</sup></p>
      <PhasePortrait expr={sumExpr} {params} {view} aspect={1} label="Phase portrait of the partial sum">
        {#snippet overlay(plane)}{@render disc(plane, false)}{/snippet}
      </PhasePortrait>
    </div>
  </div>
  <p class="facts ui">Radius of convergence: {Number.isFinite(R) ? R.toFixed(3) : '∞'} (the distance from c to the nearest singularity, marked by rings).</p>
  <p class="pt ui">Along the real axis: Re f(x) (blue) and Re of the partial sum (red)</p>
  <PlaneSvg view={{ x: 0, y: 0.5, w: 2.5 }} aspect={3.2} real label="The function and its partial sum along the real axis">
    {#snippet children(plane)}
      <polyline class="curve f" points={xs.map((x) => plane.toPx(c(x, Math.max(-3, Math.min(3, f(c(x)).re)))).join(',')).join(' ')} />
      <polyline class="curve s" points={xs.map((x) => plane.toPx(c(x, Math.max(-3, Math.min(3, S(c(x)).re)))).join(',')).join(' ')} />
    {/snippet}
  </PlaneSvg>
</Widget>

<style>
  .panes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  .pt {
    margin: 0.3rem 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .disc {
    fill: none;
    stroke: #fff;
    stroke-width: 2;
    stroke-dasharray: 6 4;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .sing {
    fill: none;
    stroke: #fff;
    stroke-width: 2.5;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .ctr {
    fill: #fff;
    stroke: #16181d;
    stroke-width: 2;
  }
  .curve {
    fill: none;
    stroke-width: 2;
  }
  .curve.f {
    stroke: var(--series-1);
  }
  .curve.s {
    stroke: var(--series-2);
    stroke-dasharray: 5 3;
  }
  .facts {
    margin: 0.5rem 0 0.2rem !important;
    font-size: 0.84rem;
    color: var(--ink-2);
  }
  .funs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    color: var(--ink-2);
  }
  .funs button {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    padding: 0.1rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
  .funs button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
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
