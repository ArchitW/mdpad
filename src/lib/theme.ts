// src/lib/theme.ts
import { uiStore } from '../stores/uiStore.svelte.ts';

export type ThemeName = 'light' | 'dark' | 'sublime';

export function applyTheme(theme: ThemeName) {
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

export const sublimeThemeVars = {
  '--bg': '#272822',
  '--text': '#f8f8f2',
  '--text-secondary': '#b0b0a6',
  '--accent': '#f92672',
  '--accent-hover': '#ff5c8a',
  '--border': '#49483e',
  '--border-hover': '#75715e',
  '--editor-bg': '#272822',
  '--viewer-bg': '#2b2c25',
  '--code-bg': '#1e1f1c',
  '--selection': '#49483e',
  '--toolbar-bg': '#2b2c25',
  '--toolbar-border': '#49483e',
  '--status-bg': '#2b2c25',
  '--status-border': '#49483e',
  '--input-bg': '#1e1f1c',
  '--input-border': '#49483e',
  '--input-focus': '#f92672',
  '--button-bg': '#33342c',
  '--button-hover': '#49483e',
  '--button-active': '#5a594e',
  '--dropdown-bg': '#2b2c25',
  '--dropdown-border': '#49483e',
  '--dropdown-hover': '#49483e',
  '--scrollbar-thumb': '#49483e',
  '--scrollbar-track': '#272822',
};

export function applyThemeVars(theme: ThemeName) {
  const vars =
    theme === 'light' ? lightThemeVars : theme === 'dark' ? darkThemeVars : sublimeThemeVars;
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}