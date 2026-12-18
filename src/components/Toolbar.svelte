// src/components/Toolbar.svelte
<script lang="ts">
  import { uiStore } from '../stores/uiStore.svelte.ts';
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { searchStore } from '../stores/searchStore.svelte.ts';
  import { openFileDialog, saveFileDialog } from '../lib/files';
  import {
    FilePlus,
    FolderOpen,
    Clock,
    Save,
    Save as SaveIcon,
    FileText,
    Eye,
    Columns,
    Search,
    Download,
    Globe,
    FileDown,
    Moon,
    Sun,
    Monitor,
    AlignLeft,
    Settings,
  } from 'lucide-svelte';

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

  function toggleRecent() {
    recentOpen = !recentOpen;
  }

  function toggleExport() {
    exportOpen = !exportOpen;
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
    <button onclick={handleNew} title="New (Ctrl+N)"><FilePlus size={16} /> New</button>
    <button onclick={handleOpen} title="Open (Ctrl+O)"><FolderOpen size={16} /> Open</button>
    {#if recentFiles.length > 0}
      <div class="recent-menu">
        <button onclick={toggleRecent} title="Recent files"><Clock size={16} /> Recent</button>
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
    <button onclick={handleSave} title="Save (Ctrl+S)" disabled={saveDisabled}><Save size={16} /> Save{documentStore.modified ? '*' : ''}</button>
    <button onclick={handleSaveAs} title="Save As (Ctrl+Shift+S)"><SaveIcon size={16} /> Save As</button>
  </div>

  <div class="toolbar-group view-switcher">
    <button
      class:active={viewMode === 'editor'}
      onclick={() => setViewMode('editor')}
      title="Editor (Ctrl+1)"
    >
      <FileText size={16} /> Editor
    </button>
    <button
      class:active={viewMode === 'viewer'}
      onclick={() => setViewMode('viewer')}
      title="Viewer (Ctrl+2)"
    >
      <Eye size={16} /> Viewer
    </button>
    <button
      class:active={viewMode === 'split'}
      onclick={() => setViewMode('split')}
      title="Split (Ctrl+3)"
    >
      <Columns size={16} /> Split
    </button>
  </div>

  <div class="toolbar-group">
    <button onclick={handleSearch} title="Search (Ctrl+F)"><Search size={16} /> Find</button>
    <button
      class:active={uiStore.showOutline}
      onclick={() => uiStore.toggleOutline()}
      title="Toggle outline"
      aria-pressed={uiStore.showOutline}
    >
      <AlignLeft size={16} /> Outline
    </button>
    <div class="export-menu">
      <button onclick={toggleExport} title="Export"><Download size={16} /> Export</button>
      {#if exportOpen}
        <div class="export-dropdown" role="menu">
          <button role="menuitem" onclick={() => exportHtml()}><Globe size={16} /> Export as HTML</button>
          <button role="menuitem" onclick={() => exportPdf()}><FileDown size={16} /> Export as PDF</button>
        </div>
      {/if}
    </div>
    <button onclick={toggleTheme} title="Toggle theme">
      {#if uiStore.theme === 'dark'}
        <Moon size={16} />
      {:else if uiStore.theme === 'light'}
        <Sun size={16} />
      {:else}
        <Monitor size={16} />
      {/if}
      Theme
    </button>
    <button onclick={handleSettings} title="Settings (Ctrl+,)"><Settings size={16} /> Settings</button>
  </div>
</div>

<style>
  .recent-menu {
    position: relative;
  }

  .export-menu {
    position: relative;
  }

  .export-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 50;
    min-width: 200px;
    background: var(--dropdown-bg);
    border: 1px solid var(--dropdown-border);
    border-radius: 8px;
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
    padding: 4px;
  }

  .export-dropdown button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    text-align: left;
    padding: 8px 12px;
    background: none;
    border: none;
    border-radius: 6px;
    color: var(--text);
    cursor: pointer;
    font-size: 12px;
  }

  .export-dropdown button:hover {
    background: var(--dropdown-hover);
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