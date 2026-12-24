<!--
  The analytic landscape: the surface height = |f(z)| (or log |f(z)|) over a rectangle, coloured by the phase of f.
-->
<script lang="ts">
  import View3D from './View3D.svelte';
  import { gridMesh, type Scene, type V3 } from './gl3d';
  import { fn } from '$lib/cx/js';
  import { parse } from '$lib/cx/parse';
  import { compileGlsl } from '$lib/cx/glsl';
  import { colourOf } from '$lib/plane/colour';
  import { colour } from '$lib/state/colour.svelte';
  import type { C } from '$lib/complex/complex';

  let {
    expr,
    params = {},
    domain = [-2, 2, -2, 2] as [number, number, number, number],
    hmax = 4,
    log = false,
    n = 240,
    aspect = 1.4,
    label = 'Analytic landscape',
    spin = false,
  }: {
    expr: string;
    params?: Record<string, C>;
    domain?: [number, number, number, number];
    /** Heights are clipped at this value (in units of |f|, or of log |f|). */
    hmax?: number;
    log?: boolean;
    n?: number;
    aspect?: number;
    label?: string;
    spin?: boolean;
  } = $props();

  const f = $derived.by(() => {
    try {
      return fn(expr, { params: Object.keys(params) });
    } catch {
      return null;
    }
  });
  const version = $derived([expr, JSON.stringify(params), colour.scheme, hmax, log, domain.join()].join('|'));

  const box = $derived.by(() => {
    const [x0, x1, y0, y1] = domain;
    const span = Math.max(x1 - x0, y1 - y0);
    return { k: 2.4 / span, hs: 1.3 / hmax, ex: 1.2 * ((x1 - x0) / span), ey: 1.2 * ((y1 - y0) / span), b: log ? -1.3 : 0 };
  });
  const labels = $derived([
    { p: [0, box.ey + 0.16, box.b] as V3, alt: [0, -box.ey - 0.16, box.b] as V3, text: 'Re z' },
    { p: [box.ex + 0.2, 0, box.b] as V3, alt: [-box.ex - 0.2, 0, box.b] as V3, text: 'Im z' },
  ]);

  function build(scene: Scene) {
    if (!f) return;
    const [x0, x1, y0, y1] = domain;
    const { k, hs, ex, ey, b } = box;
    const names = Object.keys(params);
    const ok = scene.addLandscape({ source: compileGlsl(parse(expr, { params: names }), 'z', names).source, params, scheme: colour.scheme, enhanced: false, domain, hmax, log, k, hs, n });
    if (!ok) {
      // The shader did not compile on this machine: a coarser surface, coloured at its vertices.
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      scene.addMesh(
        gridMesh(120, 120, (u, v) => {
          const z = { re: x0 + (x1 - x0) * u, im: y0 + (y1 - y0) * v };
          const w = f(z, params);
          const r = Math.hypot(w.re, w.im);
          let h = log ? Math.log(r) : r;
          if (!Number.isFinite(h)) h = h > 0 || Number.isNaN(h) ? hmax : -hmax;
          h = Math.max(log ? -hmax : 0, Math.min(hmax, h));
          return { p: [(z.re - cx) * k, (z.im - cy) * k, h * hs], c: colourOf(w, colour.scheme, false) };
        }),
      );
    }
    // The base: its outline, and the axes where they cross it.
    const grey: [number, number, number] = [0.55, 0.55, 0.57];
    scene.addTube([[-ex, -ey, b], [ex, -ey, b], [ex, ey, b], [-ex, ey, b], [-ex, -ey, b]], grey, 0.006);
    if (log) {
      const ox = -((x0 + x1) / 2) * k;
      const oy = -((y0 + y1) / 2) * k;
      if (Math.abs(oy) < ey) scene.addTube([[-ex, oy, b], [ex, oy, b]], grey, 0.004);
      if (Math.abs(ox) < ex) scene.addTube([[ox, -ey, b], [ox, ey, b]], grey, 0.004);
    }
  }
</script>

<View3D {build} {version} {aspect} {label} {spin} {labels} dist={4.4} target={[0, 0, log ? 0 : 0.35]} />
