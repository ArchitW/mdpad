// src/lib/fileWatcher.ts
import { documentStore } from '../stores/documentStore.svelte.ts';

type ConflictHandler = (path: string, diskContent: string) => void;

let conflictHandler: ConflictHandler | null = null;
let unlisten: (() => void) | null = null;

export async function initFileWatcher(): Promise<void> {
  if (unlisten) return;
  const { listen } = await import('@tauri-apps/api/event');
  unlisten = await listen<string>('file-modified', async (event) => {
    const changedPath = event.payload;
    if (!documentStore.path || changedPath !== documentStore.path) return;

    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const result = await invoke<{ path: string; content: string; encoding: string }>('file_open', {
        path: changedPath,
      });

      if (documentStore.modified) {
        if (conflictHandler) {
          conflictHandler(changedPath, result.content);
        }
        return;
      }

      const activePath = documentStore.path;
      if (activePath === changedPath) {
        documentStore.setContent(result.content);
        documentStore.markClean();
      } else {
        // Background tab: reload silently without touching the active view
        documentStore.updateTabContent(changedPath, result.content);
      }
    } catch (err) {
      console.error('Failed to reload file after external change:', err);
    }
  });
}

export function setConflictHandler(handler: ConflictHandler | null): void {
  conflictHandler = handler;
}

export async function stopFileWatcher(): Promise<void> {
  if (unlisten) {
    unlisten();
    unlisten = null;
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('file_watch_stop');
  } catch {
    // Ignore stop errors
  }
}

export async function watchCurrentFile(): Promise<void> {
  if (!documentStore.path) {
    await stopFileWatcher();
    return;
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('file_watch_start', { path: documentStore.path });
  } catch (err) {
    console.error('Failed to start file watcher:', err);
  }
}