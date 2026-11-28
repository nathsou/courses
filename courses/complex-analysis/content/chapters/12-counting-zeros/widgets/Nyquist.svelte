<!--
  The Nyquist criterion for L(s) = K/(s + 1)³ under unit feedback. Left: the closed-loop poles, the roots of
  1 + L(s) = 0, in the s-plane. Right: the Nyquist plot L(iω) for −∞ < ω < ∞ and its winding round −1.
  The loop is stable (no poles in the right half-plane) exactly when the plot does not encircle −1: K < 8.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import { pathOf } from '$lib/plane/plane';
  import { add, arg, c, div, mul, polar, type C } from '$lib/complex/complex';

  let K = $state(4);
  const L = (s: C) => {
    const p = add(s, c(1));
    return div(c(K), mul(p, mul(p, p)));
  };
  // ω from −∞ to ∞ through a tan substitution.
  const ws = Array.from({ length: 2001 }, (_, j) => Math.tan(-Math.PI / 2 + (Math.PI * (j + 0.5)) / 2001));
  const curve = $derived(ws.map((w) => L(c(0, w))));
  const encircle = $derived.by(() => {
    let s = 0;
    for (let j = 0; j < curve.length - 1; j++) {
      let d = arg(add(curve[j + 1]!, c(1))) - arg(add(curve[j]!, c(1)));
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      s += d;
    }
    return Math.round(-s / (2 * Math.PI));
  });
  // Closed-loop poles: (s + 1)³ = −K.
  const poles = $derived([0, 1, 2].map((k) => add(c(-1), polar(Math.cbrt(K), (Math.PI * (2 * k + 1)) / 3))));
  const unstable = $derived(poles.filter((p) => p.re > 1e-9).length);
  const view = $derived({ x: K * 0.3, y: 0, w: Math.max(1.8, K * 0.68) });
</script>

<Widget title="Is the loop stable?" subtitle="Feedback round L(s) = K/(s + 1)³. Turn up the gain K." onreset={() => (K = 4)}>
  {#snippet controls()}
    <label class="rng ui">Gain K <input type="range" min="0.5" max="20" step="0.1" bind:value={K} /> <span class="num">{K.toFixed(1)}</span></label>
  {/snippet}
  <div class="panes">
    <div>
      <p class="pt ui">s-plane: closed-loop poles</p>
      <PlaneSvg view={{ x: 0, y: 0, w: 3.5 }} aspect={1} real={false} label="Closed-loop poles in the s-plane">
        {#snippet children(plane)}
          {@const [x0] = plane.toPx(c(0))}
          <rect class="rhp" x={x0} y="0" width={plane.width - x0} height={plane.height} />
          {#each poles as p, i (i)}{@const [x, y] = plane.toPx(p)}<g transform="translate({x},{y})"><path class="x" class:bad={p.re > 0} d="M-6,-6L6,6M-6,6L6,-6" /></g>{/each}
        {/snippet}
      </PlaneSvg>
    </div>
    <div>
      <p class="pt ui">Nyquist plot: L(iω), −∞ &lt; ω &lt; ∞</p>
      <PlaneSvg {view} aspect={1} label="The Nyquist plot">
        {#snippet children(plane)}
          <path class="ny" d={pathOf(plane, curve)} />
          {@const [mx, my] = plane.toPx(c(-1))}
          <circle class="m1" cx={mx} cy={my} r="5" />
          <text class="lbl" x={mx - 10} y={my - 9}>−1</text>
        {/snippet}
      </PlaneSvg>
    </div>
  </div>
  <p class="read ui">The plot encircles −1 <strong>{encircle}</strong> {Math.abs(encircle) === 1 ? 'time' : 'times'} (clockwise); closed-loop poles in the right half-plane: <strong>{unstable}</strong>. {unstable ? 'Unstable: the response grows without bound.' : 'Stable.'}</p>
</Widget>

<style>
  .panes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  .pt {
    margin: 0 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .rhp {
    fill: color-mix(in srgb, var(--bad) 7%, transparent);
  }
  .x {
    stroke: var(--fg);
    stroke-width: 2.2;
  }
  .x.bad {
    stroke: var(--bad);
  }
  .ny {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1.8;
  }
  .m1 {
    fill: var(--series-2);
  }
  .lbl {
    font: 600 12px var(--font-mono);
    fill: var(--fg);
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
  .num {
    font-family: var(--font-mono);
    font-size: 0.8rem;
  }
</style>
