<!--
  A framed phase portrait of one function, optionally with a box where the reader types their own.
  Directive use: ::portrait{expr="z^2" w=2 title="…" editable}
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import type { Mode } from '$lib/plane/renderer';

  let {
    expr: expr0 = 'z',
    variable = 'z',
    title = 'Phase portrait',
    subtitle,
    caption,
    x = 0,
    y = 0,
    w = 2,
    aspect = 1.6,
    mode: mode0 = 'enhanced' as Mode,
    editable = false,
    pan = false,
    examples = [] as string[],
    gridStep = 0.25,
    vline,
  }: {
    expr?: string;
    variable?: string;
    title?: string;
    subtitle?: string;
    caption?: string;
    x?: number;
    y?: number;
    w?: number;
    aspect?: number;
    mode?: Mode;
    editable?: boolean;
    pan?: boolean;
    examples?: string[];
    gridStep?: number;
    /** Draw a dashed vertical line at this real part. */
    vline?: number;
  } = $props();

  let expr = $state(expr0);
  let text = $state(expr0);
  let mode: Mode = $state(mode0);
  let view = $state({ x, y, w });
  function reset() {
    expr = expr0;
    text = expr0;
    mode = mode0;
    view = { x, y, w };
  }
</script>

<Widget {title} {subtitle} {caption} onreset={editable ? reset : undefined}>
  {#snippet controls()}
    {#if editable}
      <form class="ctl" onsubmit={(e) => { e.preventDefault(); expr = text; }}>
        <label>f({variable}) = <input bind:value={text} oninput={() => (expr = text)} spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Function to draw" /></label>
      </form>
      {#if examples.length}
        <span class="examples">Try:
          {#each examples as ex (ex)}<button type="button" onclick={() => { text = ex; expr = ex; }}>{ex}</button>{/each}
        </span>
      {/if}
      <label class="ctl">Colouring
        <select bind:value={mode}><option value="phase">phase</option><option value="enhanced">phase and modulus</option><option value="grid">grid</option></select>
      </label>
    {/if}
  {/snippet}
  <PhasePortrait {expr} {variable} bind:view {mode} {aspect} {pan} {gridStep} label="Phase portrait of {expr}">
    {#snippet overlay(plane)}
      {#if vline !== undefined}
        {@const [px] = plane.toPx({ re: vline, im: 0 })}
        <line class="vline" x1={px} x2={px} y1="0" y2={plane.height} />
      {/if}
    {/snippet}
  </PhasePortrait>
</Widget>

<style>
  .vline {
    stroke: #fff;
    stroke-width: 1.5;
    stroke-dasharray: 5 4;
    filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.8));
  }
  .ctl {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--ink-2);
    margin: 0;
  }
  .ctl label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: var(--font-mono);
  }
  input {
    font-family: var(--font-mono);
    font-size: 0.9rem;
    width: min(18rem, 60vw);
    padding: 0.3rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    background: var(--surface);
    color: var(--ink);
  }
  select {
    font: inherit;
    padding: 0.15rem 0.3rem;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: var(--surface);
    color: var(--ink);
  }
  .examples {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.82rem;
    color: var(--mute);
  }
  .examples button {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    padding: 0.1rem 0.45rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
</style>
