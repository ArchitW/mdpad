// src/stores/uiStore.ts
import { settingsStore } from './settingsStore.svelte.ts';

type ViewMode = 'editor' | 'viewer' | 'split';
type Theme = 'light' | 'dark' | 'system';

function createUIStore() {
  let viewMode = $state<ViewMode>('split');
  let theme = $state<Theme>('system');
  let fullscreen = $state(false);
  let searchOpen = $state(false);
  let settingsOpen = $state(false);
  let showOutline = $state(false);

  // Initialize from settings
  let initialized = false;

  function init() {
    if (initialized) return;
    viewMode = settingsStore.settings.viewMode;
    theme = settingsStore.settings.theme;
    initialized = true;
  }

  const resolvedTheme = $derived.by(() => {
    if (theme === 'system') {
      if (typeof window !== 'undefined') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      return 'light';
    }
    return theme;
  });

  return {
    get viewMode() {
      init();
      return viewMode;
    },
    get theme() {
      init();
      return theme;
    },
    get resolvedTheme() {
      return resolvedTheme;
    },
    get fullscreen() {
      return fullscreen;
    },
    get searchOpen() {
      return searchOpen;
    },
    get settingsOpen() {
      return settingsOpen;
    },
    get showOutline() {
      return showOutline;
    },

    toggleOutline() {
      showOutline = !showOutline;
    },

    setViewMode(mode: ViewMode) {
      viewMode = mode;
      settingsStore.update('viewMode', mode);
    },

    setTheme(t: Theme) {
      theme = t;
      settingsStore.update('theme', t);
    },

    toggleFullscreen() {
      fullscreen = !fullscreen;
    },

    toggleSearch() {
      searchOpen = !searchOpen;
    },

    openSearch() {
      searchOpen = true;
    },

    closeSearch() {
      searchOpen = false;
    },

    toggleSettings() {
      settingsOpen = !settingsOpen;
    },

    openSettings() {
      settingsOpen = true;
    },

    closeSettings() {
      settingsOpen = false;
    },
  };
}

export const uiStore = createUIStore();