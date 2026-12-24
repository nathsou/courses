<!--
  The Riemann sphere: the phase portrait of f painted on the sphere by stereographic projection. The north
  pole is ∞. Optionally the plane's unit circle (the equator) and a few circles of latitude are drawn.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import View3D from '$lib/three/View3D.svelte';
  import { ballMesh, gridMesh, type Scene, type V3 } from '$lib/three/gl3d';
  import { paintedSphere } from '$lib/three/paint';
  import { compileGlsl } from '$lib/cx/glsl';
  import { fn } from '$lib/cx/js';
  import { parse } from '$lib/cx/parse';
  import { colourOf } from '$lib/plane/colour';
  import { colour } from '$lib/state/colour.svelte';
  import { fmt, polar, toSphere } from '$lib/complex/complex';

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
  // The projection: a point P of the sphere, the ray from the north pole through it, and the plane it lands on.
  let projection = $state(false);
  let logr = $state(0.7);
  let arg = $state(0.15);
  const z = $derived(polar(2 ** logr, arg));
  const P = $derived(toSphere(z) as V3);
  const FAR = 2.3;
  const version = $derived([expr, colour.scheme, projection, projection ? logr : 0, projection ? arg : 0].join('|'));
  const labels = $derived.by(() => {
    const at = (p: V3, text: string, k = 1.13) => ({ p: p.map((q) => q * k) as V3, text, sphere: true });
    const marks = [at([0, 0, 1], '∞', 1.17), at([0, 0, -1], '0', 1.17), at([1, 0, 0], '1'), at([-1, 0, 0], '−1'), at([0, 1, 0], 'i'), at([0, -1, 0], '−i')];
    if (!projection) return marks;
    return [marks[0]!, { p: [P[0] * 1.1, P[1] * 1.1, P[2] * 1.1 + 0.12] as V3, text: 'P' }, { p: [z.re, z.im, 0.17] as V3, text: 'z' }];
  });
  function build(scene: Scene) {
    if (!f) return;
    const paint = { source: compileGlsl(parse(expr)).source, scheme: colour.scheme, enhanced: true };
    paintedSphere(scene, paint, f);
    const ink: V3 = [0.1, 0.1, 0.12];
    const ring = (r: number, n = 160) => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos((2 * Math.PI * k) / n), r * Math.sin((2 * Math.PI * k) / n), 0] as V3);
    scene.addTube(ring(1.002), ink, 0.009);
    if (!projection) {
      for (const p of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] as V3[]) scene.addMesh(ballMesh(p, 0.026, [0.97, 0.97, 0.97]));
      return;
    }
    const plane = gridMesh(120, 8, (u, v) => {
      const r = 1 + (FAR - 1) * v;
      const p: V3 = [r * Math.cos(2 * Math.PI * u), r * Math.sin(2 * Math.PI * u), 0];
      return { p, c: p };
    });
    if (!scene.addPainted(plane, 'plane', paint)) {
      for (let k = 0; k < plane.positions.length; k += 3) plane.colors.set(colourOf(f({ re: plane.positions[k]!, im: plane.positions[k + 1]! }), colour.scheme, true), k);
      scene.addMesh(plane);
    }
    scene.addTube(ring(FAR), [0.45, 0.45, 0.48], 0.008);
    const land: V3 = [z.re, z.im, 0];
    scene.addTube([[0, 0, 1], P, land], ink, 0.012, true);
    scene.addMesh(ballMesh([0, 0, 1], 0.04, [0.97, 0.97, 0.97]));
    scene.addMesh(ballMesh(P, 0.045, [0.97, 0.97, 0.97]), true, true);
    scene.addMesh(ballMesh(land, 0.045, ink), true, true);
  }
</script>

<Widget {title} {subtitle} {caption}>
  {#snippet controls()}
    {#if examples.length}
      <span class="examples">f(z) =
        {#each examples as ex (ex)}<button type="button" class:on={ex === expr} onclick={() => (expr = ex)}>{ex}</button>{/each}
      </span>
    {/if}
    <label class="ctl ui"><input type="checkbox" bind:checked={projection} /> Show the projection</label>
    {#if projection}
      <label class="ctl ui">|z| <input type="range" min="-3" max="1.15" step="0.01" bind:value={logr} /></label>
      <label class="ctl ui">arg z <input type="range" min={-Math.PI} max={Math.PI} step="0.01" bind:value={arg} /></label>
    {/if}
  {/snippet}
  <View3D {build} {version} {labels} aspect={1.5} pitch={0.35} yaw={-1.05} dist={projection ? 5.6 : 4} label="The Riemann sphere coloured by the phase of {expr}" />
  <p class="note ui">
    {#if projection}The line from the north pole through P meets the plane at z = {fmt(z, 2)}. P and z always have the same colour.
    {:else}Dark circle: the equator, which is the unit circle |z| = 1. Below it, |z| &lt; 1; above it, |z| &gt; 1.{/if}
  </p>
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
  .ctl {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.85rem;
    color: var(--ink-2);
  }
  .note {
    margin: 0.4rem 0 0 !important;
    font-size: 0.8rem;
    color: var(--mute);
  }
</style>
