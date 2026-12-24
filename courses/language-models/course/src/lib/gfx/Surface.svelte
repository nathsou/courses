<!--
  A small 3D view of a function of two variables with a path on it (surface3d.ts). It is a second picture of what the
  caller shows elsewhere as a map, so it is hidden from assistive technology and simply left out without WebGL2.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { Surface3D, type SurfaceData } from './surface3d';
  import { colormapLUT } from './colormap';
  import { theme } from '$lib/state/theme.svelte';

  let { surface, path, caption }: { surface: SurfaceData; path: [number, number][]; caption: string } = $props();

  let host: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let view = $state<Surface3D | null>(null);
  let failed = $state(false);
  let width = $state(0);
  let height = $state(0);
  let raf = 0;
  let style: Parameters<Surface3D['render']>[2] | null = null;
  let drag: { x: number; y: number } | null = null;

  function rgb(css: string): [number, number, number] {
    const probe = document.createElement('span');
    probe.style.color = css;
    host.appendChild(probe);
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) ?? ['0', '0', '0'];
    probe.remove();
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  function draw() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (view && style) view.render(width, height, style);
      });
  }

  onMount(() => {
    view = Surface3D.create(canvas);
    failed = !view;
    return () => {
      cancelAnimationFrame(raf);
      view?.destroy();
    };
  });
  $effect(() => {
    void theme.resolved;
    style = { lut: colormapLUT('sequential', theme.resolved), path: rgb('var(--series-2)'), start: rgb('var(--ink)'), rim: rgb('var(--chart-surface)') };
    draw();
  });
  $effect(() => {
    view?.setSurface(surface);
    draw();
  });
  $effect(() => {
    void surface;
    view?.setPath(path);
    draw();
  });
  $effect(() => {
    void [width, height];
    draw();
  });

  function move(e: PointerEvent) {
    if (!drag || !view) return;
    view.yaw -= (e.clientX - drag.x) * 0.009;
    view.pitch = Math.max(0.12, Math.min(1.45, view.pitch + (e.clientY - drag.y) * 0.007));
    drag = { x: e.clientX, y: e.clientY };
    draw();
  }
</script>

<figure class:failed aria-hidden="true">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="stage"
    bind:this={host}
    bind:clientWidth={width}
    bind:clientHeight={height}
    onpointerdown={(e) => {
      drag = { x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onpointermove={move}
    onpointerup={() => (drag = null)}
    onpointercancel={() => (drag = null)}
  >
    <canvas bind:this={canvas}></canvas>
  </div>
  <figcaption>{caption}</figcaption>
</figure>

<style>
  figure {
    margin: 0 0 0.9rem;
  }
  .failed {
    display: none;
  }
  .stage {
    position: relative;
    aspect-ratio: 4 / 3;
    max-width: 26rem;
    cursor: grab;
    /* vertical swipes still scroll the page */
    touch-action: pan-y;
  }
  .stage:active {
    cursor: grabbing;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  figcaption {
    font-size: 0.72rem;
    color: var(--ink-3);
    line-height: 1.4;
  }
</style>
