<!--
  The mean value property: sample f at K equally spaced points on a circle round z₀ and average them. For a
  holomorphic f the average is exactly f(z₀) (once K exceeds the degree); for other functions it is not.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { fn } from '$lib/cx/js';
  import { abs, add, c, fmt, polar, scale, sub, type C } from '$lib/complex/complex';

  const FUNS = ['z^3 - z + 1', 'exp(z)', '1/(z - 1.2i)', 'conj(z) z', 're(z)^2'];
  let expr = $state(FUNS[0]!);
  let z0: C = $state(c(0.3, 0.2));
  let rim: C = $state(c(1.1, 0.2));
  let K = $state(12);
  const f = $derived(fn(expr));
  const r = $derived(abs(sub(rim, z0)));
  const pts = $derived(Array.from({ length: K }, (_, k) => add(z0, polar(r, (2 * Math.PI * k) / K))));
  const vals = $derived(pts.map((p) => f(p)));
  const avg = $derived(scale(vals.reduce((s, v) => add(s, v), c(0)), 1 / K));
  const centre = $derived(f(z0));
  const err = $derived(abs(sub(avg, centre)));
  const fitView = $derived.by(() => {
    const all = [...vals, centre, avg].filter((v) => Number.isFinite(v.re) && abs(v) < 1e4);
    const xs = all.map((v) => v.re);
    const ys = all.map((v) => v.im);
    const w = Math.max((Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2, 0.1) * 1.25;
    return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, w };
  });
</script>

<Widget title="The average round a circle" subtitle="Drag the centre and the rim. Right: the values f(z) at the sample points (dots), their average (ring) and f(z₀) (filled)." onreset={() => { z0 = c(0.3, 0.2); rim = c(1.1, 0.2); K = 12; expr = FUNS[0]!; }}>
  {#snippet controls()}
    <span class="funs">f(z) =
      {#each FUNS as e (e)}<button type="button" class:on={e === expr} onclick={() => (expr = e)}>{e}</button>{/each}
    </span>
    <label class="rng ui">Samples <input type="range" min="2" max="48" step="1" bind:value={K} /> <span class="num">{K}</span></label>
  {/snippet}
  <div class="panes">
    <PhasePortrait {expr} view={{ x: 0, y: 0, w: 2 }} aspect={1} label="Phase portrait with the sampling circle">
      {#snippet overlay(plane)}
        {@const [cx, cy] = plane.toPx(z0)}
        <circle class="ring" {cx} {cy} r={r / plane.unit} />
        {#each pts as p, i (i)}{@const [x, y] = plane.toPx(p)}<circle class="s" cx={x} cy={y} r="3.5" />{/each}
        <Handle {plane} bind:z={z0} label="centre z₀" text="z₀" kind="small" onchange={(v) => (rim = add(v, sub(rim, z0)))} />
        <Handle {plane} bind:z={rim} label="radius" kind="handle" />
      {/snippet}
    </PhasePortrait>
    <PlaneSvg view={fitView} aspect={1} label="The sampled values, their average and f(z₀)">
      {#snippet children(plane)}
        {#each vals as v, i (i)}{@const [x, y] = plane.toPx(v)}<circle class="v" cx={x} cy={y} r="3.5" />{/each}
        {@const [ax, ay] = plane.toPx(avg)}
        {@const [fx, fy] = plane.toPx(centre)}
        <circle class="f0" cx={fx} cy={fy} r="5" />
        <circle class="avg" cx={ax} cy={ay} r="9" />
      {/snippet}
    </PlaneSvg>
  </div>
  <p class="read ui">f(z₀) = {fmt(centre, 4)} &nbsp;·&nbsp; average = {fmt(avg, 4)} &nbsp;·&nbsp; difference {err < 1e-10 ? '0' : err.toExponential(2)}</p>
</Widget>

<style>
  .panes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  .ring {
    fill: none;
    stroke: #fff;
    stroke-width: 2;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .s {
    fill: #16181d;
    stroke: #fff;
  }
  .v {
    fill: var(--series-1);
  }
  .f0 {
    fill: var(--fg);
  }
  .avg {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 2.5;
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-family: var(--font-mono);
    font-size: 0.8rem;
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
