<!--
  The microscope: a tiny grid and circle around z₀ and their images under f, magnified. For a holomorphic f
  the image is a rotated, scaled copy (circles stay circles); otherwise circles become ellipses.
-->
<script lang="ts">
  import Widget from '$lib/components/ui/Widget.svelte';
  import PlaneSvg from '$lib/plane/PlaneSvg.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import { pathOf } from '$lib/plane/plane';
  import { fn } from '$lib/cx/js';
  import { add, c, fmt, sub, type C } from '$lib/complex/complex';

  const FUNS = ['z^2', 'exp(z)', '1/z', 'conj(z)', 'z re(z)', 'abs(z)^2', 'z^3 - z'];
  let expr = $state('z^2');
  let z0: C = $state(c(0.6, 0.4));
  let logEps = $state(-0.7);
  const eps = $derived(Math.pow(10, logEps));
  const f = $derived(fn(expr));

  const grid = $derived.by(() => {
    const lines: C[][] = [];
    const k = 4;
    for (let i = -k; i <= k; i++) {
      lines.push(Array.from({ length: 41 }, (_, j) => add(z0, c((i / k) * eps, (-1 + j / 20) * eps))));
      lines.push(Array.from({ length: 41 }, (_, j) => add(z0, c((-1 + j / 20) * eps, (i / k) * eps))));
    }
    return lines;
  });
  const circle = $derived(Array.from({ length: 121 }, (_, j) => add(z0, c(0.8 * eps * Math.cos((2 * Math.PI * j) / 120), 0.8 * eps * Math.sin((2 * Math.PI * j) / 120)))));
  const w0 = $derived(f(z0));
  const imgGrid = $derived(grid.map((l) => l.map((p) => f(p))));
  const imgCircle = $derived(circle.map((p) => f(p)));
  // Jacobian by central differences.
  const J = $derived.by(() => {
    const h = 1e-6;
    const fx = sub(f(add(z0, c(h))), f(sub(z0, c(h))));
    const fy = sub(f(add(z0, c(0, h))), f(sub(z0, c(0, h))));
    return { ux: fx.re / (2 * h), vx: fx.im / (2 * h), uy: fy.re / (2 * h), vy: fy.im / (2 * h) };
  });
  const scale = $derived(Math.max(Math.hypot(J.ux, J.vx), Math.hypot(J.uy, J.vy), 1e-3));
  const right = $derived({ x: w0.re, y: w0.im, w: 1.5 * eps * scale });
  const cr1 = $derived(J.ux - J.vy);
  const cr2 = $derived(J.uy + J.vx);
  const holo = $derived(Math.abs(cr1) + Math.abs(cr2) < 1e-4 * Math.max(1, scale));
  const n = (x: number) => (Math.abs(x) < 5e-5 ? '0' : x.toFixed(3).replace('-', '−'));
</script>

<Widget title="The microscope" subtitle="Drag z₀ and zoom in. Left: a tiny grid and circle around z₀. Right: their images under f, magnified." onreset={() => { z0 = c(0.6, 0.4); logEps = -0.7; expr = 'z^2'; }}>
  {#snippet controls()}
    <span class="funs">f(z) =
      {#each FUNS as e (e)}<button type="button" class:on={e === expr} onclick={() => (expr = e)}>{e}</button>{/each}
    </span>
    <label class="rng ui">Zoom <input type="range" min="-3" max="-0.2" step="0.01" bind:value={logEps} /> <span class="num">ε = {eps.toPrecision(2)}</span></label>
  {/snippet}
  <div class="panes">
    <div>
      <p class="pt ui">z-plane (drag z₀)</p>
      <PlaneSvg view={{ x: 0, y: 0, w: 1.5 }} aspect={1} label="The point z₀ and a small grid around it">
        {#snippet children(plane)}
          {#each grid as l, i (i)}<path class="g" d={pathOf(plane, l)} />{/each}
          <path class="circ" d={pathOf(plane, circle)} />
          {@const [x, y] = plane.toPx(z0)}
          <rect class="box" x={x - Math.max(eps / plane.unit, 6)} y={y - Math.max(eps / plane.unit, 6)} width={2 * Math.max(eps / plane.unit, 6)} height={2 * Math.max(eps / plane.unit, 6)} />
          <Handle {plane} bind:z={z0} label="z₀" text="z₀" kind="small" />
        {/snippet}
      </PlaneSvg>
    </div>
    <div>
      <p class="pt ui">image near f(z₀), magnified</p>
      <PlaneSvg view={right} aspect={1} grid={false} label="The image of the small grid and circle">
        {#snippet children(plane)}
          {#each imgGrid as l, i (i)}<path class="g" d={pathOf(plane, l)} />{/each}
          <path class="circ" d={pathOf(plane, imgCircle)} />
        {/snippet}
      </PlaneSvg>
    </div>
  </div>
  <div class="facts ui">
    <span>Jacobian at z₀: <span class="m">[ {n(J.ux)} {n(J.uy)} ; {n(J.vx)} {n(J.vy)} ]</span></span>
    <span>u<sub>x</sub> − v<sub>y</sub> = <span class="m">{n(cr1)}</span>, u<sub>y</sub> + v<sub>x</sub> = <span class="m">{n(cr2)}</span></span>
    <span class="verdict" class:ok={holo}>{holo ? `Cauchy–Riemann hold: rotate-and-scale by f′(z₀) = ${fmt(c(J.ux, J.vx), 3)}` : 'Cauchy–Riemann fail: circles become ellipses'}</span>
  </div>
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
  .pt {
    margin: 0 0 0.3rem !important;
    font-size: 0.78rem;
    color: var(--mute);
  }
  .g {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 1;
  }
  .circ {
    fill: none;
    stroke: var(--series-2);
    stroke-width: 2;
  }
  .box {
    fill: none;
    stroke: var(--series-2);
    stroke-dasharray: 2 2;
  }
  .facts {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    margin-top: 0.6rem;
    font-size: 0.84rem;
    color: var(--ink-2);
  }
  .m {
    font-family: var(--font-mono);
  }
  .verdict {
    font-weight: 600;
    color: var(--bad);
  }
  .verdict.ok {
    color: var(--ok);
  }
  .funs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    color: var(--ink-2);
  }
  .funs button {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    padding: 0.1rem 0.5rem;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
  }
  .funs button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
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
</style>
