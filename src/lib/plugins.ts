import type { Settings } from './settings';

export interface PluginInfo {
  id: string;
  name: string;
  version: string;
  description: string;
  kind: string;
  api: string[];
}

export async function loadPlugins(): Promise<PluginInfo[]> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<PluginInfo[]>('plugins_list');
  } catch (err) {
    console.error('Failed to load plugins:', err);
    return [];
  }
}

// Example plugins shipped with the app (custom renderer, export format, theme).
// They are registered in the UI but have no manifest on disk.
export const EXAMPLE_PLUGINS: PluginInfo[] = [
  {
    id: 'example-code-block-copy',
    name: 'Code Block Copy',
    version: '0.1.0',
    description: 'Example plugin providing a custom code block renderer.',
    kind: 'renderer',
    api: [],
  },
  {
    id: 'example-export-html',
    name: 'HTML Export',
    version: '0.1.0',
    description: 'Example plugin providing an export format.',
    kind: 'export',
    api: [],
  },
  {
    id: 'example-theme-spacegray',
    name: 'Spacegray Theme',
    version: '0.1.0',
    description: 'Example plugin providing a custom theme.',
    kind: 'theme',
    api: [],
  },
];

export function isPluginEnabled(id: string, settings: Settings): boolean {
  return settings.plugins[id] !== false;
}
