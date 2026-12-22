// src/App.svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { getCurrentWebview } from '@tauri-apps/api/webview';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import StatusBar from './components/StatusBar.svelte';
  import SearchBar from './components/SearchBar.svelte';
  import SplitView from './components/SplitView.svelte';
  import SettingsModal from './components/SettingsModal.svelte';
  import TabBar from './components/TabBar.svelte';
  import FileConflictDialog from './components/FileConflictDialog.svelte';
  import Outline from './components/Outline.svelte';
  import { settingsStore } from './stores/settingsStore.svelte.ts';
  import { uiStore } from './stores/uiStore.svelte.ts';
  import { documentStore } from './stores/documentStore.svelte.ts';
  import { searchStore } from './stores/searchStore.svelte.ts';
  import { initTheme } from './lib/theme';
  import { setupGlobalShortcuts } from './lib/shortcuts';
  import { listenMenuActions } from './lib/menu';
  import { openFileDialog } from './lib/files';
  import { exportCurrentAsHtml, exportCurrentAsPdf } from './lib/export';
  import { initFileWatcher, setConflictHandler, stopFileWatcher, watchCurrentFile } from './lib/fileWatcher';

  let themeCleanup: () => void = () => {};
  let shortcutCleanup: () => void = () => {};
  let dragDropCleanup: () => void = () => {};
  let menuCleanup: () => void = () => {};

  async function handleMenuAction(id: string): Promise<void> {
    if (id.startsWith('menu-recent:')) {
      await documentStore.open(id.slice('menu-recent:'.length));
      return;
    }
    switch (id) {
      case 'menu-new':
        await documentStore.newFile();
        break;
      case 'menu-open': {
        const path = await openFileDialog();
        if (path) await documentStore.open(path);
        break;
      }
      case 'menu-save':
        if (documentStore.path) await documentStore.save();
        else await documentStore.saveAs();
        break;
      case 'menu-save-as':
        await documentStore.saveAs();
        break;
      case 'menu-export-html':
        await exportCurrentAsHtml();
        break;
      case 'menu-export-pdf':
        await exportCurrentAsPdf();
        break;
      case 'menu-find':
      case 'menu-replace':
        searchStore.open();
        break;
      case 'menu-view-editor':
        uiStore.setViewMode('editor');
        break;
      case 'menu-view-viewer':
        uiStore.setViewMode('viewer');
        break;
      case 'menu-view-split':
        uiStore.setViewMode('split');
        break;
      case 'menu-toggle-outline':
        uiStore.toggleOutline();
        break;
      case 'menu-toggle-line-numbers':
        await settingsStore.updateNested(
          'editor',
          'lineNumbers',
          !settingsStore.settings.editor.lineNumbers
        );
        break;
      case 'menu-theme-light':
        uiStore.setTheme('light');
        break;
      case 'menu-theme-dark':
        uiStore.setTheme('dark');
        break;
      case 'menu-theme-sublime':
        uiStore.setTheme('sublime');
        break;
      case 'menu-settings':
        uiStore.openSettings();
        break;
    }
  }

  let conflict = $state<{ path: string; diskContent: string } | null>(null);
  let dragActive = $state(false);

  const MARKDOWN_EXT = /\.(md|markdown|mdown|mkdn|mkd)$/i;

  async function openDroppedFiles(paths: string[]) {
    const markdown = paths.filter((p) => MARKDOWN_EXT.test(p));
    if (markdown.length === 0) return;
    for (const path of markdown) {
      try {
        await documentStore.open(path);
      } catch (err) {
        console.error(`Failed to open dropped file ${path}:`, err);
      }
    }
    await watchCurrentFile();
  }

  async function setupDragAndDrop(): Promise<() => void> {
    const unlisten = await getCurrentWebview().onDragDropEvent((event) => {
      if (event.payload.type === 'enter' || event.payload.type === 'over') {
        dragActive = true;
      } else if (event.payload.type === 'drop') {
        dragActive = false;
        void openDroppedFiles(event.payload.paths);
      } else if (event.payload.type === 'leave') {
        dragActive = false;
      }
    });
    return unlisten;
  }

  async function reloadFromDisk() {
    if (!conflict) return;
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const result = await invoke<{ path: string; content: string; encoding: string }>('file_open', {
        path: conflict.path,
      });
      documentStore.updateTabContent(conflict.path, result.content);
    } catch (err) {
      console.error('Failed to reload file:', err);
    }
    conflict = null;
  }

  function keepMine() {
    conflict = null;
  }

  function cancelConflict() {
    conflict = null;
  }

  onMount(() => {
    (async () => {
      // Load settings
      await settingsStore.load();
      uiStore.init();

      // Initialize theme
      themeCleanup = initTheme() || (() => {});

      // Setup keyboard shortcuts
      shortcutCleanup = setupGlobalShortcuts();

      // Wire native menu items
      try {
        menuCleanup = await listenMenuActions(handleMenuAction);
      } catch (err) {
        console.error('Failed to listen for menu actions:', err);
      }

      // Enable drag-and-drop of markdown files
      try {
        dragDropCleanup = (await setupDragAndDrop()) as () => void;
      } catch {
        // Drag-and-drop not available in this environment
      }

      // Initialize file watcher
      await initFileWatcher();
      setConflictHandler((path, diskContent) => {
        conflict = { path, diskContent };
      });

      // Watch the initially open file and react to path changes
      await watchCurrentFile();

      // Handle CLI file argument
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const args = await invoke<{ files: string[]; view_mode?: string }>('cli_args');
        if (args.view_mode) {
          uiStore.setViewMode(args.view_mode as 'editor' | 'viewer' | 'split');
        }
        if (args.files && args.files.length > 0) {
          for (const file of args.files) {
            try {
              await documentStore.open(file);
            } catch (err) {
              console.error(`Failed to open file ${file}:`, err);
            }
          }
          await watchCurrentFile();
        }
      } catch {
        // CLI args not available or failed
      }

      // Start with an empty document when no file was given
      if (documentStore.tabs.length === 0) {
        await documentStore.newFile();
      }
    })();

    return () => {
      themeCleanup?.();
      shortcutCleanup?.();
      dragDropCleanup?.();
      menuCleanup?.();
      void stopFileWatcher();
    };
  });

  // Re-arm the watcher when the document path changes
  $effect(() => {
    const path = documentStore.path;
    if (path) {
      void watchCurrentFile();
    }
  });

  $effect(() => {
    const ui = settingsStore.settings.ui;
    document.documentElement.style.setProperty('--ui-font-family', ui.fontFamily);
    document.documentElement.style.setProperty('--ui-font-size', `${ui.fontSize}px`);
  });

  $effect(() => {
    const editor = settingsStore.settings.editor;
    document.documentElement.style.setProperty('--content-font-size', `${editor.fontSize}px`);
    document.documentElement.style.setProperty('--content-line-height', String(editor.lineHeight));
  });

  $effect(() => {
    const title = documentStore.title;
    const windowTitle = title === 'Untitled' ? 'mdpad' : `${title} — mdpad`;
    void getCurrentWindow()
      .setTitle(windowTitle)
      .catch(() => {
        // Window title update is not critical
      });
  });
