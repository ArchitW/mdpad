// src/lib/export.ts
import { renderMarkdown, renderMermaid, renderKatex } from './markdown';
import { documentStore } from '../stores/documentStore.svelte.ts';
import { settingsStore } from '../stores/settingsStore.svelte.ts';

const BASE_CSS = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    color: #1a1a1a;
    background: #fff;
    margin: 0;
    padding: 2rem;
    max-width: 800px;
    margin-left: auto;
    margin-right: auto;
  }
  h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin-top: 1.5em; }
  h1 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: .3em; }
  h2 { font-size: 1.5em; border-bottom: 1px solid #eee; padding-bottom: .3em; }
  h3 { font-size: 1.25em; }
  a { color: #0969da; }
  code { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace; font-size: 0.9em;
         background: #f6f8fa; padding: 0.2em 0.4em; border-radius: 4px; }
  pre { background: #f6f8fa; padding: 16px; border-radius: 8px; overflow-x: auto; }
  pre code { background: transparent; padding: 0; }
  blockquote { border-left: 4px solid #d0d7de; padding-left: 16px; color: #57606a; margin: 1em 0; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #d0d7de; padding: 8px 12px; text-align: left; }
  th { background: #f6f8fa; }
  img { max-width: 100%; height: auto; }
  .mermaid { text-align: center; margin: 1em 0; overflow-x: auto; }
  .mermaid svg { max-width: 100%; height: auto; }
  .math-display { margin: 1em 0; overflow-x: auto; }
  .math-inline { white-space: nowrap; }
  katex { font-size: 1.1em; }
  .task-list-item { list-style: none; }
  input[type="checkbox"] { margin-right: 0.5em; }
  hr { border: none; border-top: 1px solid #d0d7de; margin: 2em 0; }
  #title { font-size: 2em; margin-bottom: 0.5em; }
  #subtitle { color: #57606a; margin-top: 0; }
`;

function buildStandaloneHtml(body: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${BASE_CSS}</style>
</head>
<body>
${body}
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function buildFullBody(): Promise<string> {
  const markdown = documentStore.content;
  if (!markdown && !documentStore.path) return '';
  const settings = settingsStore.settings.markdown;
  const rawHtml = renderMarkdown(markdown, settings);

  // Parse into DOM so we can resolve math and mermaid placeholders
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<body>${rawHtml}</body>`, 'text/html');
  const container = doc.body;

  // Math: replace placeholders with KaTeX HTML
  const mathEls = Array.from(container.querySelectorAll('.math-inline, .math-display'));
  for (const el of mathEls) {
    const expr = el.getAttribute('data-math') ?? el.textContent ?? '';
    const display = el.classList.contains('math-display');
    const katexHtml = await renderKatex(expr, display);
    if (katexHtml) {
      el.outerHTML = katexHtml;
    }
  }

  // Mermaid: replace placeholders with rendered SVG
  const mermaidEls = Array.from(container.querySelectorAll('.mermaid'));
  for (const el of mermaidEls) {
    const source = el.textContent ?? '';
    if (!source.trim()) continue;
    const svg = await renderMermaid(source);
    if (svg) {
      el.outerHTML = svg;
    } else {
      el.outerHTML = '<pre class="mermaid-error">Unable to render diagram</pre>';
    }
  }

  return container.innerHTML;
}

async function saveFile(content: string, extension: string, suggestion: string): Promise<boolean> {
  try {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const selected = await save({
      filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
      defaultPath: suggestion,
    });
    if (!selected) return false;
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('file_save', { path: selected, content, encoding: 'utf-8' });
    return true;
  } catch (err) {
    console.error('Save failed:', err);
    return false;
  }
}

export async function exportCurrentAsHtml(): Promise<boolean> {
  if (!documentStore.path && !documentStore.content) return false;
  const body = await buildFullBody();
  const title = documentStore.path
    ? (documentStore.path.split('/').pop() || 'document')
    : 'exported-document';
  const html = buildStandaloneHtml(body, title);
  return saveFile(html, 'html', `${title}.html`);
}

export async function exportCurrentAsPdf(): Promise<boolean> {
  if (!documentStore.path && !documentStore.content) return false;
  // Build the standalone HTML and open it in a print-friendly way via a hidden iframe,
  // then trigger print so the user can save as PDF.
  const body = await buildFullBody();
  const title = documentStore.path
    ? (documentStore.path.split('/').pop() || 'document')
    : 'exported-document';
  const html = buildStandaloneHtml(body, title);

  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        if (!win) {
          document.body.removeChild(iframe);
          resolve(false);
          return;
        }
        win.onafterprint = () => {
          document.body.removeChild(iframe);
          resolve(true);
        };
        // Give the document a moment to layout before printing
        setTimeout(() => win.print(), 100);
      } catch (err) {
        console.error('Print failed:', err);
        document.body.removeChild(iframe);
        resolve(false);
      }
    };

    iframe.srcdoc = html;
  });
}