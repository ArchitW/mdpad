// src/lib/markdown.ts
import MarkdownIt from 'markdown-it';
import markdownItAnchor from 'markdown-it-anchor';
import markdownItFootnote from 'markdown-it-footnote';
import markdownItTaskLists from 'markdown-it-task-lists';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';
import type { MarkdownSettings } from './settings';

let markdownRenderer: MarkdownIt | null = null;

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
    import(`highlight.js/lib/languages/${lang}`)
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