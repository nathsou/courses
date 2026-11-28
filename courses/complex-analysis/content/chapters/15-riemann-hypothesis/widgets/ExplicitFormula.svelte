<!--
  Riemann's explicit formula (von Mangoldt's form): the prime-power staircase ψ(x) rebuilt from the first N
  pairs of zeros, ψ(x) ≈ x − Σ 2 Re(x^ρ/ρ) − log 2π − ½ log(1 − x⁻²).
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import { c } from '$lib/complex/complex';
  import { ZEROS } from '$lib/complex/zeros';

  let N = $state(10);
  const X = 40;
  const xs = Array.from({ length: 1601 }, (_, k) => 1.5 + ((X - 1.5) * k) / 1600);
  // ψ(x) = Σ_{p^k ≤ x} log p.
  function psi(x: number): number {
    let s = 0;
    for (let n = 2; n <= x; n++) {
      let m = n;
      let p = 0;
      for (let d = 2; d * d <= m; d++) {
        if (m % d === 0) {
          p = d;
          while (m % d === 0) m /= d;
          break;
        }
      }
      if (p === 0) s += Math.log(n);
      else if (m === 1) s += Math.log(p);
    }
    return s;
  }
  const truth = xs.map((x) => psi(x));
  const approx = $derived(
    xs.map((x) => {
      const lx = Math.log(x);
      let s = x - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / (x * x));
      const r = Math.sqrt(x);
      for (let k = 0; k < N; k++) {
        const g = ZEROS[k]!;
        // x^ρ/ρ with ρ = ½ + iγ:  √x e^{iγ log x} / (½ + iγ)
        const cr = Math.cos(g * lx);
        const sr = Math.sin(g * lx);
        const d = 0.25 + g * g;
        s -= (2 * r * (0.5 * cr + g * sr)) / d;
      }
      return s;
    }),
  );
</script>

<Widget title="The primes from the zeros" subtitle="Blue: ψ(x), which jumps by log p at every prime power pᵏ. Red: Riemann's formula with the first N pairs of zeros. Add zeros." onreset={() => (N = 10)}>
  {#snippet controls()}
    <label class="rng ui">Zeros used N <input type="range" min="0" max={ZEROS.length} step="1" bind:value={N} /> <span class="num">{N}</span></label>
  {/snippet}
  <PlaneSvg view={{ x: X / 2, y: X / 2, w: X / 2 + 2 }} aspect={1.1} real label="The function ψ(x) and its approximation from zeros">
    {#snippet children(plane)}
      <polyline class="truth" points={xs.map((x, k) => plane.toPx(c(x, truth[k]!)).join(',')).join(' ')} />
      <polyline class="approx" points={xs.map((x, k) => plane.toPx(c(x, approx[k]!)).join(',')).join(' ')} />
    {/snippet}
  </PlaneSvg>
  <p class="read ui">Each pair of zeros ½ ± iγ adds one wave √x cos(γ log x − φ)/|ρ|, of size about √x. With {N} pairs the corners at 2, 3, 4, 5, 7, 8, 9, 11, 13, … {N >= 100 ? 'are sharp.' : 'start to appear.'}</p>
</Widget>

<style>
  .truth {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 2;
  }
  .approx {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 1.4;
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
</style>
