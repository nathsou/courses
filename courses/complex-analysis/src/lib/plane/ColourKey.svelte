<!--
  A small colour wheel in the corner of every portrait: the colour of each argument. Clicking it switches
  between the perceptual wheel and the classic HSV wheel used in most books.
-->
<script lang="ts">
  import { colour } from '$lib/state/colour.svelte';
  import { css, wheel } from './colour';

  const N = 48;
  const segs = $derived(
    Array.from({ length: N }, (_, k) => {
      const a0 = (2 * Math.PI * k) / N;
      const a1 = (2 * Math.PI * (k + 1.05)) / N;
      const r0 = 7;
      const r1 = 15;
      const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)},${(-r * Math.sin(a)).toFixed(2)}`;
      const t = (k + 0.5) / N;
      return { d: `M${p(r0, a0)}L${p(r1, a0)}A${r1},${r1} 0 0 0 ${p(r1, a1)}L${p(r0, a1)}A${r0},${r0} 0 0 1 ${p(r0, a0)}Z`, fill: css(wheel(t > 0.5 ? t - 1 : t, colour.scheme)) };
    }),
  );
</script>

<button class="key" type="button" onclick={() => colour.toggle()} title="Colour of each argument (click to switch to the {colour.scheme === 'perceptual' ? 'classic HSV' : 'perceptual'} wheel)" aria-label="Colour wheel: switch to the {colour.scheme === 'perceptual' ? 'classic' : 'perceptual'} colours">
  <svg viewBox="-24 -20 48 40" width="48" height="40" aria-hidden="true">
    {#each segs as s, i (i)}<path d={s.d} fill={s.fill} />{/each}
    <text x="18" y="3.5">0</text>
    <text x="-23" y="3.5">π</text>
    <text x="0" y="-16.5" text-anchor="middle">π/2</text>
  </svg>
</button>

<style>
  .key {
    position: absolute;
    right: 0.4rem;
    bottom: 0.4rem;
    padding: 2px;
    border: 0;
    border-radius: 6px;
    background: rgb(255 255 255 / 0.82);
    cursor: pointer;
    line-height: 0;
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
  }
  text {
    font: 600 5.5px var(--font-mono);
    fill: #16181d;
  }
</style>
