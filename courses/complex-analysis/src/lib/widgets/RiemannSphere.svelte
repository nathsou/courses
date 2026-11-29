<!--
  The Riemann sphere: the phase portrait of f painted on the sphere by stereographic projection. The north
  pole is ∞. Optionally the plane's unit circle (the equator) and a few circles of latitude are drawn.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import View3D from '$lib/three/View3D.svelte';
  import { gridMesh, type Scene } from '$lib/three/gl3d';
  import { fn } from '$lib/cx/js';
  import { colourOf } from '$lib/plane/colour';
  import { colour } from '$lib/state/colour.svelte';
  import { fromSphere } from '$lib/complex/complex';

  let {
    expr: expr0 = 'z',
    title = 'The Riemann sphere',
    subtitle = 'The phase portrait wrapped onto a sphere. The bottom point is 0, the top point is ∞. Drag to turn it.',
    caption,
    examples = [] as string[],
  }: { expr?: string; title?: string; subtitle?: string; caption?: string; examples?: string[] } = $props();

  let expr = $state(expr0);
  const f = $derived.by(() => {
    try {
      return fn(expr);
    } catch {
      return null;
    }
  });
  const version = $derived(expr + colour.scheme);
  function build(scene: Scene) {
    if (!f) return;
    const mesh = gridMesh(160, 100, (u, v) => {
      const th = 2 * Math.PI * u;
      const ph = Math.PI * v; // 0 = south pole (z = 0), π = north pole (∞)
      const p: [number, number, number] = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), -Math.cos(ph)];
      const z = fromSphere(p);
      const w = Number.isFinite(z.re) ? f(z) : f({ re: 1e7, im: 0 });
      return { p, c: colourOf(w, colour.scheme, true) };
    });
    scene.addMesh(mesh, true);
    const eq = Array.from({ length: 129 }, (_, k) => [1.003 * Math.cos((2 * Math.PI * k) / 128), 1.003 * Math.sin((2 * Math.PI * k) / 128), 0] as [number, number, number]);
    scene.addLine(eq, [0.1, 0.1, 0.1]);
    scene.addLine([[0, 0, -1.6], [0, 0, 1.6]], [0.5, 0.5, 0.5]);
  }
</script>

<Widget {title} {subtitle} {caption}>
  {#snippet controls()}
    {#if examples.length}
      <span class="examples">f(z) =
        {#each examples as ex (ex)}<button type="button" class:on={ex === expr} onclick={() => (expr = ex)}>{ex}</button>{/each}
      </span>
    {/if}
  {/snippet}
  <View3D {build} {version} aspect={1.5} pitch={0.25} dist={4} label="The Riemann sphere coloured by the phase of {expr}" />
  <p class="note ui">Dark circle: the equator, which is the unit circle |z| = 1. Below it, |z| &lt; 1; above it, |z| &gt; 1.</p>
</Widget>

<style>
  .examples {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.85rem;
    font-family: var(--font-mono);
    color: var(--ink-2);
  }
  .examples button {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    padding: 0.1rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
  .examples button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
  .note {
    margin: 0.4rem 0 0 !important;
    font-size: 0.8rem;
    color: var(--mute);
  }
</style>
