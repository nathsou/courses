<script lang="ts">
  import { base } from '$app/paths';
  import { COURSE_SUBTITLE, COURSE_TITLE, PARTS } from '$content/outline';
  import { ALL_ENTRIES } from '$lib/content/registry';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import Handle from '$lib/plane/Handle.svelte';
  import type { C } from '$lib/complex/complex';

  const byKey = new Map(ALL_ENTRIES.map((e) => [`${e.kind}:${e.slug}`, e]));
  const first = ALL_ENTRIES.find((e) => e.available);
  const appendices = ALL_ENTRIES.filter((e) => e.kind === 'appendix');
  const chapters = ALL_ENTRIES.filter((e) => e.kind === 'chapter');
  const num = (n: string) => (/^\d+$/.test(n) ? n.padStart(2, '0') : n);

  let roots: C[] = $state([
    { re: -1.1, im: 0.35 },
    { re: 0.25, im: 0.8 },
    { re: 0.9, im: -0.45 },
  ]);
  let pole: C = $state({ re: -0.2, im: -0.6 });
  const params = $derived(Object.fromEntries([...roots.map((r, i) => [`a${i}`, r]), ['b', pole]]));
</script>

<svelte:head>
  <title>{COURSE_TITLE} — {COURSE_SUBTITLE}</title>
  <meta name="description" content="A short, visual introduction to complex analysis: complex numbers, holomorphic functions, conformal maps, contour integrals, residues, the argument principle, the zeta function and the Riemann Hypothesis." />
</svelte:head>

<div class="home">
  <section class="hero" aria-labelledby="hero-h">
    <div class="intro">
      <p class="kicker ui">An interactive course · {chapters.length} chapters · about 12 hours</p>
      <h1 id="hero-h">{COURSE_TITLE}</h1>
      <p class="sub">{COURSE_SUBTITLE}.</p>
      <p class="desc">
        Complex analysis is a subject you can see. Every function in this course is drawn, every theorem comes with a picture of why it
        is true, and you can type any function and look at it. We start from the square root of −1 and end at the zeros of the Riemann
        zeta function.
      </p>
      <div class="cta ui">
        {#if first}<a class="primary" href="{base}{first.href}">Start with Chapter {first.number}</a>{/if}
        <a class="secondary" href="#contents">Contents</a>
      </div>
    </div>
    <figure class="hero-fig">
      <PhasePortrait expr="(z-a0)(z-a1)(z-a2)/(z-b)" {params} view={{ x: 0, y: 0, w: 2 }} aspect={1.15} zoom={false} label="Phase portrait of a rational function with three zeros and one pole, which can be dragged">
        {#snippet overlay(plane)}
          {#each roots as _, i (i)}<Handle {plane} bind:z={roots[i]!} kind="zero" label="zero {i + 1}" />{/each}
          <Handle {plane} bind:z={pole} kind="pole" label="pole" />
        {/snippet}
      </PhasePortrait>
      <figcaption class="ui">Drag the three zeros (dots) and the pole (ring). Every colour meets at each of them, in opposite orders.</figcaption>
    </figure>
  </section>

  <section class="contents" id="contents" aria-labelledby="contents-h">
    <h2 id="contents-h" class="visually-hidden">Contents</h2>
    {#each PARTS as part (part.id)}
      <div class="part">
        <div class="part-head">
          {#if part.id !== '0'}<span class="pid ui">Part {part.id}</span>{/if}
          <h3>{part.title}</h3>
          <p>{part.blurb}</p>
        </div>
        <ul class="rows">
          {#each part.chapters as c (c.slug)}
            {@const e = byKey.get(`chapter:${c.slug}`)!}
            <li>
              {#if e.available}
                <a class="row" href="{base}{e.href}"><span class="n ui">{num(e.number)}</span><span class="t">{e.title}</span><span class="s">{e.summary}</span></a>
              {:else}
                <span class="row planned"><span class="n ui">{num(e.number)}</span><span class="t">{e.title}</span><span class="s">{e.summary}</span></span>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/each}
    <div class="part">
      <div class="part-head"><h3>Appendices</h3></div>
      <ul class="rows">
        {#each appendices as e (e.slug)}
          <li>
            {#if e.available}
              <a class="row" href="{base}{e.href}"><span class="n ui">{e.number}</span><span class="t">{e.title}</span><span class="s">{e.summary}</span></a>
            {:else}
              <span class="row planned"><span class="n ui">{e.number}</span><span class="t">{e.title}</span><span class="s">{e.summary}</span></span>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  </section>
</div>

<style>
  .home {
    max-width: 68rem;
    margin: 0 auto;
    padding: 0 1rem 5rem;
  }
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    gap: 3rem;
    align-items: center;
    padding: 4rem 0 3.5rem;
  }
  .kicker {
    margin: 0 0 1rem;
    font-size: 0.8rem;
    color: var(--mute);
  }
  h1 {
    font-family: var(--font-display);
    font-weight: 500;
    font-size: clamp(2.6rem, 6vw, 3.8rem);
    line-height: 1;
    letter-spacing: -0.025em;
    margin: 0 0 1rem;
  }
  .sub {
    font-size: 1.3rem;
    line-height: 1.4;
    color: var(--ink-2);
    margin: 0 0 1.4rem;
  }
  .desc {
    color: var(--ink-2);
    margin: 0 0 1.8rem;
  }
  .cta {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .cta a {
    padding: 0.55rem 1.05rem;
    border-radius: var(--radius);
    font-size: 0.92rem;
    font-weight: 500;
    text-decoration: none;
  }
  .primary {
    background: var(--accent);
    color: var(--on-accent);
  }
  .secondary {
    color: var(--ink);
    border: 1px solid var(--line-strong);
  }
  .hero-fig {
    margin: 0;
  }
  .hero-fig figcaption {
    margin-top: 0.6rem;
    font-size: 0.84rem;
    color: var(--mute);
  }
  .part {
    display: grid;
    grid-template-columns: 15rem minmax(0, 1fr);
    gap: 2rem;
    padding: 1.75rem 0;
    border-top: 1px solid var(--rule);
  }
  .pid {
    font-size: 0.75rem;
    color: var(--mute);
  }
  .part-head h3 {
    font-family: var(--font-display);
    font-weight: 500;
    font-size: 1.35rem;
    line-height: 1.2;
    margin: 0.15rem 0 0.5rem;
  }
  .part-head p {
    margin: 0;
    font-size: 0.95rem;
    color: var(--ink-2);
    line-height: 1.5;
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .row {
    display: grid;
    grid-template-columns: 2.2rem minmax(0, 1fr);
    column-gap: 0.5rem;
    padding: 0.55rem 0.6rem;
    border-radius: var(--radius);
    color: var(--ink);
    text-decoration: none;
  }
  a.row:hover {
    background: var(--pn);
    opacity: 1;
  }
  .n {
    grid-row: span 2;
    font-size: 0.82rem;
    color: var(--mute);
    padding-top: 0.2rem;
    font-variant-numeric: tabular-nums;
  }
  .t {
    font-weight: 600;
  }
  .s {
    font-size: 0.93rem;
    color: var(--ink-2);
    line-height: 1.45;
  }
  .planned {
    opacity: 0.55;
  }
  @media (max-width: 860px) {
    .hero {
      grid-template-columns: minmax(0, 1fr);
      padding-top: 2.25rem;
      gap: 2rem;
    }
    .part {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.75rem;
    }
  }
</style>
