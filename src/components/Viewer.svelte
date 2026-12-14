// src/components/Viewer.svelte
<script lang="ts">
  import { renderMarkdown } from '../lib/markdown';
  import { settingsStore } from '../stores/settingsStore';
  import { documentStore } from '../stores/documentStore';
  import { searchStore } from '../stores/searchStore';
  import { findMatches } from '../lib/search';

  let html = $derived(renderMarkdown(documentStore.content, settingsStore.settings.markdown));

  // Handle search highlighting in viewer
  $effect(() => {
    const query = searchStore.query;
    const caseSensitive = searchStore.caseSensitive;
    const content = documentStore.content;

    if (query) {
      // Find matches in plain text
      const matches = findMatches(content, query, caseSensitive);
      searchStore.setViewerMatches(matches);
    } else {
      searchStore.clearViewerMatches();
    }
  });

  // Handle external links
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

<div class="viewer" onclick={handleClick} role="button" tabindex="0" onkeydown={(e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    handleClick(e as unknown as MouseEvent);
  }
}}>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html html}
</div>