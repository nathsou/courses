<!--
  The Riemann surface of √z or log z, drawn over the plane: height is Im √z (or arg z for log), colour the
  phase of the function. A point walks round the origin; its lift climbs the surface onto the next sheet.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import View3D from '$lib/three/View3D.svelte';
  import { gridMesh, type Scene } from '$lib/three/gl3d';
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

  function build(scene: Scene) {
    const t0 = kind === 'sqrt' ? 0 : -1;
    const t1 = kind === 'sqrt' ? 2 : 2;
    const mesh = gridMesh(36, 260, (u, v) => {
      const r = 0.02 + u * R;
      const th = 2 * Math.PI * (t0 + (t1 - t0) * v);
      return { p: [r * Math.cos(th), r * Math.sin(th), height(r, th) - (kind === 'log' ? 0.4 : 0)], c: colourOf(value(r, th), colour.scheme, false) };
    });
    scene.addMesh(mesh);
    // The walker's lift.
    const r = 1;
    const n = 200;
    const pts = Array.from({ length: n + 1 }, (_, k) => {
      const th = 2 * Math.PI * turn * (k / n);
      return [r * Math.cos(th), r * Math.sin(th), height(r, th) - (kind === 'log' ? 0.4 : 0) + 0.02] as [number, number, number];
    });
    scene.addLine(pts, [0.05, 0.05, 0.05]);
    const th = 2 * Math.PI * turn;
    const p: [number, number, number] = [r * Math.cos(th), r * Math.sin(th), height(r, th) - (kind === 'log' ? 0.4 : 0)];
    const ball = gridMesh(16, 12, (a, b) => {
      const t = 2 * Math.PI * a;
      const f = Math.PI * b;
      const rr = 0.06;
      return { p: [p[0] + rr * Math.sin(f) * Math.cos(t), p[1] + rr * Math.sin(f) * Math.sin(t), p[2] + rr * Math.cos(f)], c: [0.08, 0.08, 0.1] };
    });
    scene.addMesh(ball, false);
  }
  const th = $derived(2 * Math.PI * turn);
</script>

<Widget title="A Riemann surface" subtitle="Walk the point once round 0 with the slider and follow its lift on the surface." onreset={() => (turn = 0)}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Function">
      <button type="button" class:on={kind === 'sqrt'} onclick={() => { kind = 'sqrt'; turn = 0; }}>√z</button>
      <button type="button" class:on={kind === 'log'} onclick={() => { kind = 'log'; turn = 0; }}>log z</button>
    </span>
    <label class="rng ui">Turns walked <input type="range" min="0" max={maxTurns} step="0.005" bind:value={turn} /> <span class="num">{turn.toFixed(2)}</span></label>
  {/snippet}
  <View3D {build} {version} aspect={1.5} pitch={0.45} dist={4.2} label="Riemann surface of {kind === 'sqrt' ? 'the square root' : 'the logarithm'}" />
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
