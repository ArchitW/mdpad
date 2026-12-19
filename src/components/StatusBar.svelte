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
      ? (documentStore.language ?? settingsStore.settings.spellcheck.language)
      : 'Spellcheck off'
  );

  let languageOptions: string[] = $state(['Default']);

  async function loadLanguageOptions() {
    try {
      const { getAvailableDictionaries } = await import('../lib/spellcheck');
      languageOptions = ['Default', ...(await getAvailableDictionaries())];
    } catch {
      // keep default options
    }
  }

  function updateTabLanguage(value: string) {
    if (value === 'Default') {
      documentStore.setTabLanguage(null);
    } else {
      documentStore.setTabLanguage(value);
    }
  }

  let cursorLine = $state(1);
  let cursorColumn = $state(1);

  onMount(() => {
    loadLanguageOptions();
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
    {#if settingsStore.settings.spellcheck.enabled}
      <select
        class="status-item lang-select"
        value={documentStore.language ?? 'Default'}
        onchange={(e) => updateTabLanguage((e.target as HTMLSelectElement).value)}
        aria-label="Per-document spellcheck language"
      >
        {#each languageOptions as lang}
          <option value={lang}>{lang}</option>
        {/each}
      </select>
    {/if}
  </div>
</div>