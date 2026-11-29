<!--
  f(z) = 1/((z − 1)(z − 2)) has three Laurent expansions about 0, one for each annulus: |z| < 1,
  1 < |z| < 2 and |z| > 2. Each partial sum matches f only on its own annulus.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import { c } from '$lib/complex/complex';

  const RINGS = [
    { name: '|z| < 1', series: (N: number) => `sum(k, 0, ${N}, z^k) - 0.5 sum(k, 0, ${N}, (z/2)^k)`, tex: 'Σ zᵏ − ½ Σ (z/2)ᵏ' },
    { name: '1 < |z| < 2', series: (N: number) => `-sum(k, 0, ${N}, z^(-k-1)) - 0.5 sum(k, 0, ${N}, (z/2)^k)`, tex: '−Σ z^(−k−1) − ½ Σ (z/2)ᵏ' },
    { name: '|z| > 2', series: (N: number) => `sum(k, 0, ${N}, 2^k z^(-k-1)) - sum(k, 0, ${N}, z^(-k-1))`, tex: 'Σ 2ᵏ z^(−k−1) − Σ z^(−k−1)' },
  ];
  let ring = $state(1);
  let N = $state(12);
  const view = { x: 0.6, y: 0, w: 3.2 };
</script>

<Widget title="One function, three Laurent series" subtitle="f(z) = 1/((z − 1)(z − 2)). Choose an annulus; the right picture shows the partial sum of the Laurent series valid there." onreset={() => { ring = 1; N = 12; }}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Annulus">
      {#each RINGS as r, i (r.name)}<button type="button" class:on={ring === i} onclick={() => (ring = i)}>{r.name}</button>{/each}
    </span>
    <label class="rng ui">Terms <input type="range" min="1" max="30" step="1" bind:value={N} /> <span class="num">{N}</span></label>
  {/snippet}
  <div class="panes">
    {#each [{ expr: '1/((z - 1)(z - 2))', title: 'f(z)' }, { expr: RINGS[ring]!.series(N), title: RINGS[ring]!.tex }] as p (p.title)}
      <div>
        <p class="pt ui">{p.title}</p>
        <PhasePortrait expr={p.expr} {view} aspect={1} label="Phase portrait of {p.title}">
          {#snippet overlay(plane)}
            {@const [ox, oy] = plane.toPx(c(0))}
            <circle class="r" cx={ox} cy={oy} r={1 / plane.unit} class:on={ring <= 1} />
            <circle class="r" cx={ox} cy={oy} r={2 / plane.unit} class:on={ring >= 1} />
          {/snippet}
        </PhasePortrait>
      </div>
    {/each}
  </div>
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
    font-family: var(--font-mono);
    color: var(--mute);
  }
  .r {
    fill: none;
    stroke: rgb(255 255 255 / 0.45);
    stroke-width: 1.5;
    stroke-dasharray: 4 4;
  }
  .r.on {
    stroke: #fff;
    stroke-width: 2.2;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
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
    font-size: 0.8rem;
    color: var(--ink-2);
    cursor: pointer;
  }
  .seg button.on {
    background: var(--accent);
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
