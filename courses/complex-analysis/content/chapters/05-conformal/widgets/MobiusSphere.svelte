<!--
  Every rotation of the Riemann sphere is a Möbius map of the plane. Left: a pattern (the phase portrait of
  z) painted on the sphere, turned by the sliders. Right: the same pattern seen in the plane after projection.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import View3D from '$lib/three/View3D.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import { ballMesh, type Scene, type V3 } from '$lib/three/gl3d';
  import { paintedSphere } from '$lib/three/paint';
  import { colour } from '$lib/state/colour.svelte';
  import { fmt } from '$lib/complex/complex';
  import { inverse } from '$lib/complex/mobius';
  import { applyRot, mobiusOfRotation, mulRot, rotation, transpose } from '$lib/three/sphere';

  let ax = $state(0);
  let ay = $state(0);
  let az = $state(0);
  const R = $derived(mulRot(rotation([0, 0, 1], az), mulRot(rotation([0, 1, 0], ay), rotation([1, 0, 0], ax))));
  const M = $derived(mobiusOfRotation(R));
  const Minv = $derived(inverse(M));
  const params = $derived({ a: Minv[0], b: Minv[1], c: Minv[2], d: Minv[3] });
  const version = $derived(`${ax}|${ay}|${az}|${colour.scheme}`);
  // Where the old 0, ∞, ±1 and ±i have gone.
  const marks: [string, V3][] = [['∞', [0, 0, 1]], ['0', [0, 0, -1]], ['1', [1, 0, 0]], ['i', [0, 1, 0]], ['−1', [-1, 0, 0]], ['−i', [0, -1, 0]]];
  const labels = $derived(
    marks.map(([text, q]) => {
      const p = applyRot(R, q);
      return { text, p: p.map((x) => 1.16 * x) as V3, sphere: true };
    }),
  );
  function build(scene: Scene) {
    paintedSphere(scene, { source: 'vec2 f(vec2 z) { return z; }', scheme: colour.scheme, enhanced: true }, (z) => z, transpose(R));
    for (const [, q] of marks) scene.addMesh(ballMesh(applyRot(R, q), 0.03, [0.97, 0.97, 0.97]));
    scene.addTube(Array.from({ length: 161 }, (_, k) => [1.002 * Math.cos((2 * Math.PI * k) / 160), 1.002 * Math.sin((2 * Math.PI * k) / 160), 0] as V3), [0.1, 0.1, 0.12], 0.009);
  }
  // Normalise for display: divide by the coefficient of largest size.
  const shown = $derived.by(() => {
    const k = M.reduce((m, q) => (Math.hypot(q.re, q.im) > Math.hypot(m.re, m.im) ? q : m));
    const n2 = k.re * k.re + k.im * k.im;
    // Multiply by conj(k)/|k|² so that the largest coefficient becomes 1.
    return M.map((q) => fmt({ re: (q.re * k.re + q.im * k.im) / n2, im: (q.im * k.re - q.re * k.im) / n2 }, 2));
  });
</script>

<Widget title="Turning the sphere" subtitle="Turn the sphere with the sliders. The pattern on it is the phase portrait of z. The labels ride along; the dark circle stays at the equator. On the right, the same pattern as seen in the plane." onreset={() => { ax = 0; ay = 0; az = 0; }}>
  {#snippet controls()}
    <label class="rng ui">about x <input type="range" min={-Math.PI} max={Math.PI} step="0.01" bind:value={ax} /></label>
    <label class="rng ui">about y <input type="range" min={-Math.PI} max={Math.PI} step="0.01" bind:value={ay} /></label>
    <label class="rng ui">about the vertical <input type="range" min={-Math.PI} max={Math.PI} step="0.01" bind:value={az} /></label>
  {/snippet}
  <div class="panes">
    <View3D {build} {version} {labels} aspect={1} pitch={0.3} yaw={-1.05} dist={3.8} label="The Riemann sphere carrying a pattern, rotated" />
    <PhasePortrait expr="(a z + b)/(c z + d)" {params} view={{ x: 0, y: 0, w: 2.5 }} aspect={1} label="The rotated pattern seen in the plane" readout={false} />
  </div>
  <p class="read ui">The plane picture is the old pattern moved by w = (az + b)/(cz + d) with (a, b, c, d) ≈ ({shown.join(', ')}).</p>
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
  .rng {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--ink-2);
  }
  .read {
    margin: 0.5rem 0 0 !important;
    font-size: 0.8rem;
    font-family: var(--font-mono);
    color: var(--ink-2);
  }
</style>
