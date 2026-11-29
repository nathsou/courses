<!--
  "Construct a function": the reader types a `cx` expression, sees its phase portrait, and it is checked
  by property, so that every correct answer passes, not only the reference one.

  Spec: { id, title, prompt, answer (a reference expression), view? [x, y, w], check }, where check is one of
    { kind: zeros-poles, zeros: [[re, im, order]], poles: [[re, im, order]], radius }   (argument principle)
    { kind: equal, upToConstant?: true }                                                  (sampled against answer)
    { kind: points, pairs: [[zre, zim, wre, wim], …] }                                    (f(z_k) = w_k)
    { kind: disc-to-half-plane }                                                          (|z| < 1 → Im f > 0, circle → ℝ)
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { progress } from '$lib/state/progress.svelte';
  import PhasePortrait from '$lib/plane/PhasePortrait.svelte';
  import { checkConstruct, type ConstructCheck } from '$lib/cx/check';
  import ExerciseFrame from './ExerciseFrame.svelte';
  import Verdict from './parts/Verdict.svelte';
  import type { ExerciseBase } from './types';

  interface Spec extends ExerciseBase {
    answer: string;
    variable?: string;
    view?: [number, number, number];
    check: ConstructCheck;
    placeholder?: string;
  }
  let { spec }: { spec: Spec } = $props();

  let text = $state('');
  let shown = $state('');
  let verdict = $state<{ ok: boolean; msg: string } | null>(null);
  const v = spec.view ?? [0, 0, 2];
  let view = $state({ x: v[0], y: v[1], w: v[2] });

  onMount(() => {
    progress.load();
    text = progress.draft<string>(spec.id, '');
    shown = text;
  });

  function check() {
    progress.saveDraft(spec.id, text);
    shown = text;
    const r = checkConstruct(text, spec.answer, spec.check, spec.variable ?? 'z');
    verdict = r;
    if (r.ok) progress.markSolved(spec.id);
  }
</script>

<ExerciseFrame id={spec.id} kind="Construct" title={spec.title} prompt={spec.prompt} hints={spec.hints ?? []} solution={spec.solution ?? `One answer: <code>${spec.answer}</code>`}>
  <form class="ui" onsubmit={(e) => { e.preventDefault(); check(); }}>
    <label>
      <span class="lbl">f({spec.variable ?? 'z'}) =</span>
      <input bind:value={text} placeholder={spec.placeholder ?? 'type a function, e.g. (z - 1)/(z + i)'} autocomplete="off" autocapitalize="off" spellcheck="false" oninput={() => (verdict = null)} />
    </label>
    <button type="button" class="ghost" onclick={() => (shown = text)}>Draw</button>
    <button type="submit">Check</button>
  </form>
  {#if shown.trim()}
    <div class="preview">
      <PhasePortrait expr={shown} variable={spec.variable ?? 'z'} bind:view aspect={1.6} label="Phase portrait of your function" />
    </div>
  {/if}
  {#if verdict}<Verdict ok={verdict.ok}>{@html verdict.msg}</Verdict>{#if verdict.ok && spec.explain}<div class="explain">{@html spec.explain}</div>{/if}{/if}
</ExerciseFrame>

<style>
  form {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
  }
  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1 1 16rem;
    min-width: 0;
  }
  .lbl {
    font-family: var(--font-mono);
    font-size: 0.9rem;
    color: var(--ink-2);
    white-space: nowrap;
  }
  input {
    flex: 1;
    min-width: 0;
    font-family: var(--font-mono);
    font-size: 0.95rem;
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    background: var(--panel);
    color: var(--ink);
  }
  button {
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--on-accent);
    border-radius: 6px;
    padding: 0.38rem 0.9rem;
    font-weight: 600;
    cursor: pointer;
  }
  button.ghost {
    background: transparent;
    color: var(--accent);
  }
  .preview {
    margin-top: 0.75rem;
  }
  .explain {
    margin-top: 0.5rem;
    font-size: 0.92rem;
  }
</style>
