<!--
  Building the CMOS inverter, step by step, in cross-section: a cut through the pMOS on the left beside a cut
  through the nMOS on the right. Each lithography step shows its mask, taken from the layout of chapter 12; light
  passes through the clear parts. Vertical sizes are exaggerated and not to scale.

  The cut is drawn as the front of a block seen from above and to the right. The layers form a height field, so painting
  the columns from left to right (top, then the step down to the next column), and the cut itself last, hides what it should.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import Widget from '$lib/components/ui/Widget.svelte';
  import { progress } from '$lib/state/progress.svelte';
  import { COLS_PER_LAMBDA, WIDTH, inverterFlow, waferAfter, type Column, type Wafer } from '$lib/fab/xsection';

  const flow = inverterFlow();
  const states: Wafer[] = flow.map((_, i) => waferAfter(i, flow));
  let step = $state(0);
  let mounted = $state(false);
  onMount(() => {
    progress.load();
    step = Math.min(flow.length - 1, progress.draft('process-flow/step', 0));
    mounted = true;
  });
  $effect(() => {
    if (!mounted) return;
    progress.saveDraft('process-flow/step', step);
    if (step === flow.length - 1) progress.markSolved('process-flow/walkthrough');
  });

  const s = $derived(flow[step]!);
  const w = $derived(states[step]!);
  const PX = 9;
  const L = 24;
  /** How far the block runs back, on screen: to the right and up. */
  const DX = 84;
  const DY = 40;
  /** The mask is seen at a flatter angle: it is only a hint. */
  const MY = 22;
  const W = L * 2 + WIDTH * PX + DX;
  const YS = 3;
  const BOTTOM = -44;
  const TOP = 50;
  const H = (TOP - BOTTOM) * YS + DY;
  const yy = (v: number) => DY + (TOP - v) * YS;

  interface Seg {
    key: string;
    y0: number;
    y1: number;
  }
  function segments(c: Column): Seg[] {
    const out: Seg[] = [{ key: 'si-p', y0: BOTTOM, y1: c.si }];
    if (c.well === 'n') out.push({ key: 'si-n', y0: Math.max(BOTTOM, -32), y1: c.si });
    if (c.sd) out.push({ key: c.sd === 'n+' ? 'si-nplus' : 'si-pplus', y0: c.si - 6, y1: c.si });
    let h = c.si;
    for (const f of c.stack) {
      out.push({ key: f.mat === 'resist' && f.exposed ? 'resist-x' : f.mat, y0: h, y1: h + f.t });
      h += f.t;
    }
    return out;
  }
  const rects = $derived.by(() => {
    const out: { key: string; x0: number; x1: number; y0: number; y1: number }[] = [];
    let open = new Map<string, (typeof out)[number]>();
    w.cols.forEach((c, i) => {
      const next = new Map<string, (typeof out)[number]>();
      for (const seg of segments(c)) {
        const sig = `${seg.key}|${seg.y0.toFixed(3)}|${seg.y1.toFixed(3)}`;
        const run = open.get(sig);
        if (run) {
          run.x1 = i + 1;
          next.set(sig, run);
        } else {
          const r = { key: seg.key, x0: i, x1: i + 1, y0: seg.y0, y1: seg.y1 };
          out.push(r);
          next.set(sig, r);
        }
      }
      open = next;
    });
    return out;
  });
  const xpx = (col: number) => L + (col / COLS_PER_LAMBDA) * PX;
  /** The tops of the columns and the vertical steps between them, in painting order. */
  const relief = $derived.by(() => {
    const out: { key: string; face: 'top' | 'side'; d: string }[] = [];
    const cols = w.cols.map(segments);
    const top = (i: number) => (i < cols.length ? cols[i]![cols[i]!.length - 1]! : null);
    const height = (i: number) => top(i)?.y1 ?? BOTTOM;
    for (let i = 0; i < cols.length; ) {
      const t = top(i)!;
      let j = i + 1;
      while (j < cols.length && top(j)!.key === t.key && Math.abs(height(j) - t.y1) < 1e-3) j++;
      const x0 = xpx(i);
      const x1 = xpx(j) + 0.4;
      const y = yy(t.y1);
      out.push({ key: t.key, face: 'top', d: `M${x0},${y} L${x1},${y} l${DX},${-DY} L${x0 + DX},${y - DY} z` });
      const floor = height(j);
      for (const g of cols[j - 1]!) {
        const lo = Math.max(floor, g.y0);
        if (g.y1 - lo > 1e-3) out.push({ key: g.key, face: 'side', d: `M${xpx(j)},${yy(lo)} L${xpx(j)},${yy(g.y1)} l${DX},${-DY} L${xpx(j) + DX},${yy(lo) - DY} z` });
      }
      i = j;
    }
    return out;
  });
  const maskClear = $derived.by(() => {
    if (!s.mask) return [] as [number, number][];
    const ivs = [...s.mask.clear].sort((a, b) => a[0] - b[0]);
    if (!s.mask.inverted) return ivs;
    const out: [number, number][] = [];
    let x = 0;
    for (const [a, b] of ivs) {
      if (a > x) out.push([x, a]);
      x = Math.max(x, b);
    }
    if (x < WIDTH) out.push([x, WIDTH]);
    return out;
  });
  const LEGEND: [string, string][] = [
    ['si-p', 'p-type silicon'],
    ['si-n', 'n-type silicon (well)'],
    ['si-nplus', 'n⁺'],
    ['si-pplus', 'p⁺'],
    ['oxide', 'silicon dioxide'],
    ['nitride', 'silicon nitride'],
    ['poly', 'polysilicon'],
    ['resist', 'resist'],
    ['tungsten', 'tungsten'],
    ['copper', 'copper'],
  ];
  const last = flow.length - 1;
