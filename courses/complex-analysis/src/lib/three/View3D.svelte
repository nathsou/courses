<!--
  A 3D view with an orbit camera (drag to turn, arrow keys too). The `build` callback fills the scene; it
  is re-run whenever `version` changes. Draws only when visible.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { Scene, multiply, orbit, perspective, type V3 } from './gl3d';

  /** Text pinned to a point of the scene, or to `alt` when that is nearer the reader. */
  interface Label {
    p: V3;
    text: string;
    alt?: V3;
    /** Hide it when the unit sphere is in the way. */
    sphere?: boolean;
  }
  import { theme } from '$lib/state/theme.svelte';

  let {
    build,
    version = 0,
    aspect = 1.4,
    yaw: yaw0 = -2.2,
    pitch: pitch0 = 0.55,
    dist = 4.2,
    target = [0, 0, 0] as [number, number, number],
    label = '3D view',
    spin = false,
    labels = [] as Label[],
  }: {
    build: (scene: Scene) => void;
    version?: unknown;
    aspect?: number;
    yaw?: number;
    pitch?: number;
    dist?: number;
    target?: [number, number, number];
    label?: string;
    spin?: boolean;
    labels?: Label[];
  } = $props();
  let tags: HTMLSpanElement[] = $state([]);

  let box: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let scene: Scene | null = null;
  let failed = $state(false);
  let yaw = $state(yaw0);
  let pitch = $state(pitch0);
  let zoom = $state(1);
  let visible = false;
  let frame = 0;

  function draw() {
    frame = 0;
    if (!scene || !visible) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(box.clientWidth * dpr);
    const h = Math.round((box.clientWidth / aspect) * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const cam = orbit(yaw, pitch, dist * zoom, target);
    const mvp = multiply(perspective(0.75, w / h, 0.05, 100), cam.view);
    // The key light follows the reader, a little up and to the left.
    const { eye } = cam;
    const side: V3 = [Math.sin(yaw), -Math.cos(yaw), 0];
    scene.draw(mvp, eye, [eye[0] - target[0] + 1.6 * side[0], eye[1] - target[1] + 1.6 * side[1], eye[2] - target[2] + 3]);
    labels.forEach((l, i) => {
      const el = tags[i];
      if (!el) return;
      const d2 = (p: V3) => (p[0] - eye[0]) ** 2 + (p[1] - eye[1]) ** 2 + (p[2] - eye[2]) ** 2;
      const [x, y, z] = l.alt && d2(l.alt) < d2(l.p) ? l.alt : l.p;
      const W = mvp[3]! * x + mvp[7]! * y + mvp[11]! * z + mvp[15]!;
      const px = ((mvp[0]! * x + mvp[4]! * y + mvp[8]! * z + mvp[12]!) / W + 1) / 2;
      const py = (1 - (mvp[1]! * x + mvp[5]! * y + mvp[9]! * z + mvp[13]!) / W) / 2;
      // Closest approach of the line of sight to the centre of the sphere.
      const d: V3 = [x - eye[0], y - eye[1], z - eye[2]];
      const t = Math.min(1, -(eye[0] * d[0] + eye[1] * d[1] + eye[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2));
      const hidden = l.sphere && Math.hypot(eye[0] + t * d[0], eye[1] + t * d[1], eye[2] + t * d[2]) < 1;
      el.style.transform = `translate(${(px * box.clientWidth).toFixed(1)}px, ${((py * box.clientWidth) / aspect).toFixed(1)}px) translate(-50%, -50%)`;
      el.style.opacity = hidden ? '0' : '1';
    });
    if (spin && !dragging && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      yaw += 0.003;
    }
  }
  const schedule = () => (frame ||= requestAnimationFrame(draw));

  $effect(() => {
    void version;
    if (scene) {
      scene.clear();
      build(scene);
      schedule();
    }
  });
  $effect(() => {
    void [yaw, pitch, zoom, theme.resolved, labels, tags.length];
    schedule();
  });

  onMount(() => {
    try {
      scene = new Scene(canvas);
      build(scene);
    } catch {
      failed = true;
    }
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting);
      schedule();
    });
    io.observe(box);
    const ro = new ResizeObserver(schedule);
    ro.observe(box);
    let raf = 0;
    if (spin) {
      const loop = () => {
        if (visible) schedule();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(raf);
      scene?.destroy();
    };
  });

  let dragging = false;
  let last: [number, number] = [0, 0];
  function down(e: PointerEvent) {
    dragging = true;
    last = [e.clientX, e.clientY];
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    yaw -= (e.clientX - last[0]) * 0.008;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.clientY - last[1]) * 0.008));
    last = [e.clientX, e.clientY];
  }
  function key(e: KeyboardEvent) {
    const d: Record<string, () => void> = {
      ArrowLeft: () => (yaw += 0.1),
      ArrowRight: () => (yaw -= 0.1),
      ArrowUp: () => (pitch = Math.min(1.5, pitch + 0.1)),
      ArrowDown: () => (pitch = Math.max(-1.5, pitch - 0.1)),
      '+': () => (zoom = Math.max(0.4, zoom * 0.9)),
      '-': () => (zoom = Math.min(2.5, zoom / 0.9)),
    };
    if (d[e.key]) {
      d[e.key]!();
      e.preventDefault();
    }
  }
</script>

<div class="view3d" bind:this={box} style:aspect-ratio={aspect} role="img" aria-label="{label} (drag or use the arrow keys to turn it)" tabindex="0" onpointerdown={down} onpointermove={move} onpointerup={() => (dragging = false)} onpointercancel={() => (dragging = false)} onkeydown={key}>
  <canvas bind:this={canvas}></canvas>
  {#each labels as l, i (i)}<span class="tag" bind:this={tags[i]} aria-hidden="true">{l.text}</span>{/each}
  <div class="zoom ui">
    <button type="button" aria-label="Closer" onclick={() => (zoom = Math.max(0.4, zoom * 0.85))}>+</button>
    <button type="button" aria-label="Further" onclick={() => (zoom = Math.min(2.5, zoom / 0.85))}>−</button>
  </div>
  {#if failed}<p class="fail ui">This 3D figure needs WebGL2, which this browser does not provide.</p>{/if}
</div>

<style>
  .view3d {
    position: relative;
    width: 100%;
    border: 1px solid var(--rule);
    border-radius: var(--radius-sm);
    overflow: hidden;
    cursor: grab;
    touch-action: pan-y;
    background: radial-gradient(ellipse at 50% 38%, var(--surface), color-mix(in srgb, var(--surface) 90%, var(--ink)) 130%);
  }
  .view3d:active {
    cursor: grabbing;
  }
  .tag {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1;
    color: var(--ink);
    text-shadow:
      0 0 3px var(--surface),
      0 0 3px var(--surface),
      0 0 5px var(--surface),
      0 0 6px var(--surface);
    transition: opacity 0.15s;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .zoom {
    position: absolute;
    right: 0.5rem;
    top: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .zoom button {
    width: 1.7rem;
    height: 1.7rem;
    border: 1px solid var(--rule);
    border-radius: 4px;
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
  }
  .fail {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 1rem;
    text-align: center;
    color: var(--mute);
    font-size: 0.9rem;
  }
</style>