</script>

<div class="app">
  <TabBar />
  <SearchBar />
  <main class="main-content">
    {#if uiStore.showOutline}
      <Outline />
    {/if}
    <div class="split-wrapper">
      <SplitView />
    </div>
  </main>
  <StatusBar />
  <SettingsModal />
  {#if conflict}
    <FileConflictDialog
      filename={conflict.path.split('/').pop() || conflict.path}
      onReload={reloadFromDisk}
      onKeepMine={keepMine}
      onCancel={cancelConflict}
    />
  {/if}
  {#if dragActive}
    <div class="drag-overlay">
      <div class="drag-overlay-inner">
        <span class="drag-overlay-icon">📄</span>
        <span>Drop to open Markdown files</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
    background: var(--bg);
    color: var(--text);
    font-family: var(--ui-font-family, system-ui);
    font-size: var(--ui-font-size, 13px);
  }

  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;
    min-width: 0;
  }

  .split-wrapper {
    flex: 1;
    display: flex;
    overflow: hidden;
    min-width: 0;
  }

  :global(.statusbar) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 8px;
    background: var(--status-bg);
    border-top: 1px solid var(--status-border);
    font-size: 12px;
    color: var(--text-secondary);
    flex-wrap: wrap;
    gap: 8px;
  }

  :global(.status-left),
  :global(.status-right) {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  :global(.status-item) {
    white-space: nowrap;
  }

  :global(.status-item.separator) {
    opacity: 0.5;
  }

  :global(.lang-select) {
    background: transparent;
    border: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  :global(.plugin-description) {
    font-size: 12px;
    color: var(--text-secondary);
  }

  :global(.searchbar) {
    padding: 8px 12px;
    background: var(--toolbar-bg);
    border-bottom: 1px solid var(--toolbar-border);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  :global(.search-row) {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  :global(.search-input) {
    flex: 1;
    max-width: 400px;
    padding: 6px 10px;
    background: var(--input-bg);
    color: var(--text);
    border: 1px solid var(--input-border);
    border-radius: 6px;
    font-size: inherit;
    font-family: inherit;
  }

  :global(.search-input:focus) {
    outline: none;
    border-color: var(--input-focus);
  }

  :global(.checkbox-label) {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    font-size: 12px;
  }

  :global(.icon-btn) {
    padding: 6px 10px;
    background: var(--button-bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
  }

  :global(.icon-btn:hover) {
    background: var(--button-hover);
  }

  :global(.small-btn) {
    padding: 6px 12px;
    background: var(--button-bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
  }

  :global(.small-btn:hover) {
    background: var(--button-hover);
  }

  :global(.match-count) {
    font-size: 12px;
    color: var(--text-secondary);
  }

  :global(.split-container) {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  :global(.split-panel) {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  :global(.editor-panel) {
    background: var(--editor-bg);
    border-right: 1px solid var(--border);
  }

  :global(.viewer-panel) {
    background: var(--viewer-bg);
    overflow-y: auto;
  }

  :global(.split-resizer) {
    width: 6px;
    background: var(--border);
    cursor: ew-resize;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  :global(.split-resizer:hover) {
    background: var(--accent);
  }

  :global(.resizer-handle) {
    color: var(--text-secondary);
    font-size: 12px;
    user-select: none;
  }

  :global(.editor-container) {
    flex: 1;
    overflow: hidden;
  }

  :global(.editor-container .cm-editor) {
    height: 100%;
  }

  :global(.viewer) {
    padding: 24px 32px;
    max-width: 900px;
    margin: 0 auto;
    font-size: var(--content-font-size, 14px);
    line-height: var(--content-line-height, 1.6);
  }

  :global(.viewer h1),
  :global(.viewer h2),
  :global(.viewer h3),
  :global(.viewer h4),
  :global(.viewer h5),
  :global(.viewer h6) {
    margin-top: 24px;
    margin-bottom: 16px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--text);
  }

  :global(.viewer h1) {
    font-size: 2em;
    border-bottom: 1px solid var(--border);
    padding-bottom: 8px;
  }

  :global(.viewer h2) {
    font-size: 1.5em;
    border-bottom: 1px solid var(--border);
    padding-bottom: 6px;
  }

  :global(.viewer h3) {
    font-size: 1.25em;
  }

  :global(.viewer p) {
    margin-bottom: 16px;
  }

  :global(.viewer a) {
    color: var(--accent);
    text-decoration: none;
  }

  :global(.viewer a:hover) {
    text-decoration: underline;
  }

  :global(.viewer code) {
    background: var(--code-bg);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: monospace;
    font-size: 0.9em;
  }

  :global(.viewer pre) {
    background: var(--code-bg);
    padding: 16px;
    border-radius: 8px;
    overflow-x: auto;
    margin-bottom: 16px;
  }

  :global(.viewer pre code) {
    background: transparent;
    padding: 0;
  }

  :global(.viewer .mermaid) {
    text-align: center;
    margin: 16px 0;
    overflow-x: auto;
  }

  :global(.viewer .mermaid svg) {
    max-width: 100%;
    height: auto;
  }

  :global(.viewer .mermaid-error) {
    color: var(--error);
    font-family: monospace;
    white-space: pre-wrap;
  }

  :global(.code-copy-btn) {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 4px 8px;
    background: var(--button-bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  :global(.viewer pre:hover .code-copy-btn) {
    opacity: 1;
  }

  :global(.code-copy-btn:hover) {
    background: var(--button-hover);
  }

  :global(.viewer blockquote) {
    border-left: 4px solid var(--border);
    padding-left: 16px;
    margin-left: 0;
    color: var(--text-secondary);
  }

  :global(.viewer table) {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 16px;
  }

  :global(.viewer th),
  :global(.viewer td) {
    border: 1px solid var(--border);
    padding: 8px 12px;
    text-align: left;
  }

  :global(.viewer th) {
    background: var(--code-bg);
    font-weight: 600;
  }

  :global(.viewer img) {
    max-width: 100%;
    height: auto;
  }

  :global(.viewer ul),
  :global(.viewer ol) {
    margin-bottom: 16px;
    padding-left: 24px;
  }

  :global(.viewer li) {
    margin-bottom: 4px;
  }

  :global(.viewer hr) {
    border: none;
    border-top: 1px solid var(--border);
    margin: 24px 0;
  }

  :global(.viewer mark[data-mdpad-search]) {
    background: var(--selection);
    color: inherit;
    border-radius: 2px;
    padding: 0;
  }

  :global(.viewer mark[data-mdpad-search].current) {
    background: var(--accent);
    color: #ffffff;
  }

  :global(.modal-overlay) {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  :global(.modal) {
    background: var(--bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 12px;
    width: 90%;
    max-width: 600px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  }

  :global(.modal-header) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid var(--border);
  }

  :global(.modal-header h2) {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }

  :global(.close-btn) {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 18px;
    color: var(--text-secondary);
    padding: 4px;
  }

  :global(.close-btn:hover) {
    color: var(--text);
  }

  :global(.modal-body) {
    padding: 20px;
    overflow-y: auto;
    flex: 1;
  }

  :global(.modal-body section) {
    margin-bottom: 24px;
  }

  :global(.modal-body section:last-child) {
    margin-bottom: 0;
  }

  :global(.modal-body h3) {
    margin: 0 0 12px 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  :global(.setting-row) {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
  }

  :global(.setting-row label) {
    flex: 0 0 180px;
    font-size: 13px;
  }

  :global(.setting-row.checkbox label) {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }

  :global(.setting-row input[type='text']),
  :global(.setting-row input[type='number']),
  :global(.setting-row select) {
    flex: 1;
    padding: 6px 10px;
    background: var(--input-bg);
    color: var(--text);
    border: 1px solid var(--input-border);
    border-radius: 6px;
    font-size: inherit;
    font-family: inherit;
  }

  :global(.setting-row input:focus),
  :global(.setting-row select:focus) {
    outline: none;
    border-color: var(--input-focus);
  }

  :global(.modal-footer) {
    display: flex;
    justify-content: space-between;
    padding: 16px 20px;
    border-top: 1px solid var(--border);
  }

  :global(.btn-primary) {
    padding: 8px 20px;
    background: var(--accent);
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
  }

  :global(.btn-primary:hover) {
    background: var(--accent-hover);
  }

  :global(.btn-danger) {
    padding: 8px 16px;
    background: transparent;
    color: #dc2626;
    border: 1px solid #dc2626;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
  }

  :global(.btn-danger:hover) {
    background: #dc2626;
    color: white;
  }

  :global(::-webkit-scrollbar) {
    width: 10px;
    height: 10px;
  }

  :global(::-webkit-scrollbar-track) {
    background: var(--scrollbar-track);
  }

  :global(::-webkit-scrollbar-thumb) {
    background: var(--scrollbar-thumb);
    border-radius: 5px;
  }

  :global(::-webkit-scrollbar-thumb:hover) {
    background: var(--text-secondary);
  }

  .drag-overlay {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.45);
    z-index: 1000;
    pointer-events: none;
  }

  .drag-overlay-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 32px 48px;
    border: 2px dashed var(--accent);
    border-radius: 12px;
    background: var(--bg);
    color: var(--text);
    font-size: 16px;
    font-weight: 600;
  }

  .drag-overlay-icon {
    font-size: 40px;
  }
</style>