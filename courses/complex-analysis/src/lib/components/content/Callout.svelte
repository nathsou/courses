<script lang="ts" module>
  import type { IconName } from '../ui/Icon.svelte';

  const KINDS: Record<string, { label: string; icon: IconName; hue: string; on: string }> = {
    note: { label: 'Note', icon: 'note', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    info: { label: 'Info', icon: 'info', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    tip: { label: 'Tip', icon: 'tip', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    warning: { label: 'Caution', icon: 'warning', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    lab: { label: 'Lab', icon: 'lab', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    breakit: { label: 'Break it', icon: 'breakit', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    challenge: { label: 'Challenge', icon: 'challenge', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    exercises: { label: 'Exercises', icon: 'exercises', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    definition: { label: 'Definition', icon: 'definition', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    key: { label: 'Key idea', icon: 'key', hue: 'var(--accent)', on: 'var(--accent)' },
    question: { label: 'Think about it', icon: 'question', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    aside: { label: 'Aside', icon: 'aside', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    bridge: { label: 'Bridge', icon: 'bridge', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
    algorithm: { label: 'Algorithm', icon: 'algorithm', hue: 'var(--rule-strong)', on: 'var(--ink-2)' },
  };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from '../ui/Icon.svelte';

  let { kind = 'note', title, children }: { kind?: string; title?: string; children?: Snippet } = $props();
  const k = $derived(KINDS[kind] ?? KINDS.note!);
</script>

<aside class="callout" data-kind={kind} style:--hue={k.hue} style:--on-hue={k.on}>
  <header class="ui">
    <span class="icon"><Icon name={k.icon} size={16} /></span>
    <span class="label">{k.label}</span>
    {#if title}<span class="title">{title}</span>{/if}
  </header>
  <div class="body">{@render children?.()}</div>
</aside>

<style>
  .callout {
    margin: 1.9rem 0;
    padding: 0.1rem 0 0.1rem 1.2rem;
    border-left: 2px solid var(--hue);
  }
  header {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    font-size: 0.8rem;
    margin-bottom: 0.5rem;
  }
  .icon {
    display: inline-flex;
    color: var(--on-hue);
  }
  .label {
    font-family: var(--font-mono);
    text-transform: uppercase;
    letter-spacing: 0.12em;
    font-weight: 500;
    font-size: 0.7rem;
    color: var(--ink-3);
  }
  .title {
    font-weight: 700;
    font-size: 0.95rem;
    color: var(--ink);
  }
  .title::before {
    content: '·';
    margin-right: 0.5rem;
    color: var(--ink-3);
  }
  .body {
    font-size: 1.04rem;
  }
  .body :global(p) {
    margin: 0 0 0.75rem;
  }
  .body :global(ol),
  .body :global(ul) {
    margin: 0 0 0.75rem;
    padding-left: 1.3rem;
  }
</style>
