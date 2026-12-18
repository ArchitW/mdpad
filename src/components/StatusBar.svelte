// src/components/StatusBar.svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { uiStore } from '../stores/uiStore.svelte.ts';
  import { settingsStore } from '../stores/settingsStore.svelte.ts';
  import { getCursorPosition } from '../lib/editorRegistry';

  const wordCount = $derived(
    documentStore.content.trim() === ''
      ? 0
      : documentStore.content.trim().split(/\s+/).length
  );

  const charCount = $derived(documentStore.content.length);

  const lineCount = $derived(
    documentStore.content === '' ? 1 : documentStore.content.split('\n').length
  );

  const viewModeLabel = $derived({
    editor: 'Editor',
    viewer: 'Viewer',
    split: 'Split',
  }[uiStore.viewMode]);

  const spellLabel = $derived(
    settingsStore.settings.spellcheck.enabled
      ? settingsStore.settings.spellcheck.language
      : 'Spellcheck off'
  );

  let cursorLine = $state(1);
  let cursorColumn = $state(1);

  onMount(() => {
    const interval = setInterval(() => {
      const pos = getCursorPosition();
      if (pos) {
        cursorLine = pos.line;
        cursorColumn = pos.column;
      }
    }, 200);
    return () => clearInterval(interval);
  });
</script>

<div class="statusbar">
  <div class="status-left">
    <span class="status-item" title="File path">
      {documentStore.path || 'Untitled'}
    </span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Encoding">{documentStore.encoding}</span>
  </div>

  <div class="status-right">
    <span class="status-item" title="View mode">{viewModeLabel}</span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Cursor position">Ln {cursorLine}, Col {cursorColumn}</span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Line count">{lineCount} lines</span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Word count">{wordCount} words, {charCount} chars</span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Spellcheck language">{spellLabel}</span>
  </div>
</div>