</script>

<Widget title="Building the inverter" subtitle="A cut through the pMOS transistor (left) beside a cut through the nMOS (right). Step through the process; at each lithography step the mask comes from the layout you fixed in chapter 12.">
  {#snippet controls()}
    <button class="b ui" onclick={() => (step = Math.max(0, step - 1))} disabled={step === 0} aria-label="Previous step">◀ Previous</button>
    <button class="b go ui" onclick={() => (step = Math.min(last, step + 1))} disabled={step === last} aria-label="Next step">Next ▶</button>
    <label class="sel ui"><span class="visually-hidden">Step</span>
      <select bind:value={step}>{#each flow as f, i (i)}<option value={i}>{i}. {f.title}</option>{/each}</select>
    </label>
  {/snippet}
  <p class="step ui"><span class="n">Step {step} of {last}</span> <strong>{s.title}</strong></p>
  <p class="text">{s.text}</p>
  <div class="scroll">
    <svg viewBox="0 {s.mask ? -80 : 0} {W} {H + (s.mask ? 80 : 0) + 4}" class="xs" role="img" aria-label="Cross-section after step {step}: {s.title}">
      {#if s.mask}
        <path d="M{L},-40 l{DX},{-MY} h{WIDTH * PX} l{-DX},{MY} z" class="chrome top" />
        <path d="M{L + WIDTH * PX},-40 l{DX},{-MY} v10 l{-DX},{MY} z" class="chrome" />
        <rect x={L} y="-40" width={WIDTH * PX} height="10" class="chrome" />
        {#each maskClear as [a, b], i (i)}
          <path d="M{L + a * PX},-40 l{DX},{-MY} h{(b - a) * PX} l{-DX},{MY} z" class="glass top" />
          <rect x={L + a * PX} y="-40" width={(b - a) * PX} height="10" class="glass" />
          {#each Array.from({ length: Math.max(1, Math.floor(((b - a) * PX) / 22)) }) as _, k (k)}
            {@const x = L + a * PX + ((k + 0.5) * (b - a) * PX) / Math.max(1, Math.floor(((b - a) * PX) / 22))}
            <path d="M{x},-28 L{x},-8 M{x - 3},-13 L{x},-8 L{x + 3},-13" class="ray" />
          {/each}
        {/each}
        <text x={L} y="-67" class="lab">mask “{s.mask.name}”, from the layout’s {s.mask.layer} layer</text>
      {/if}
      {#each relief as f, i (i)}
        <path d={f.d} class="m {f.face} {f.key}" />
      {/each}
      {#each rects as r, i (i)}
        <rect x={xpx(r.x0)} y={yy(r.y1)} width={xpx(r.x1) - xpx(r.x0) + 0.4} height={Math.max(0.5, (r.y1 - r.y0) * YS)} class="m {r.key}" />
      {/each}
      <text x={L + 16 * PX} y={H - 6} class="lab c">pMOS (in the n-well)</text>
      <text x={L + 48 * PX} y={H - 6} class="lab c">nMOS</text>
    </svg>
  </div>
  <p class="note ui">The cut is the front of the block. Every layer is drawn running straight back, as the gate does; the contacts are really square plugs.</p>
  <ul class="legend ui">
    {#each LEGEND as [k, name] (k)}<li><i class="sw m {k}"></i>{name}</li>{/each}
  </ul>
</Widget>

<style>
  .b {
    font: inherit;
    font-size: 0.84rem;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    border-radius: var(--radius-sm);
    padding: 0.3rem 0.9rem;
    cursor: pointer;
    min-height: 2.2rem;
  }
  .b.go {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 700;
  }
  .b:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .sel {
    max-width: 100%;
    min-width: 0;
  }
  .sel select {
    font: inherit;
    font-size: 0.84rem;
    padding: 0.3rem 0.4rem;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--page);
    color: var(--ink);
    max-width: 100%;
    min-height: 2.2rem;
  }
  .step {
    margin: 0;
    font-size: 0.95rem;
  }
  .step .n {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    color: var(--ink-3);
    margin-right: 0.4rem;
  }
  .text {
    margin: 0.3rem 0 0.6rem;
    font-size: 0.98rem;
    min-height: 3.2em;
  }
  .scroll {
    overflow-x: auto;
  }
  .xs {
    width: 100%;
    min-width: 30rem;
    height: auto;
    display: block;
    font-family: var(--font-ui);
  }
  .chrome {
    fill: #2b2e36;
  }
  .chrome.top {
    fill: #474b56;
  }
  .glass {
    fill: var(--m-oxide);
  }
  .glass.top {
    fill: color-mix(in oklab, var(--m-oxide), white 25%);
  }
  .m {
    fill: var(--c);
  }
  .m.top {
    fill: color-mix(in oklab, var(--c), white 26%);
  }
  .m.side {
    fill: color-mix(in oklab, var(--c), black 24%);
  }
  .note {
    margin: 0.4rem 0 0;
    font-size: 0.76rem;
    color: var(--ink-3);
  }
  .ray {
    fill: none;
    stroke: var(--m-resist);
    stroke-width: 1.6;
  }
  .m.si-p {
    --c: var(--m-p);
  }
  .m.si-n {
    --c: var(--m-n);
  }
  .m.si-nplus {
    --c: var(--m-nplus);
  }
  .m.si-pplus {
    --c: var(--m-pplus);
  }
  .m.oxide {
    --c: var(--m-oxide);
    stroke: var(--m-oxide-edge);
    stroke-width: 0.3;
  }
  .m.nitride {
    --c: var(--m-nitride);
  }
  .m.poly {
    --c: var(--m-poly);
  }
  .m.resist {
    --c: var(--m-resist);
  }
  .m.resist-x {
    --c: var(--m-resist-exposed);
  }
  .m.tungsten {
    --c: var(--m-tungsten);
  }
  .m.copper {
    --c: var(--m-metal);
  }
  .lab {
    font-size: 11px;
    fill: var(--ink-2);
  }
  .lab.c {
    text-anchor: middle;
    font-weight: 700;
    fill: var(--ink);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.9rem;
    list-style: none;
    padding: 0;
    margin: 0.6rem 0 0;
    font-size: 0.76rem;
    color: var(--ink-2);
  }
  .sw {
    display: inline-block;
    width: 0.8rem;
    height: 0.8rem;
    margin-right: 0.3rem;
    vertical-align: -0.1rem;
    border-radius: 2px;
    background: var(--c);
  }
  .sw.oxide {
    border: 1px solid var(--m-oxide-edge);
  }
</style>
