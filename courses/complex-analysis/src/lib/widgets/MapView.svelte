<!--
  The mapping picture: a grid (and optional extra curves) in the z-plane on the left, and its image under f
  on the right. A draggable point in the z-plane shows where it lands. Lines are mapped point by point
  (densely sampled) so curved images are drawn faithfully.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { pathOf } from '$lib/plane/plane';
  import { fn } from '$lib/cx/js';
  import { c, fmt, type C } from '$lib/complex/complex';

  let {
    expr: expr0 = 'z^2',
    title = 'Mapping picture',
    subtitle,
    caption,
    /** Domain grid: [xmin, xmax, ymin, ymax]. */
    domain = [-1, 1, -1, 1] as [number, number, number, number],
    lines = 8,
    /** Views (centre x, y and half-width) of the two panes. */
    left = [0, 0, 1.6] as [number, number, number],
    right = [0, 0, 1.6] as [number, number, number],
    polar = false,
    editable = false,
    examples = [] as string[],
    point = [0.5, 0.3] as [number, number],
  }: {
    expr?: string;
    title?: string;
    subtitle?: string;
    caption?: string;
    domain?: [number, number, number, number];
    lines?: number;
    left?: [number, number, number];
    right?: [number, number, number];
    /** Draw circles and rays instead of horizontal and vertical lines. */
    polar?: boolean;
    editable?: boolean;
    examples?: string[];
    point?: [number, number];
  } = $props();

  let expr = $state(expr0);
  let text = $state(expr0);
  let z: C = $state(c(point[0], point[1]));
  const f = $derived.by(() => {
    try {
      return fn(expr);
    } catch {
      return null;
    }
  });

  const [x0, x1, y0, y1] = domain;
  const S = 120;
  // Families of curves in the domain: "h" (horizontal / circles) and "v" (vertical / rays).
  const families = $derived.by(() => {
    const h: C[][] = [];
    const v: C[][] = [];
    for (let k = 0; k <= lines; k++) {
      if (polar) {
        const r = x0 + ((x1 - x0) * k) / lines;
        if (r > 0) h.push(Array.from({ length: S * 2 + 1 }, (_, j) => c(r * Math.cos(y0 + ((y1 - y0) * j) / (2 * S)), r * Math.sin(y0 + ((y1 - y0) * j) / (2 * S)))));
        const t = y0 + ((y1 - y0) * k) / lines;
        v.push(Array.from({ length: S + 1 }, (_, j) => c((x0 + ((x1 - x0) * j) / S) * Math.cos(t), (x0 + ((x1 - x0) * j) / S) * Math.sin(t))));
      } else {
        const y = y0 + ((y1 - y0) * k) / lines;
        h.push(Array.from({ length: S + 1 }, (_, j) => c(x0 + ((x1 - x0) * j) / S, y)));
        const x = x0 + ((x1 - x0) * k) / lines;
        v.push(Array.from({ length: S + 1 }, (_, j) => c(x, y0 + ((y1 - y0) * j) / S)));
      }
    }
    return { h, v };
  });
  const image = $derived.by(() => {
    if (!f) return { h: [], v: [] };
    const map = (pts: C[]) => pts.map((p) => f(p));
    return { h: families.h.map(map), v: families.v.map(map) };
  });
  const fz = $derived(f ? f(z) : c(NaN));
  function reset() {
    expr = expr0;
    text = expr0;
    z = c(point[0], point[1]);
  }
</script>

<Widget {title} {subtitle} {caption} onreset={reset}>
  {#snippet controls()}
    {#if editable}
      <form class="ctl" onsubmit={(e) => { e.preventDefault(); expr = text; }}>
        <label>f(z) = <input bind:value={text} oninput={() => (expr = text)} spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Function" /></label>
      </form>
      {#if examples.length}
        <span class="examples">Try:
          {#each examples as ex (ex)}<button type="button" onclick={() => { text = ex; expr = ex; }}>{ex}</button>{/each}
        </span>
      {/if}
    {/if}
  {/snippet}
  <div class="panes">
    <div class="pane">
      <p class="pane-title ui">z-plane</p>
      <PlaneSvg view={{ x: left[0], y: left[1], w: left[2] }} aspect={1} label="The domain grid in the z-plane">
        {#snippet children(plane)}
          {#each families.h as pts, i (i)}<path class="fam h" d={pathOf(plane, pts)} />{/each}
          {#each families.v as pts, i (i)}<path class="fam v" d={pathOf(plane, pts)} />{/each}
          <Handle {plane} bind:z label="point z" kind="handle" text="z" />
        {/snippet}
      </PlaneSvg>
    </div>
    <div class="pane">
      <p class="pane-title ui">w-plane: w = f(z)</p>
      <PlaneSvg view={{ x: right[0], y: right[1], w: right[2] }} aspect={1} label="The image of the grid under f">
        {#snippet children(plane)}
          {#each image.h as pts, i (i)}<path class="fam h" d={pathOf(plane, pts)} />{/each}
          {#each image.v as pts, i (i)}<path class="fam v" d={pathOf(plane, pts)} />{/each}
          {#if Number.isFinite(fz.re)}
            {@const [px, py] = plane.toPx(fz)}
            <circle class="img" cx={px} cy={py} r="6" />
            <text class="lbl" x={px + 9} y={py - 8}>f(z)</text>
          {/if}
        {/snippet}
      </PlaneSvg>
    </div>
  </div>
  <p class="read ui">z = {fmt(z, 2)} &nbsp;→&nbsp; f(z) = {fmt(fz, 2)}</p>
</Widget>

<style>
  .panes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  @media (max-width: 560px) {
    .panes {
      grid-template-columns: 1fr;
    }
  }
  .pane-title {
    margin: 0 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .fam {
    fill: none;
    stroke-width: 1.3;
  }
  .fam.h {
    stroke: var(--series-1);
  }
  .fam.v {
    stroke: var(--series-2);
  }
  .img {
    fill: var(--surface);
    stroke: var(--fg);
    stroke-width: 2;
  }
  .lbl {
    font: 600 12px var(--font-mono);
    fill: var(--fg);
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    color: var(--ink-2);
  }
  .ctl {
    margin: 0;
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
    width: min(14rem, 55vw);
    padding: 0.3rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 5px;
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
