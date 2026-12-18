// src/lib/markdown.ts
import MarkdownIt from 'markdown-it';
import markdownItAnchor from 'markdown-it-anchor';
import markdownItFootnote from 'markdown-it-footnote';
import markdownItTaskLists from 'markdown-it-task-lists';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';
import mermaid from 'mermaid';
import katex from 'katex';
import type { MarkdownSettings } from './settings';

let markdownRenderer: MarkdownIt | null = null;

let mermaidInitialized = false;

async function ensureMermaid(): Promise<void> {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
  });
  mermaidInitialized = true;
}

// Render mermaid source to SVG. Returns null on failure.
export async function renderMermaid(source: string): Promise<string | null> {
  try {
    await ensureMermaid();
    const { svg } = await mermaid.render('mermaid-graph-' + Math.random().toString(36).slice(2), source);
    return svg;
  } catch (err) {
    console.error('Mermaid render failed:', err);
    return null;
  }
}

// Render a math expression to KaTeX HTML. Returns null on failure.
export async function renderKatex(source: string, display: boolean): Promise<string | null> {
  try {
    return katex.renderToString(source, {
      displayMode: display,
      throwOnError: false,
    });
  } catch (err) {
    console.error('KaTeX render failed:', err);
    return null;
  }
}

function createRenderer(settings: MarkdownSettings): MarkdownIt {
  const md = MarkdownIt({
    html: settings.enableRawHtml,
    xhtmlOut: true,
    breaks: true,
    linkify: true,
    typographer: true,
    highlight: (code: string, lang: string) => {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return hljs.highlight(code, { language: lang }).value;
        } catch {
          // fallback
        }
      }
      return '';
    },
  });

  md.use(markdownItAnchor, {
    permalink: markdownItAnchor.permalink.headerLink({ safariReaderFix: true }),
    level: [1, 2, 3, 4, 5, 6],
  });

  if (settings.enableFootnotes) {
    md.use(markdownItFootnote);
  }

  if (settings.enableGfm) {
    md.use(markdownItTaskLists, { enabled: true, label: true, labelAfter: true });
  }

  if (settings.enableMermaid) {
    md.core.ruler.before('block', 'mermaid_fence', (state) => {
      const tokens = state.tokens;
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token.type !== 'fence') continue;
        const lang = (token.info || '').trim().toLowerCase();
        if (lang !== 'mermaid' && lang !== 'mmd') continue;
        token.type = 'mermaid_block';
        token.tag = '';
        token.attrs = null;
        token.info = '';
        token.content = token.content.replace(/\n$/, '');
        token.children = null;
      }
    });

    md.renderer.rules.mermaid_block = (tokens, idx) => {
      const content = tokens[idx].content;
      const escaped = content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<div class="mermaid">${escaped}</div>`;
    };
  }

  if (settings.enableMath) {
    // Display math: $$ ... $$ on its own lines
    md.block.ruler.before('paragraph', 'math_display', (state, startLine, endLine) => {
      const start = state.bMarks[startLine] + state.tShift[startLine];
      const max = state.eMarks[startLine];
      if (state.src.slice(start, start + 2) !== '$$') return false;
      // find closing $$
      let pos = start + 2;
      let found = false;
      let content = '';
      for (let i = startLine; i < endLine; i++) {
        const lineStart = state.bMarks[i] + state.tShift[i];
        const lineEnd = state.eMarks[i];
        const line = state.src.slice(lineStart, lineEnd);
        if (i === startLine) {
          content += line.slice(2);
        } else {
          content += '\n' + line;
        }
        const closeIdx = content.lastIndexOf('$$');
        if (closeIdx !== -1 && (i > startLine || content.length > 2)) {
          content = content.slice(0, closeIdx);
          found = true;
          state.line = i + 1;
          break;
        }
      }
      if (!found) return false;
      const token = state.push('math_block', 'div', 0);
      token.block = true;
      token.content = content.trim();
      return true;
    });

    // Inline math: $...$ (single dollar, no spaces inside)
    md.inline.ruler.before('escape', 'math_inline', (state, silent) => {
      if (state.src[state.pos] !== '$') return false;
      if (state.src[state.pos - 1] === '\\') return false;
      let i = state.pos + 1;
      let content = '';
      while (i < state.posMax) {
        const ch = state.src[i];
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === '$') {
          if (silent) return true;
          const token = state.push('math_inline', 'span', 0);
          token.content = content;
          state.pos = i + 1;
          return true;
        }
        if (ch === '\n') break;
        content += ch;
        i++;
      }
      state.pos = state.pos; // leave position; not a valid match
      return false;
    });

    md.renderer.rules.math_inline = (tokens, idx) => {
      const expr = tokens[idx].content;
      return `<span class="math-inline" data-math="${expr.replace(/"/g, '&quot;')}">${expr}</span>`;
    };

    md.renderer.rules.math_block = (tokens, idx) => {
      const expr = tokens[idx].content;
      return `<div class="math-display" data-math="${expr.replace(/"/g, '&quot;')}">${expr}</div>\n`;
    };
  }

  return md;
}

export function getRenderer(settings: MarkdownSettings): MarkdownIt {
  if (!markdownRenderer) {
    markdownRenderer = createRenderer(settings);
  }
  return markdownRenderer;
}

export function resetRenderer(settings: MarkdownSettings) {
  markdownRenderer = createRenderer(settings);
  return markdownRenderer;
}

export function renderMarkdown(markdown: string, settings: MarkdownSettings): string {
  const md = getRenderer(settings);
  let html = md.render(markdown);

  if (settings.sanitizeHtml) {
    html = DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true },
      ADD_TAGS: settings.enableRawHtml ? [] : undefined,
      ADD_ATTR: settings.enableRawHtml ? [] : undefined,
    });
  }

  return html;
}

export function loadHighlightLanguage(lang: string): Promise<void> {
  return new Promise((resolve) => {
    if (hljs.getLanguage(lang)) {
      resolve();
      return;
    }
    // Dynamically import language
    /* @vite-ignore */ import(`highlight.js/lib/languages/${lang}`)
      .then((module) => {
        hljs.registerLanguage(lang, module.default);
        resolve();
      })
      .catch(() => {
        // Language not available, will render without highlighting
        resolve();
      });
  });
}

export function getSupportedLanguages(): string[] {
  return hljs.listLanguages();
}