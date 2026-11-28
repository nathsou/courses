<!--
  One function, three pictures: the phase portrait, the grid of level lines of Re f and Im f, and the
  analytic landscape |f|. The reader types the function once.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import Landscape from '$lib/three/Landscape.svelte';

  let {
    expr: expr0 = '(z^2 - 1)/(z^2 + 1)',
    examples = [] as string[],
    w = 2,
    hmax = 3,
  }: { expr?: string; examples?: string[]; w?: number; hmax?: number } = $props();

  let expr = $state(expr0);
  let text = $state(expr0);
  let lens: 'phase' | 'grid' | 'landscape' = $state('phase');
  let view = $state({ x: 0, y: 0, w });
  const LENSES = [
    ['phase', 'Phase portrait'],
    ['grid', 'Level lines'],
    ['landscape', 'Landscape'],
  ] as const;
</script>

<Widget title="One function, three pictures" subtitle="Type a function, then switch between the lenses. They all show the same f." onreset={() => { expr = expr0; text = expr0; view = { x: 0, y: 0, w }; }}>
  {#snippet controls()}
    <form class="ctl" onsubmit={(e) => { e.preventDefault(); expr = text; }}>
      <label>f(z) = <input bind:value={text} spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Function" /></label>
      <button type="submit" class="pill">Draw</button>
    </form>
    {#if examples.length}
      <span class="examples">
        {#each examples as ex (ex)}<button type="button" class="pill mono" onclick={() => { text = ex; expr = ex; }}>{ex}</button>{/each}
      </span>
    {/if}
  {/snippet}
  <div class="seg ui" role="tablist" aria-label="Lens">
    {#each LENSES as [id, name] (id)}
      <button type="button" role="tab" aria-selected={lens === id} class:on={lens === id} onclick={() => (lens = id)}>{name}</button>
    {/each}
  </div>
  {#if lens === 'landscape'}
    <Landscape {expr} domain={[view.x - view.w, view.x + view.w, view.y - view.w / 1.4, view.y + view.w / 1.4]} {hmax} label="Landscape of |{expr}|" />
    <p class="note ui">Height: |f(z)|, cut off at {hmax}. Colour: the phase of f(z). Drag to turn.</p>
  {:else}
    <PhasePortrait {expr} bind:view mode={lens === 'grid' ? 'grid' : 'enhanced'} gridStep={0.25} label="{lens === 'grid' ? 'Level lines' : 'Phase portrait'} of {expr}" />
    <p class="note ui">
      {#if lens === 'grid'}Black lines: where Re f or Im f is a multiple of 1/4. Each little square of the w-plane is pulled back to one curvilinear square here.{:else}Colour: the phase of f(z). Brightness steps: each doubling of |f(z)|.{/if}
    </p>
  {/if}
</Widget>

<style>
  .ctl {
    margin: 0;
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
  }
  .ctl label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: var(--font-mono);
    font-size: 0.85rem;
  }
  input {
    font-family: var(--font-mono);
    font-size: 0.9rem;
    width: min(14rem, 50vw);
    padding: 0.3rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    background: var(--surface);
    color: var(--ink);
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
  .mono {
    font-family: var(--font-mono);
  }
  .examples {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .seg {
    display: inline-flex;
    margin-bottom: 0.6rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    overflow: hidden;
  }
  .seg button {
    border: 0;
    background: transparent;
    padding: 0.25rem 0.8rem;
    font-size: 0.82rem;
    color: var(--ink-2);
    cursor: pointer;
  }
  .seg button.on {
    background: var(--accent);
    color: var(--on-accent);
  }
  .note {
    margin: 0.4rem 0 0 !important;
    font-size: 0.8rem;
    color: var(--mute);
  }
</style>
