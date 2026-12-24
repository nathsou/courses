<!--
  The Riemann surface of √z or log z, drawn over the plane: height is Im √z (or arg z for log), colour the
  phase of the function. A point walks round the origin of the plane below; its lift, straight above it, climbs
  the surface onto the next sheet.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import View3D from '$lib/three/View3D.svelte';
  import { ballMesh, gridMesh, type Scene, type V3 } from '$lib/three/gl3d';
  import { colourOf } from '$lib/plane/colour';
  import { colour } from '$lib/state/colour.svelte';
  import { c, fmt, polar } from '$lib/complex/complex';

  let { kind: kind0 = 'sqrt' as 'sqrt' | 'log' }: { kind?: 'sqrt' | 'log' } = $props();
  let kind = $state(kind0);
  let turn = $state(0); // total angle walked, in turns
  const maxTurns = $derived(kind === 'sqrt' ? 2 : 2);

  const R = 1.4;
  const height = (r: number, th: number) => (kind === 'sqrt' ? Math.sqrt(r) * Math.sin(th / 2) * 0.9 : (th / (2 * Math.PI)) * 0.8);
  const value = (r: number, th: number) => (kind === 'sqrt' ? polar(Math.sqrt(r), th / 2) : c(Math.log(r), th));
  const version = $derived(`${kind}|${turn.toFixed(3)}|${colour.scheme}`);

  const drop = $derived(kind === 'log' ? 0.4 : 0);
  const FLOOR = -1.55;
  const point = (r: number, a: number, h: number): V3 => [r * Math.cos(a), r * Math.sin(a), h];
  const lift = (a: number) => point(1, a, height(1, a) - drop);
  const labels = $derived.by(() => {
    const a = 2 * Math.PI * turn;
    return [
      { p: point(1.2, a, FLOOR + 0.02), text: 'z' },
      { p: point(1.16, a, height(1, a) - drop + 0.13), text: kind === 'sqrt' ? '√z' : 'log z' },
    ];
  });

  // The surface is coloured per pixel from (r, θ), with θ running on over every sheet.
  const SOURCE = {
    sqrt: 'vec2 f(vec2 p) { return sqrt(p.x) * vec2(cos(0.5 * p.y), sin(0.5 * p.y)); }',
    log: 'vec2 f(vec2 p) { return vec2(log(p.x), p.y); }',
  };
  function build(scene: Scene) {
    const t0 = kind === 'sqrt' ? 0 : -1;
    const t1 = 2;
    const mesh = gridMesh(48, 320, (u, v) => {
      const r = 0.004 + u * u * R; // finer steps near 0, where the surface is steepest
      const a = 2 * Math.PI * (t0 + (t1 - t0) * v);
      return { p: point(r, a, height(r, a) - drop), c: [r, a, 0] };
    });
    if (!scene.addPainted(mesh, 'plane', { source: SOURCE[kind], scheme: colour.scheme, enhanced: false })) {
      for (let k = 0; k < mesh.colors.length; k += 3) mesh.colors.set(colourOf(value(mesh.colors[k]!, mesh.colors[k + 1]!), colour.scheme, false), k);
      scene.addMesh(mesh);
    }
    const edge = Array.from({ length: 321 }, (_, k) => {
      const a = 2 * Math.PI * (t0 + ((t1 - t0) * k) / 320);
      return point(R + 0.004, a, height(R, a) - drop);
    });
    scene.addTube(edge, [0.25, 0.25, 0.28], 0.007);
    // The plane below: one circle, however many turns the walker makes.
    const grey: V3 = [0.62, 0.62, 0.65];
    const ring = (r: number) => Array.from({ length: 121 }, (_, k) => point(r, (2 * Math.PI * k) / 120, FLOOR));
    scene.addMesh(gridMesh(64, 2, (u, v) => ({ p: point(Math.max(1e-3, R * v), 2 * Math.PI * u, FLOOR - 0.01), c: [0.86, 0.86, 0.88] })));
    scene.addTube(ring(1), grey, 0.008);
    scene.addMesh(ballMesh([0, 0, FLOOR], 0.03, [0.3, 0.3, 0.33]));
    // The walker, its lift, and the paths of both.
    const ink: V3 = [0.07, 0.07, 0.09];
    const a = 2 * Math.PI * turn;
    const n = 200;
    if (turn > 0) scene.addTube(Array.from({ length: n + 1 }, (_, k) => { const p = lift((a * k) / n); return [p[0], p[1], p[2] + 0.012] as V3; }), ink, 0.016);
    if (turn > 0) scene.addTube(Array.from({ length: n + 1 }, (_, k) => point(1, (Math.min(a, 2 * Math.PI) * k) / n, FLOOR)), ink, 0.014);
    const p = lift(a);
    scene.addTube([[p[0], p[1], FLOOR], p], [0.35, 0.35, 0.4], 0.007, true);
    scene.addMesh(ballMesh(p, 0.06, ink), true, true);
    scene.addMesh(ballMesh([p[0], p[1], FLOOR], 0.05, ink), true, true);
  }
  const th = $derived(2 * Math.PI * turn);
</script>

<Widget title="A Riemann surface" subtitle="Walk the point once round 0 with the slider and follow its lift on the surface, straight above it." onreset={() => (turn = 0)}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Function">
      <button type="button" class:on={kind === 'sqrt'} onclick={() => { kind = 'sqrt'; turn = 0; }}>√z</button>
      <button type="button" class:on={kind === 'log'} onclick={() => { kind = 'log'; turn = 0; }}>log z</button>
    </span>
    <label class="rng ui">Turns walked <input type="range" min="0" max={maxTurns} step="0.005" bind:value={turn} /> <span class="num">{turn.toFixed(2)}</span></label>
  {/snippet}
  <View3D {build} {version} {labels} aspect={1.4} pitch={0.42} dist={5.2} target={[0, 0, -0.3]} label="Riemann surface of {kind === 'sqrt' ? 'the square root' : 'the logarithm'}" />
  <p class="read ui">
    z = e<sup>{(th).toFixed(2)}i</sup> (back at z = 1 after each whole turn) &nbsp;→&nbsp; {kind === 'sqrt' ? '√z' : 'log z'} = {fmt(value(1, th), 3)}
  </p>
</Widget>

<style>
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
  .seg {
    display: inline-flex;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    overflow: hidden;
  }
  .seg button {
    border: 0;
    background: transparent;
    padding: 0.2rem 0.75rem;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    color: var(--ink-2);
    cursor: pointer;
  }
  .seg button.on {
    background: var(--accent);
    color: var(--on-accent);
  }
  .read {
    margin: 0.4rem 0 0 !important;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    color: var(--ink-2);
  }
</style>
