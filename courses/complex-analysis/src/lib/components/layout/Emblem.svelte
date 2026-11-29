<!-- A chapter's emblem: a small, still phase portrait of its signature function. -->
<script lang="ts">
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  /** `expr` may end in "@ x, y, w" to set the view (centre and half-width). */
  let { expr, label }: { expr: string; label: string } = $props();
  const parts = $derived(expr.split('@'));
  const fn = $derived(parts[0]!.trim());
  const view = $derived.by(() => {
    const [x = 0, y = 0, w = 1.6] = (parts[1] ?? '').split(',').map(Number).filter((n) => Number.isFinite(n));
    return parts[1] ? { x, y, w } : { x: 0, y: 0, w: 1.6 };
  });
</script>

<div class="emblem">
  {#key expr}
    <PhasePortrait expr={fn} {view} aspect={1} zoom={false} readout={false} axes={false} {label} class="emblem-portrait" />
  {/key}
</div>

<style>
  .emblem {
    width: 9rem;
    border-radius: 50%;
    overflow: hidden;
    box-shadow: 0 0 0 1px var(--rule);
  }
  .emblem :global(.key) {
    display: none;
  }
  .emblem :global(.portrait) {
    border-radius: 50%;
  }
</style>
