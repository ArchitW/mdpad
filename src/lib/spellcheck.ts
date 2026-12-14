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

let spellcheckCache: Map<string, SpellError[]> = new Map();

export async function checkSpelling(text: string, language: string): Promise<SpellError[]> {
  const cacheKey = `${language}:${text.slice(0, 100)}`;
  if (spellcheckCache.has(cacheKey)) {
    return spellcheckCache.get(cacheKey)!;
  }

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const errors = await invoke<SpellError[]>('spellcheck_check', { text, language });
    spellcheckCache.set(cacheKey, errors);
    return errors;
  } catch (err) {
    console.error('Spellcheck failed:', err);
    return [];
  }
}

export async function addToDictionary(word: string, language: string): Promise<void> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('spellcheck_add_word', { word, language });
    spellcheckCache.clear();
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

export function clearCache() {
  spellcheckCache.clear();
}