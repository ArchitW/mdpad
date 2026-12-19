// src/lib/spellcheck.ts
export interface SpellError {
  word: string;
  start: number;
  end: number;
  suggestions: string[];
}

export interface SpellcheckInfo {
  language: string;
  dictPath: string;
}

export async function checkSpelling(text: string, language: string): Promise<SpellError[]> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<SpellError[]>('spellcheck_check', { text, language });
  } catch (err) {
    console.error('Spellcheck failed:', err);
    return [];
  }
}

export async function spellcheckSuggest(word: string, language: string): Promise<string[]> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<string[]>('spellcheck_suggest', { word, language });
  } catch (err) {
    console.error('Spellcheck suggest failed:', err);
    return [];
  }
}

export async function addToDictionary(word: string, language: string): Promise<void> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('spellcheck_add_word', { word, language });
  } catch (err) {
    console.error('Failed to add word to dictionary:', err);
  }
}

export async function getAvailableDictionaries(): Promise<string[]> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<string[]>('spellcheck_dictionaries');
  } catch (err) {
    console.error('Failed to get dictionaries:', err);
    return ['en_US'];
  }
}

export async function getInstalledDictionaries(): Promise<string[]> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<string[]>('spellcheck_installed_languages');
  } catch (err) {
    console.error('Failed to get installed dictionaries:', err);
    return [];
  }
}

export async function installLanguage(language: string): Promise<void> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('spellcheck_install_language', { language });
  } catch (err) {
    console.error('Failed to install language:', err);
  }
}

export function clearCache() {
  // No cache in use
}