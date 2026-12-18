// src/lib/theme.ts
import { uiStore } from '../stores/uiStore.svelte.ts';

export function applyTheme(theme: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
}

export function initTheme() {
  if (typeof window === 'undefined') return () => {};

  // Apply initial theme
  applyTheme(uiStore.resolvedTheme);

  // Watch for theme changes in uiStore
  let previousTheme = uiStore.resolvedTheme;
  const checkTheme = () => {
    if (uiStore.resolvedTheme !== previousTheme) {
      applyTheme(uiStore.resolvedTheme);
      previousTheme = uiStore.resolvedTheme;
    }
    requestAnimationFrame(checkTheme);
  };
  const rafId = requestAnimationFrame(checkTheme);

  return () => {
    cancelAnimationFrame(rafId);
  };
}

export const lightThemeVars = {
  '--bg': '#ffffff',
  '--text': '#1f2937',
  '--text-secondary': '#4b5563',
  '--accent': '#2563eb',
  '--accent-hover': '#1d4ed8',
  '--border': '#e5e7eb',
  '--border-hover': '#d1d5db',
  '--editor-bg': '#ffffff',
  '--viewer-bg': '#f9fafb',
  '--code-bg': '#f3f4f6',
  '--selection': '#bfdbfe',
  '--toolbar-bg': '#f9fafb',
  '--toolbar-border': '#e5e7eb',
  '--status-bg': '#f9fafb',
  '--status-border': '#e5e7eb',
  '--input-bg': '#ffffff',
  '--input-border': '#d1d5db',
  '--input-focus': '#2563eb',
  '--button-bg': '#ffffff',
  '--button-hover': '#f3f4f6',
  '--button-active': '#e5e7eb',
  '--dropdown-bg': '#ffffff',
  '--dropdown-border': '#e5e7eb',
  '--dropdown-hover': '#f3f4f6',
  '--scrollbar-thumb': '#d1d5db',
  '--scrollbar-track': '#f3f4f6',
};

export const darkThemeVars = {
  '--bg': '#1c1f26',
  '--text': '#c0c5d4',
  '--text-secondary': '#657382',
  '--accent': '#bf6172',
  '--accent-hover': '#d08770',
  '--border': '#4f5b6c',
  '--border-hover': '#657382',
  '--editor-bg': '#1c1f26',
  '--viewer-bg': '#232830',
  '--code-bg': '#232830',
  '--selection': '#39414a',
  '--toolbar-bg': '#1c1f26',
  '--toolbar-border': '#4f5b6c',
  '--status-bg': '#232830',
  '--status-border': '#4f5b6c',
  '--input-bg': '#232830',
  '--input-border': '#4f5b6c',
  '--input-focus': '#bf6172',
  '--button-bg': '#232830',
  '--button-hover': '#4f5b6c',
  '--button-active': '#657382',
  '--dropdown-bg': '#232830',
  '--dropdown-border': '#4f5b6c',
  '--dropdown-hover': '#4f5b6c',
  '--scrollbar-thumb': '#4f5b6c',
  '--scrollbar-track': '#1c1f26',
};

export function applyThemeVars(theme: 'light' | 'dark') {
  const vars = theme === 'light' ? lightThemeVars : darkThemeVars;
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}