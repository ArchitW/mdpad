// src/components/Toolbar.svelte
<script lang="ts">
  import { uiStore } from '../stores/uiStore';
  import { documentStore } from '../stores/documentStore';
  import { searchStore } from '../stores/searchStore';
  import { openFileDialog, saveFileDialog } from '../lib/files';

  async function handleOpen() {
    const path = await openFileDialog();
    if (path) {
      await documentStore.open(path);
    }
  }

  async function handleSave() {
    if (documentStore.path) {
      await documentStore.save();
    } else {
      await documentStore.saveAs();
    }
  }

  async function handleSaveAs() {
    await documentStore.saveAs();
  }

  function handleNew() {
    documentStore.newFile();
  }

  function handleSearch() {
    searchStore.open();
  }

  function handleSettings() {
    uiStore.toggleSettings();
  }

  function setViewMode(mode: 'editor' | 'viewer' | 'split') {
    uiStore.setViewMode(mode);
  }

  function toggleTheme() {
    const current = uiStore.theme;
    const next = current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light';
    uiStore.setTheme(next);
  }

  const viewMode = $derived(uiStore.viewMode);
  const saveDisabled = $derived(!documentStore.modified && !!documentStore.path);
</script>

<div class="toolbar">
  <div class="toolbar-group">
    <button onclick={handleNew} title="New (Ctrl+N)">📄 New</button>
    <button onclick={handleOpen} title="Open (Ctrl+O)">📂 Open</button>
    <button onclick={handleSave} title="Save (Ctrl+S)" disabled={saveDisabled}>
      💾 Save{documentStore.modified ? '*' : ''}
    </button>
    <button onclick={handleSaveAs} title="Save As (Ctrl+Shift+S)">💾 Save As</button>
  </div>

  <div class="toolbar-group view-switcher">
    <button
      class:active={viewMode === 'editor'}
      onclick={() => setViewMode('editor')}
      title="Editor (Ctrl+1)"
    >
      ✏️ Editor
    </button>
    <button
      class:active={viewMode === 'viewer'}
      onclick={() => setViewMode('viewer')}
      title="Viewer (Ctrl+2)"
    >
      👁️ Viewer
    </button>
    <button
      class:active={viewMode === 'split'}
      onclick={() => setViewMode('split')}
      title="Split (Ctrl+3)"
    >
      ⊞ Split
    </button>
  </div>

  <div class="toolbar-group">
    <button onclick={handleSearch} title="Search (Ctrl+F)">🔍 Find</button>
    <button onclick={toggleTheme} title="Toggle theme">
      {uiStore.theme === 'dark' ? '🌙' : uiStore.theme === 'light' ? '☀️' : '💻'} Theme
    </button>
    <button onclick={handleSettings} title="Settings (Ctrl+,)">⚙️ Settings</button>
  </div>
</div>