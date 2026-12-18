// src/lib/shortcuts.ts
import { uiStore } from '../stores/uiStore.svelte.ts';
import { documentStore } from '../stores/documentStore.svelte.ts';
import { searchStore } from '../stores/searchStore.svelte.ts';

export function setupGlobalShortcuts() {
  function handleKeydown(e: KeyboardEvent) {
    // Ctrl+F - Search
    if (e.ctrlKey && e.key === 'f') {
      e.preventDefault();
      searchStore.open();
      return;
    }

    // Ctrl+H - Replace
    if (e.ctrlKey && e.key === 'h') {
      e.preventDefault();
      searchStore.open();
      return;
    }

    // Ctrl+S - Save
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      if (e.shiftKey) {
        documentStore.saveAs();
      } else {
        documentStore.save();
      }
      return;
    }

    // Ctrl+O - Open
    if (e.ctrlKey && e.key === 'o') {
      e.preventDefault();
      openFile();
      return;
    }

    // Ctrl+N - New
    if (e.ctrlKey && e.key === 'n') {
      e.preventDefault();
      documentStore.newFile();
      return;
    }

    // Ctrl+W - Close active tab
    if (e.ctrlKey && e.key === 'w') {
      e.preventDefault();
      documentStore.closeTab();
      return;
    }

    // Ctrl+Shift+S - Save As
    if (e.ctrlKey && e.shiftKey && e.key === 'S') {
      e.preventDefault();
      documentStore.saveAs();
      return;
    }

    // Ctrl+1/2/3 - View modes
    if (e.ctrlKey && ['1', '2', '3'].includes(e.key)) {
      e.preventDefault();
      const modes: ('editor' | 'viewer' | 'split')[] = ['editor', 'viewer', 'split'];
      uiStore.setViewMode(modes[parseInt(e.key) - 1]);
      return;
    }

    // Ctrl+, - Settings
    if (e.ctrlKey && e.key === ',') {
      e.preventDefault();
      uiStore.toggleSettings();
      return;
    }

    // F11 - Fullscreen
    if (e.key === 'F11') {
      e.preventDefault();
      uiStore.toggleFullscreen();
      return;
    }

    // Escape - Close dialogs
    if (e.key === 'Escape') {
      searchStore.close();
      uiStore.closeSettings();
      return;
    }
  }

  document.addEventListener('keydown', handleKeydown);

  return () => {
    document.removeEventListener('keydown', handleKeydown);
  };
}

async function openFile() {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({ multiple: false, filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkdn', 'mkd'] }] });
    if (selected) {
      await documentStore.open(selected);
    }
  } catch (err) {
    console.error('Failed to open file:', err);
  }
}

export function setupEditorShortcuts(editorView: any) {
  // Handled by CodeMirror keymap
}