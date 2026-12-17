// src/components/Toolbar.svelte
<script lang="ts">
  import { uiStore } from '../stores/uiStore';
  import { documentStore } from '../stores/documentStore';
  import { searchStore } from '../stores/searchStore';
  import { openFileDialog, saveFileDialog } from '../lib/files';

  let recentFiles = $state<string[]>([]);
  let recentOpen = $state(false);
  let exportOpen = $state(false);

  async function exportHtml() {
    exportOpen = false;
    try {
      const { exportCurrentAsHtml } = await import('../lib/export');
      const ok = await exportCurrentAsHtml();
      if (!ok) {
        alert('Export failed: no document to export.');
      }
    } catch (err) {
      console.error('HTML export failed:', err);
      alert('Export failed: ' + err);
    }
  }

  async function exportPdf() {
    exportOpen = false;
    try {
      const { exportCurrentAsPdf } = await import('../lib/export');
      const ok = await exportCurrentAsPdf();
      if (!ok) {
        alert('Export failed: no document to export.');
      }
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Export failed: ' + err);
    }
  }

  async function loadRecent() {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      recentFiles = await invoke<string[]>('recent_get');
    } catch {
      recentFiles = [];
    }
  }

  async function openRecent(path: string) {
    recentOpen = false;
    try {
      await documentStore.open(path);
    } catch (err) {
      console.error('Failed to open recent file:', err);
    }
  }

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

  $effect(() => {
    if (recentOpen) loadRecent();
  });
</script>

<div class="toolbar">
  <div class="toolbar-group">
    <button onclick={handleNew} title="New (Ctrl+N)">📄 New</button>
    <button onclick={handleOpen} title="Open (Ctrl+O)">📂 Open</button>
    {#if recentFiles.length > 0}
      <div class="recent-menu">
        <button onclick={() => (recentOpen = !recentOpen)} title="Recent files">🕘 Recent</button>
        {#if recentOpen}
          <div class="recent-dropdown" role="menu">
            {#each recentFiles as file (file)}
              <button role="menuitem" onclick={() => openRecent(file)} title={file}>
                {file.split('/').pop()}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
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
    <div class="export-menu">
      <button onclick={() => (exportOpen = !exportOpen)} title="Export">⬇️ Export</button>
      {#if exportOpen}
        <div class="export-dropdown" role="menu">
          <button role="menuitem" onclick={() => exportHtml()}>🌐 Export as HTML</button>
          <button role="menuitem" onclick={() => exportPdf()}>📄 Export as PDF</button>
        </div>
      {/if}
    </div>
    <button onclick={toggleTheme} title="Toggle theme">
      {uiStore.theme === 'dark' ? '🌙' : uiStore.theme === 'light' ? '☀️' : '💻'} Theme
    </button>
    <button onclick={handleSettings} title="Settings (Ctrl+,)">⚙️ Settings</button>
  </div>
</div>

<style>
  .recent-menu {
    position: relative;
  }

  .recent-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 50;
    min-width: 240px;
    max-height: 300px;
    overflow-y: auto;
    background: var(--dropdown-bg);
    border: 1px solid var(--dropdown-border);
    border-radius: 8px;
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
    padding: 4px;
  }

  .recent-dropdown button {
    display: block;
    width: 100%;
    text-align: left;
    padding: 8px 12px;
    background: none;
    border: none;
    border-radius: 6px;
    color: var(--text);
    cursor: pointer;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .recent-dropdown button:hover {
    background: var(--dropdown-hover);
  }
</style>