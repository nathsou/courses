<!--
  The analytic landscape: the surface height = |f(z)| (or log |f(z)|) over a rectangle, coloured by the phase of f.
-->
<script lang="ts">
  import View3D from './View3D.svelte';
  import { gridMesh, type Scene } from './gl3d';
  import { fn } from '$lib/cx/js';
  import { colourOf } from '$lib/plane/colour';
  import { colour } from '$lib/state/colour.svelte';
  import type { C } from '$lib/complex/complex';

  let {
    expr,
    params = {},
    domain = [-2, 2, -2, 2] as [number, number, number, number],
    hmax = 4,
    log = false,
    n = 120,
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

  function build(scene: Scene) {
    if (!f) return;
    const [x0, x1, y0, y1] = domain;
    const span = Math.max(x1 - x0, y1 - y0);
    const k = 2.4 / span; // world size about 2.4
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const hs = 1.3 / hmax;
    const mesh = gridMesh(n, n, (u, v) => {
      const z = { re: x0 + (x1 - x0) * u, im: y0 + (y1 - y0) * v };
      const w = f(z, params);
      const r = Math.hypot(w.re, w.im);
      let h = log ? Math.log(r) : r;
      if (!Number.isFinite(h)) h = h > 0 || Number.isNaN(h) ? hmax : -hmax;
      h = Math.max(log ? -hmax : 0, Math.min(hmax, h));
      return { p: [(z.re - cx) * k, (z.im - cy) * k, h * hs], c: colourOf(w, colour.scheme, false) };
    });
    scene.addMesh(mesh);
    // The base rectangle outline.
    const e = 1.2 * ((x1 - x0) / span);
    const g = 1.2 * ((y1 - y0) / span);
    const b = log ? -hmax * hs : 0;
    scene.addLine([[-e, -g, b], [e, -g, b], [e, g, b], [-e, g, b], [-e, -g, b]], [0.55, 0.55, 0.55]);
  }
</script>

<View3D {build} {version} {aspect} {label} {spin} dist={4.4} target={[0, 0, log ? 0 : 0.35]} />
