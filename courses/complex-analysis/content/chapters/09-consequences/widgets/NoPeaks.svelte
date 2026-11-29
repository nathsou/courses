<!--
  The landscape of |p(z)| for a polynomial whose zeros the reader drags: pits at the zeros, saddles where
  p′ = 0, and never a peak.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import Landscape from '$lib/three/Landscape.svelte';
  import { c, type C } from '$lib/complex/complex';

  const init = () => [c(-0.9, -0.4), c(0.8, -0.6), c(0.1, 0.9)];
  let zeros: C[] = $state(init());
  const expr = $derived(zeros.map((_, i) => `(z - a${i})`).join(''));
  const params = $derived(Object.fromEntries(zeros.map((z, i) => [`a${i}`, z])));
</script>

<Widget title="Try to make a peak" subtitle="Drag the zeros of the cubic p(z) on the left. Right: the landscape of log |p(z)| over the same square (pits go down to −∞ at the zeros)." onreset={() => (zeros = init())}>
  <div class="panes">
    <PhasePortrait {expr} {params} view={{ x: 0, y: 0, w: 1.6 }} aspect={1} zoom={false} label="Phase portrait of a cubic with draggable zeros">
      {#snippet overlay(plane)}
        {#each zeros as _, i (i)}<Handle {plane} bind:z={zeros[i]!} kind="zero" label="zero {i + 1}" />{/each}
      {/snippet}
    </PhasePortrait>
    <Landscape {expr} {params} domain={[-1.6, 1.6, -1.6, 1.6]} hmax={3} log aspect={1} n={90} label="Landscape of the modulus of the cubic" />
  </div>
</Widget>

<style>
  .panes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    align-items: start;
  }
  @media (max-width: 560px) {
    .panes {
      grid-template-columns: 1fr;
    }
  }
</style>
