// src/lib/settings.ts
export interface EditorSettings {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  wordWrap: boolean;
  lineNumbers: boolean;
}

export interface UISettings {
  fontFamily: string;
  fontSize: number;
}

export interface MarkdownSettings {
  sanitizeHtml: boolean;
  enableGfm: boolean;
  enableFootnotes: boolean;
  enableRawHtml: boolean;
  enableMermaid: boolean;
  enableMath: boolean;
}

export interface SpellcheckSettings {
  enabled: boolean;
  language: string;
}

export interface FileSettings {
  restoreLastFile: boolean;
  defaultEncoding: string;
}

export interface Settings {
  viewMode: 'editor' | 'viewer' | 'split';
  theme: 'light' | 'dark' | 'sublime';
  editor: EditorSettings;
  ui: UISettings;
  markdown: MarkdownSettings;
  spellcheck: SpellcheckSettings;
  files: FileSettings;
  plugins: Record<string, boolean>;
}