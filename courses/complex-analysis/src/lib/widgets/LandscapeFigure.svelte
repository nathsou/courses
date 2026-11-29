<!-- A framed analytic landscape, optionally with a field to type the function. -->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import Landscape from '$lib/three/Landscape.svelte';

  let {
    expr: expr0 = 'z^2',
    title = 'The analytic landscape',
    subtitle = 'Height is |f(z)|, colour is the phase of f(z). Drag to turn it.',
    caption,
    domain = [-2, 2, -2, 2] as [number, number, number, number],
    hmax = 4,
    log = false,
    editable = false,
    examples = [] as string[],
  }: {
    expr?: string;
    title?: string;
    subtitle?: string;
    caption?: string;
    domain?: [number, number, number, number];
    hmax?: number;
    log?: boolean;
    editable?: boolean;
    examples?: string[];
  } = $props();
  let expr = $state(expr0);
  let text = $state(expr0);
</script>

<Widget {title} {subtitle} {caption} onreset={editable ? () => { expr = expr0; text = expr0; } : undefined}>
  {#snippet controls()}
    {#if editable}
      <form class="ctl" onsubmit={(e) => { e.preventDefault(); expr = text; }}>
        <label>f(z) = <input bind:value={text} spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Function" /></label>
        <button type="submit">Draw</button>
      </form>
      {#if examples.length}
        <span class="examples">Try:
          {#each examples as ex (ex)}<button type="button" onclick={() => { text = ex; expr = ex; }}>{ex}</button>{/each}
        </span>
      {/if}
    {/if}
  {/snippet}
  <Landscape {expr} {domain} {hmax} {log} label="Landscape of |{expr}|" />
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
  .ctl button,
  .examples button {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    padding: 0.15rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
  .examples {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.82rem;
    color: var(--mute);
  }
</style>
