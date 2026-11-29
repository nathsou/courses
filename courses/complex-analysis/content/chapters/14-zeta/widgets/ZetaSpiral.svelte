<!--
  Zeta spirals: the partial sums of Σ n^{−s} (or of the alternating series for η) drawn as a path of
  arrows, beside the s-plane where s is dragged. The ring marks the true value (ζ or η, continued).
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { add, c, exp, fmt, scale, type C } from '$lib/complex/complex';
  import { eta, zeta } from '$lib/complex/special';

  let s: C = $state(c(1.5, 6));
  let N = $state(60);
  let alt = $state(false);
  const pts = $derived.by(() => {
    const out: C[] = [c(0)];
    let acc = c(0);
    for (let n = 1; n <= N; n++) {
      const term = exp(scale(s, -Math.log(n)));
      acc = add(acc, alt && n % 2 === 0 ? scale(term, -1) : term);
      out.push(acc);
    }
    return out;
  });
  const target = $derived(alt ? eta(s) : zeta(s));
  const view = $derived.by(() => {
    const all = [...pts, target].filter((p) => Number.isFinite(p.re) && Math.hypot(p.re, p.im) < 1e4);
    const xs = all.map((p) => p.re);
    const ys = all.map((p) => p.im);
    const w = Math.max((Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2, 0.5) * 1.15;
    return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, w };
  });
</script>

<Widget title="Zeta spirals" subtitle="Drag s on the left. Right: the partial sums 1 + 2⁻ˢ + 3⁻ˢ + ⋯ as a path of arrows; the ring is the value of the function at s." onreset={() => { s = c(1.5, 6); N = 60; alt = false; }}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Series">
      <button type="button" class:on={!alt} onclick={() => (alt = false)}>ζ: Σ n⁻ˢ</button>
      <button type="button" class:on={alt} onclick={() => (alt = true)}>η: Σ (−1)ⁿ⁻¹ n⁻ˢ</button>
    </span>
    <label class="rng ui">Terms N <input type="range" min="1" max="400" step="1" bind:value={N} /> <span class="num">{N}</span></label>
  {/snippet}
  <div class="panes">
    <div>
      <p class="pt ui">s-plane (drag s)</p>
      <PlaneSvg view={{ x: 0.5, y: 5, w: 3 }} aspect={0.7} label="The s-plane">
        {#snippet children(plane)}
          {@const [x1] = plane.toPx(c(1))}
          {@const [x0] = plane.toPx(c(0))}
          <rect class="strip" x={x0} y="0" width={x1 - x0} height={plane.height} />
          <line class="one" x1={x1} x2={x1} y1="0" y2={plane.height} />
          <Handle {plane} bind:z={s} label="s" text="s" kind="handle" />
        {/snippet}
      </PlaneSvg>
    </div>
    <div>
      <p class="pt ui">partial sums</p>
      <PlaneSvg {view} aspect={1} label="The partial sums of the series">
        {#snippet children(plane)}
          <polyline class="sp" points={pts.map((p) => plane.toPx(p).join(',')).join(' ')} />
          {#if Number.isFinite(target.re)}
            {@const [tx, ty] = plane.toPx(target)}
            <circle class="tgt" cx={tx} cy={ty} r="7" />
          {/if}
        {/snippet}
      </PlaneSvg>
    </div>
  </div>
  <p class="read ui">s = {fmt(s, 2)} · {alt ? 'η' : 'ζ'}(s) = {fmt(target, 4)} · {s.re > 1 ? 'Re s > 1: the series converges.' : alt && s.re > 0 ? '0 < Re s ≤ 1: the alternating series still converges (slowly).' : 'The series diverges here; the ring is the continued value.'}</p>
</Widget>

<style>
  .panes {
    display: grid;
    grid-template-columns: 0.8fr 1.2fr;
    gap: 0.75rem;
    align-items: start;
  }
  .pt {
    margin: 0 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .strip {
    fill: color-mix(in srgb, var(--accent) 7%, transparent);
  }
  .one {
    stroke: var(--accent);
    stroke-dasharray: 4 3;
  }
  .sp {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.4;
  }
  .tgt {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 2.5;
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-size: 0.82rem;
    font-family: var(--font-mono);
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
    font-size: 0.8rem;
    color: var(--ink-2);
    cursor: pointer;
  }
  .seg button.on {
    background: var(--accent);
    color: var(--on-accent);
  }
</style>
