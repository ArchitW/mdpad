// src/stores/documentStore.ts
function createDocumentStore() {
  let content = $state('');
  let path = $state<string | null>(null);
  let modified = $state(false);
  let encoding = $state('utf-8');

  return {
    get content() {
      return content;
    },
    get path() {
      return path;
    },
    get modified() {
      return modified;
    },
    get encoding() {
      return encoding;
    },
    get title() {
      if (!path) return 'Untitled';
      const name = path.split('/').pop() || path;
      return modified ? `${name}•` : name;
    },

    setContent(newContent: string) {
      content = newContent;
      modified = true;
    },

    markClean() {
      modified = false;
    },

    async open(filePath: string) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const result = await invoke<{ path: string; content: string; encoding: string }>('file_open', { path: filePath });
        content = result.content;
        path = result.path;
        encoding = result.encoding;
        modified = false;
        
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
      if (!path) return this.saveAs();
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('file_save', { path, content, encoding });
        modified = false;
      } catch (err) {
        throw new Error(`Failed to save file: ${err}`);
      }
    },

    async saveAs() {
      try {
        const { save } = await import('@tauri-apps/plugin-dialog');
        const selected = await save({
          filters: [
            { name: 'Markdown', extensions: ['md', 'markdown'] },
            { name: 'All Files', extensions: ['*'] },
          ],
          defaultPath: path || 'untitled.md',
        });
        
        if (!selected) return;
        
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('file_save', { path: selected, content, encoding });
        path = selected;
        modified = false;
        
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
      if (modified) {
        const shouldSave = confirm('You have unsaved changes. Save before creating new file?');
        if (shouldSave) {
          await this.save();
        }
      }
      content = '';
      path = null;
      modified = false;
    },

    setEncoding(enc: string) {
      encoding = enc;
    },
  };
}

export const documentStore = createDocumentStore();