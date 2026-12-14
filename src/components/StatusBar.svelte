// src/components/StatusBar.svelte
<script lang="ts">
  import { documentStore } from '../stores/documentStore';
  import { uiStore } from '../stores/uiStore';
  import { settingsStore } from '../stores/settingsStore';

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
      ? `${settingsStore.settings.spellcheck.language} ✓`
      : 'Spellcheck off'
  );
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
    <span class="status-item" title="Line count">{lineCount} lines</span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Word count">{wordCount} words, {charCount} chars</span>
    <span class="status-item separator">|</span>
    <span class="status-item" title="Spellcheck language">{spellLabel}</span>
  </div>
</div>