<!--
  The critical line: as t runs from 0 to T, ζ(½ + it) traces a curve in the w-plane that passes through 0 at
  every zero. Below, Hardy's Z(t), real-valued, with |Z(t)| = |ζ(½ + it)|, crossing the axis at the zeros.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import { pathOf } from '$lib/plane/plane';
  import { c, fmt, type C } from '$lib/complex/complex';
  import { hardyZ, zeta } from '$lib/complex/special';
  import { ZEROS } from '$lib/complex/zeros';

  let T = $state(26);
  let playing = $state(false);
  const TMAX = 60;
  const step = 0.02;
  const ts = Array.from({ length: Math.round(TMAX / step) + 1 }, (_, k) => k * step);
  const curve = ts.map((t) => zeta(c(0.5, t)));
  const Zs = ts.map((t) => hardyZ(t));
  const upto = $derived(Math.round(T / step));
  const shown = $derived(curve.slice(0, upto + 1));
  const zerosBelow = $derived(ZEROS.filter((g) => g <= T));
  const here = $derived(curve[upto]!);

  onMount(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (playing) {
        T = Math.min(TMAX, T + (Math.max(0, now - last) / 1000) * 4);
        if (T >= TMAX) playing = false;
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
</script>

<Widget title="Along the critical line" subtitle="As t grows, the point ζ(½ + it) traces the curve on the left. Every time it passes through 0, there is a zero on the line." onreset={() => { T = 26; playing = false; }}>
  {#snippet controls()}
    <label class="rng ui">t <input type="range" min="0.5" max={TMAX} step="0.01" bind:value={T} /> <span class="num">{T.toFixed(2)}</span></label>
    <button type="button" class="pill" onclick={() => { if (T >= TMAX) T = 0.5; playing = !playing; }}>{playing ? 'Pause' : 'Play'}</button>
  {/snippet}
  <PlaneSvg view={{ x: 1.2, y: 0, w: 2.8 }} aspect={1.6} label="The curve ζ(½ + it) for t from 0 to the chosen value">
    {#snippet children(plane)}
      <path class="curve" d={pathOf(plane, shown)} />
      {@const [ox, oy] = plane.toPx(c(0))}
      <circle class="origin" cx={ox} cy={oy} r="4" />
      {@const [hx, hy] = plane.toPx(here)}
      <circle class="now" cx={hx} cy={hy} r="6" />
    {/snippet}
  </PlaneSvg>
  <p class="pt ui">Hardy's Z(t): real, and zero exactly where ζ(½ + it) is</p>
  <PlaneSvg view={{ x: TMAX / 2, y: 0, w: TMAX / 2 + 1 }} aspect={4} real label="Hardy's Z function">
    {#snippet children(plane)}
      <path class="z" d={pathOf(plane, ts.map((t, k) => c(t, Zs[k]! * 1.6)))} />
      {@const [tx] = plane.toPx(c(T))}
      <line class="cursor" x1={tx} x2={tx} y1="0" y2={plane.height} />
      {#each ZEROS.filter((g) => g < TMAX) as g (g)}{@const [gx, gy] = plane.toPx(c(g))}<circle class="zero" class:on={g <= T} cx={gx} cy={gy} r="3.5" />{/each}
    {/snippet}
  </PlaneSvg>
  <p class="read ui">ζ(½ + {T.toFixed(2)}i) = {fmt(here, 3)} · zeros with 0 &lt; t ≤ {T.toFixed(1)}: <strong>{zerosBelow.length}</strong>{#if zerosBelow.length} (the first at t = {ZEROS[0]!.toFixed(6)}){/if}</p>
</Widget>

<style>
  .curve {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.5;
  }
  .origin {
    fill: var(--fg);
  }
  .now {
    fill: var(--series-2);
  }
  .z {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.3;
  }
  .cursor {
    stroke: var(--series-2);
    stroke-dasharray: 3 3;
  }
  .zero {
    fill: var(--surface);
    stroke: var(--mute);
    stroke-width: 1.5;
  }
  .zero.on {
    fill: var(--series-2);
    stroke: var(--series-2);
  }
  .pt {
    margin: 0.6rem 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-size: 0.82rem;
    color: var(--ink-2);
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
