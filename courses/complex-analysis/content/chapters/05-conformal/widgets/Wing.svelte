<!--
  Ideal flow past a cylinder, carried by the Joukowski map w = ζ + 1/ζ onto flow past a wing.
  Complex potential in the ζ-plane: F(ζ) = U[(ζ − ζ₀)e^{−iα} + a² e^{iα}/(ζ − ζ₀)] + (iΓ/2π) log(ζ − ζ₀),
  with the circle through ζ = 1 (which becomes the sharp trailing edge w = 2).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import Widget from '$lib/components/ui/Widget.svelte';
  import { add, abs, arg, c, conj, div, mul, polar, scale, sub, type C } from '$lib/complex/complex';

  let alpha = $state(0.15);
  let camber = $state(0.12);
  let thick = $state(0.1);
  let gammaRatio = $state(1);
  let show: 'wing' | 'cylinder' = $state('wing');

  const z0 = $derived(c(-thick, camber));
  const a = $derived(abs(sub(c(1), z0)));
  const beta = $derived(-arg(sub(c(1), z0))); // 1 − ζ₀ = a e^{−iβ}
  const gammaKutta = $derived(4 * Math.PI * a * Math.sin(alpha + beta));
  const G = $derived(gammaKutta * gammaRatio);

  const dF = (z: C): C => {
    const d = sub(z, z0);
    const ea = polar(1, -alpha);
    const t1 = ea;
    const t2 = div(scale(polar(1, alpha), a * a), mul(d, d));
    const t3 = div(c(0, G / (2 * Math.PI)), d);
    return add(sub(t1, t2), t3);
  };
  const J = (z: C): C => add(z, div(c(1), z));
  const dJ = (z: C): C => sub(c(1), div(c(1), mul(z, z)));
  /** Velocity of a particle in the ζ-plane, so that its image moves with the flow in the w-plane. */
  const zetaVel = (z: C): C => {
    if (show === 'cylinder') return conj(dF(z));
    const j = dJ(z);
    const vw = conj(div(dF(z), j));
    return div(vw, j);
  };

  let canvas: HTMLCanvasElement;
  let box: HTMLDivElement;
  let reduced = false;
  const W = 4.2;
  let particles: C[] = [];

  function spawn(x = -2.6 - Math.random() * 1.5): C {
    return spawnAt(c(x, (Math.random() * 2 - 1) * 1.6));
  }
  function spawnAt(w: C): C {
    // For the wing, invert the Joukowski map on the outer branch.
    if (show === 'cylinder') return w;
    // ζ = (w + √(w² − 4))/2, choosing the branch with |ζ| large.
    const s = sqrtc(sub(mul(w, w), c(4)));
    const r1 = scale(add(w, s), 0.5);
    const r2 = scale(sub(w, s), 0.5);
    return abs(r1) > abs(r2) ? r1 : r2;
  }
  function sqrtc(z: C): C {
    const r = abs(z);
    const re = Math.sqrt((r + z.re) / 2);
    const im = Math.sign(z.im || 1) * Math.sqrt(Math.max(0, (r - z.re) / 2));
    return c(re, im);
  }
  const toW = (z: C) => (show === 'wing' ? J(z) : z);

  function frame(ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number) {
    const unit = width / (2 * W);
    const px = (w: C): [number, number] => [width / 2 + w.re * unit, height / 2 - w.im * unit];
    const style = getComputedStyle(box);
    ctx.fillStyle = style.getPropertyValue('--surface') || '#fff';
    ctx.globalAlpha = reduced ? 1 : 0.22;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    // Body.
    ctx.beginPath();
    for (let k = 0; k <= 200; k++) {
      const z = add(z0, polar(a, (2 * Math.PI * k) / 200));
      const [x, y] = px(toW(z));
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = style.getPropertyValue('--ink-2') || '#333';
    ctx.fill();
    if (reduced) {
      // Static streamlines instead of moving particles.
      ctx.strokeStyle = style.getPropertyValue('--accent') || '#2448b0';
      ctx.lineWidth = dpr;
      for (let k = 0; k < 28; k++) {
        const y = -1.6 + (3.2 * (k + 0.5)) / 28;
        let z = show === 'cylinder' ? c(-W, y) : spawnAt(c(-W, y));
        ctx.beginPath();
        for (let s = 0; s < 1500; s++) {
          let v = zetaVel(z);
          const sp = abs(v);
          if (sp > 6) v = scale(v, 6 / sp);
          z = add(z, scale(v, 0.006));
          const w = toW(z);
          if (w.re > W + 0.2 || abs(sub(z, z0)) < a * 1.002) break;
          const [x, y2] = px(w);
          if (s) ctx.lineTo(x, y2);
          else ctx.moveTo(x, y2);
        }
        ctx.stroke();
      }
      return;
    }
    // Particles.
    ctx.fillStyle = style.getPropertyValue('--accent') || '#2448b0';
    const dt = 0.012;
    for (let i = 0; i < particles.length; i++) {
      let z = particles[i]!;
      const steps = reduced ? 0 : 2;
      for (let s = 0; s < steps; s++) {
        let v = zetaVel(z);
        const sp = abs(v);
        if (sp > 6) v = scale(v, 6 / sp);
        z = add(z, scale(v, dt));
      }
      const w = toW(z);
      if (w.re > W + 0.2 || abs(sub(z, z0)) < a * 1.002 || !Number.isFinite(w.re) || Math.abs(w.im) > 3) z = spawn(-W - Math.random() * 0.5);
      particles[i] = z;
      const [x, y] = px(toW(z));
      ctx.fillRect(x - dpr, y - dpr, 2 * dpr, 2 * dpr);
    }
  }

  onMount(() => {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver((es) => (visible = es.some((e) => e.isIntersecting)));
    io.observe(box);
    const reset = () => (particles = Array.from({ length: 900 }, () => spawn(-W + Math.random() * 2 * W)));
    reset();
    let lastShow = show;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      if (lastShow !== show) {
        lastShow = show;
        reset();
      }
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(box.clientWidth * dpr);
      const h = Math.round((box.clientWidth / 1.8) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      frame(ctx, w, h, dpr);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  });
</script>

<Widget title="Flow past a wing" subtitle="Ideal flow round a cylinder, carried onto a wing by the Joukowski map. Turn up the circulation until the flow leaves the sharp trailing edge smoothly." onreset={() => { alpha = 0.15; camber = 0.12; thick = 0.1; gammaRatio = 1; }}>
  {#snippet controls()}
    <span class="seg ui" role="radiogroup" aria-label="Plane">
      <button type="button" class:on={show === 'cylinder'} onclick={() => (show = 'cylinder')}>ζ-plane: cylinder</button>
      <button type="button" class:on={show === 'wing'} onclick={() => (show = 'wing')}>w = ζ + 1/ζ: wing</button>
    </span>
    <label class="rng ui">Angle of attack <input type="range" min="-0.2" max="0.4" step="0.01" bind:value={alpha} /> <span class="num">{((alpha * 180) / Math.PI).toFixed(0)}°</span></label>
    <label class="rng ui">Camber <input type="range" min="0" max="0.3" step="0.01" bind:value={camber} /></label>
    <label class="rng ui">Thickness <input type="range" min="0.02" max="0.25" step="0.01" bind:value={thick} /></label>
    <label class="rng ui">Circulation <input type="range" min="0" max="1.5" step="0.01" bind:value={gammaRatio} /> <span class="num">{gammaRatio === 1 ? 'Kutta' : `${(gammaRatio * 100).toFixed(0)}%`}</span></label>
  {/snippet}
  <div class="box" bind:this={box}><canvas bind:this={canvas} aria-label="Particles following the flow past a {show === 'wing' ? 'wing' : 'cylinder'}"></canvas></div>
  <p class="note ui">With the Kutta circulation the rear stagnation point sits exactly on the trailing edge. With less, the flow whips round the sharp edge at infinite speed, which a real fluid cannot do.</p>
</Widget>

<style>
  .box {
    width: 100%;
    aspect-ratio: 1.8;
    border: 1px solid var(--rule);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }
  canvas {
    width: 100%;
    height: 100%;
    display: block;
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
    min-width: 2.5rem;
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
    font-size: 0.8rem;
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
