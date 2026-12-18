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

  // Listen for system theme changes
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleChange = (e: MediaQueryListEvent) => {
    if (uiStore.theme === 'system') {
      applyTheme(e.matches ? 'dark' : 'light');
    }
  };

  mediaQuery.addEventListener('change', handleChange);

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
    mediaQuery.removeEventListener('change', handleChange);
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
  '--bg': '#111827',
  '--text': '#f3f4f6',
  '--text-secondary': '#9ca3af',
  '--accent': '#60a5fa',
  '--accent-hover': '#93c5fd',
  '--border': '#374151',
  '--border-hover': '#4b5563',
  '--editor-bg': '#1f2937',
  '--viewer-bg': '#111827',
  '--code-bg': '#1f2937',
  '--selection': '#1e3a5f',
  '--toolbar-bg': '#1f2937',
  '--toolbar-border': '#374151',
  '--status-bg': '#1f2937',
  '--status-border': '#374151',
  '--input-bg': '#1f2937',
  '--input-border': '#4b5563',
  '--input-focus': '#60a5fa',
  '--button-bg': '#1f2937',
  '--button-hover': '#374151',
  '--button-active': '#4b5563',
  '--dropdown-bg': '#1f2937',
  '--dropdown-border': '#374151',
  '--dropdown-hover': '#374151',
  '--scrollbar-thumb': '#4b5563',
  '--scrollbar-track': '#1f2937',
};

export function applyThemeVars(theme: 'light' | 'dark') {
  const vars = theme === 'light' ? lightThemeVars : darkThemeVars;
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}