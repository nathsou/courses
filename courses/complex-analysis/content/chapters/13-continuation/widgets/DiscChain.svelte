<!--
  Analytic continuation of log z round the origin by a chain of discs. Each disc carries the Taylor series of
  the logarithm about its centre, continuing the previous one. After a full turn the series is the old one
  plus 2πi. Left: the principal log (cut along the negative axis) with the chain. Right: the series held by
  the current disc.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import { c, fmt, polar } from '$lib/complex/complex';

  const K = 10;
  let step = $state(0);
  const centres = Array.from({ length: K + 1 }, (_, j) => polar(1, (2 * Math.PI * j) / K));
  const ctr = $derived(centres[step]!);
  // The continued logarithm at the centre: ln 1 + iθ with θ growing continuously.
  const L = $derived(c(0, (2 * Math.PI * step) / K));
  const params = $derived({ L, c: ctr });
  const series = 'L + sum(k, 1, 40, -(1 - z/c)^k / k)';
  const view = { x: 0, y: 0, w: 2.2 };
</script>

<Widget title="Continuing the logarithm round the origin" subtitle="Each disc carries the Taylor series of log about its centre, chosen to agree with the previous disc. Step round the chain." onreset={() => (step = 0)}>
  {#snippet controls()}
    <label class="rng ui">Disc <input type="range" min="0" max={K} step="1" bind:value={step} /> <span class="num">{step} / {K}</span></label>
  {/snippet}
  <div class="panes">
    <div>
      <p class="pt ui">The principal log z and the chain of discs</p>
      <PhasePortrait expr="log(z)" {view} aspect={1} label="Phase portrait of the principal logarithm with a chain of discs">
        {#snippet overlay(plane)}
          {#each centres.slice(0, step + 1) as p, j (j)}
            {@const [x, y] = plane.toPx(p)}
            <circle class="disc" class:cur={j === step} cx={x} cy={y} r={0.98 / plane.unit} />
            <circle class="dot" cx={x} cy={y} r="3" />
          {/each}
        {/snippet}
      </PhasePortrait>
    </div>
    <div>
      <p class="pt ui">The series in disc {step}, drawn everywhere</p>
      <PhasePortrait expr={series} {params} {view} aspect={1} label="Phase portrait of the Taylor series carried by the current disc">
        {#snippet overlay(plane)}
          {@const [x, y] = plane.toPx(ctr)}
          <circle class="disc cur" cx={x} cy={y} r={0.98 / plane.unit} />
        {/snippet}
      </PhasePortrait>
    </div>
  </div>
  <p class="read ui">Value at the centre {fmt(ctr, 3)}: log = {fmt(L, 4)}{step === K ? ' — back at z = 1, but the logarithm has grown by 2πi.' : ''}</p>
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
  .disc {
    fill: none;
    stroke: rgb(255 255 255 / 0.5);
    stroke-width: 1.2;
  }
  .disc.cur {
    stroke: #fff;
    stroke-width: 2.4;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .dot {
    fill: #fff;
    stroke: #16181d;
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-family: var(--font-mono);
    font-size: 0.8rem;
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
