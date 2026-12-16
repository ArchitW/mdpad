// src/components/Viewer.svelte
<script lang="ts">
  import { renderMarkdown } from '../lib/markdown';
  import { settingsStore } from '../stores/settingsStore';
  import { documentStore } from '../stores/documentStore';
  import { searchStore } from '../stores/searchStore';
  import { highlightMatches, clearHighlights } from '../lib/domHighlight';

  let viewerEl = $state<HTMLElement | undefined>(undefined);

  let html = $derived(renderMarkdown(documentStore.content, settingsStore.settings.markdown));

  $effect(() => {
    if (!viewerEl) return;
    void html;
    const q = searchStore.query;
    if (!q) {
      clearHighlights(viewerEl);
      searchStore.setViewerMatchCount(0);
      return;
    }
    const count = highlightMatches(viewerEl, q, searchStore.caseSensitive);
    searchStore.setViewerMatchCount(count);
  });

  $effect(() => {
    const idx = searchStore.currentMatchIndex;
    if (!viewerEl || idx < 0) return;
    const marks = viewerEl.querySelectorAll('mark[data-mdpad-search]');
    marks.forEach((m) => m.classList.remove('current'));
    const current = marks[idx];
    if (current) {
      current.classList.add('current');
      current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });

  function handleClick(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.tagName === 'A') {
      const href = (target as HTMLAnchorElement).href;
      if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
        e.preventDefault();
        window.open(href, '_blank');
      } else if (href && href.startsWith('#')) {
        e.preventDefault();
        const id = href.slice(1);
        const element = document.getElementById(id);
        element?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }
</script>

<div
  class="viewer"
  bind:this={viewerEl}
  onclick={handleClick}
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick(e as unknown as MouseEvent);
    }
  }}
  role="button"
  tabindex="0"
>
  {@html html}
</div>