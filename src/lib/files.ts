// src/lib/files.ts
import { documentStore } from '../stores/documentStore.svelte.ts';

export async function openFileDialog(): Promise<string | null> {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple: false,
      filters: [
        { name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkdn', 'mkd'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    return selected || null;
  } catch (err) {
    console.error('Failed to open file dialog:', err);
    return null;
  }
}

export async function saveFileDialog(): Promise<string | null> {
  try {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const selected = await save({
      filters: [
        { name: 'Markdown', extensions: ['md', 'markdown'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      defaultPath: documentStore.path || 'untitled.md',
    });
    return selected || null;
  } catch (err) {
    console.error('Failed to save file dialog:', err);
    return null;
  }
}

export async function handleFileOpen(filePath: string) {
  await documentStore.open(filePath);
}

export function getFileName(path: string): string {
  return path.split('/').pop() || path.split('\\').pop() || path;
}

export function getFileExtension(path: string): string {
  const name = getFileName(path);
  const dotIndex = name.lastIndexOf('.');
  return dotIndex > 0 ? name.slice(dotIndex + 1).toLowerCase() : '';
}

export function isMarkdownFile(path: string): boolean {
  const ext = getFileExtension(path);
  return ['md', 'markdown', 'mdown', 'mkdn', 'mkd'].includes(ext);
}