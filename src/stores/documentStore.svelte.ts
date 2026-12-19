// src/stores/documentStore.ts
interface Tab {
  id: string;
  path: string | null;
  content: string;
  modified: boolean;
  encoding: string;
  language: string | null;
}

function createDocumentStore() {
  let tabs = $state<Tab[]>([]);
  let activeTabId = $state<string | null>(null);
  let idCounter = 0;

  function activeTab(): Tab | undefined {
    return tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  }

  function newTab(): Tab {
    idCounter += 1;
    return { id: `tab-${idCounter}`, path: null, content: '', modified: false, encoding: 'utf-8', language: null };
  }

  return {
    get tabs() {
      return tabs;
    },
    get activeTabId() {
      return activeTabId;
    },
    get content() {
      return activeTab()?.content ?? '';
    },
    get path() {
      return activeTab()?.path ?? null;
    },
    get modified() {
      return activeTab()?.modified ?? false;
    },
    get encoding() {
      return activeTab()?.encoding ?? 'utf-8';
    },
    get language() {
      return activeTab()?.language ?? null;
    },
    get title() {
      const tab = activeTab();
      if (!tab) return 'Untitled';
      if (!tab.path) return 'Untitled';
      const name = tab.path.split('/').pop() || tab.path;
      return tab.modified ? `${name}•` : name;
    },
    get activeTab() {
      return activeTab() ?? null;
    },

    setContent(newContent: string) {
      const tab = activeTab();
      if (!tab) return;
      tab.content = newContent;
      tab.modified = true;
    },

    markClean() {
      const tab = activeTab();
      if (tab) tab.modified = false;
    },

    setEncoding(enc: string) {
      const tab = activeTab();
      if (tab) tab.encoding = enc;
    },

    setTabLanguage(language: string | null) {
      const tab = activeTab();
      if (!tab) return;
      tab.language = language;
    },

    async open(filePath: string) {
      try {
        // Focus an existing clean tab for this path
        const existing = tabs.find((t) => t.path === filePath && !t.modified);
        if (existing) {
          activeTabId = existing.id;
          return;
        }

        const { invoke } = await import('@tauri-apps/api/core');
        const result = await invoke<{ path: string; content: string; encoding: string }>('file_open', {
          path: filePath,
        });
        const tab = newTab();
        tab.path = result.path;
        tab.content = result.content;
        tab.encoding = result.encoding;
        tab.modified = false;
        tabs = [...tabs, tab];
        activeTabId = tab.id;

        // Add to recent files
        try {
          await invoke('recent_add', { path: filePath });
        } catch {
          // Ignore recent add errors
        }
      } catch (err) {
        throw new Error(`Failed to open file: ${err}`);
      }
    },

    async save() {
      const tab = activeTab();
      if (!tab) return;
      if (!tab.path) {
        await this.saveAs();
        return;
      }
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('file_save', { path: tab.path, content: tab.content, encoding: tab.encoding });
        tab.modified = false;
      } catch (err) {
        throw new Error(`Failed to save file: ${err}`);
      }
    },

    async saveAs() {
      const tab = activeTab();
      if (!tab) return;
      try {
        const { save } = await import('@tauri-apps/plugin-dialog');
        const selected = await save({
          filters: [
            { name: 'Markdown', extensions: ['md', 'markdown'] },
            { name: 'All Files', extensions: ['*'] },
          ],
          defaultPath: tab.path || 'untitled.md',
        });

        if (!selected) return;

        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('file_save', { path: selected, content: tab.content, encoding: tab.encoding });
        tab.path = selected;
        tab.modified = false;

        // Add to recent files
        try {
          await invoke('recent_add', { path: selected });
        } catch {
          // Ignore recent add errors
        }
      } catch (err) {
        throw new Error(`Failed to save file: ${err}`);
      }
    },

    async newFile() {
      if (activeTab()?.modified) {
        const shouldSave = confirm('You have unsaved changes. Save before creating a new file?');
        if (shouldSave) {
          await this.save();
        }
      }
      const tab = newTab();
      tabs = [...tabs, tab];
      activeTabId = tab.id;
    },

    closeTab(id?: string) {
      const tid = id ?? activeTabId;
      if (!tid) return;
      const idx = tabs.findIndex((t) => t.id === tid);
      const tab = tabs[idx];
      if (tab?.modified) {
        const ok = confirm('Save unsaved changes before closing this tab?');
        if (!ok) return;
        // Best-effort save; if it fails, still close only when saved
        this.save().catch(() => {
          // ignore
        });
        return;
      }
      const remaining = tabs.filter((t) => t.id !== tid);
      tabs = remaining;
      if (activeTabId === tid) {
        const next = remaining[Math.min(idx, remaining.length - 1)];
        activeTabId = next ? next.id : null;
      }
    },

    setActiveTab(id: string) {
      if (tabs.some((t) => t.id === id)) activeTabId = id;
    },

    // Tab-aware helpers for the file watcher
    getTabByPath(path: string): Tab | undefined {
      return tabs.find((t) => t.path === path);
    },

    updateTabContent(path: string, content: string) {
      const tab = tabs.find((t) => t.path === path);
      if (tab) {
        tab.content = content;
        tab.modified = false;
      }
    },

    isTabModified(path: string): boolean {
      return this.getTabByPath(path)?.modified ?? false;
    },
  };
}

export const documentStore = createDocumentStore();