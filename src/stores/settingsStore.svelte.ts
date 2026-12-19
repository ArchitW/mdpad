// src/stores/settingsStore.ts
import type { Settings } from '../lib/settings';

const DEFAULT_SETTINGS: Settings = {
  viewMode: 'split',
  theme: 'light',
  editor: {
    fontFamily: 'monospace',
    fontSize: 14,
    lineHeight: 1.6,
    wordWrap: true,
    lineNumbers: true,
  },
  ui: {
    fontFamily: 'system-ui',
    fontSize: 13,
  },
  markdown: {
    sanitizeHtml: true,
    enableGfm: true,
    enableFootnotes: true,
    enableRawHtml: false,
    enableMermaid: false,
    enableMath: false,
  },
  spellcheck: {
    enabled: true,
    language: 'en_US',
  },
  files: {
    restoreLastFile: false,
    defaultEncoding: 'utf-8',
  },
  plugins: {},
};

function createSettingsStore() {
  let settings = $state<Settings>(DEFAULT_SETTINGS);
  let loaded = $state(false);

  return {
    get settings() {
      return settings;
    },
    get loaded() {
      return loaded;
    },

    async load() {
      if (loaded) return;
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const saved = await invoke<Settings>('config_get');
        settings = { ...DEFAULT_SETTINGS, ...saved };
      } catch {
        // Use defaults if loading fails
      }
      loaded = true;
    },

    async update<K extends keyof Settings>(key: K, value: Settings[K]) {
      settings = { ...settings, [key]: value };
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('config_set', { settings });
      } catch (err) {
        console.error('Failed to save settings:', err);
      }
    },

    async updateNested<K extends keyof Settings, NK extends keyof Settings[K]>(
      key: K,
      nestedKey: NK,
      value: Settings[K][NK]
    ) {
      settings = {
        ...settings,
        [key]: { ...(settings[key] as object), [nestedKey]: value } as unknown as Settings[K],
      };
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('config_set', { settings });
      } catch (err) {
        console.error('Failed to save settings:', err);
      }
    },

    async reset() {
      settings = DEFAULT_SETTINGS;
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('config_set', { settings: DEFAULT_SETTINGS });
      } catch (err) {
        console.error('Failed to reset settings:', err);
      }
    },
  };
}

export const settingsStore = createSettingsStore();