// src/components/Viewer.svelte
<script lang="ts">
  import { renderMarkdown, renderMermaid, renderKatex } from '../lib/markdown';
  import { settingsStore } from '../stores/settingsStore.svelte.ts';
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { searchStore } from '../stores/searchStore.svelte.ts';
  import { highlightMatches, clearHighlights } from '../lib/domHighlight';
  import { setViewerElement } from '../lib/viewerRegistry';
  import { openUrl } from '@tauri-apps/plugin-opener';
  import ContextMenu, { type MenuItem } from './ContextMenu.svelte';

  let viewerEl = $state<HTMLElement | undefined>(undefined);
  let contextMenu = $state<{ x: number; y: number; items: MenuItem[] } | null>(null);

  let html = $derived(renderMarkdown(documentStore.content, settingsStore.settings.markdown));

  $effect(() => {
    setViewerElement(viewerEl ?? null);
  });

  $effect(() => {
    if (!viewerEl) return;
    void html;
    const q = searchStore.query;
    if (!q) {
      clearHighlights(viewerEl);
      searchStore.setViewerMatchCount(0);
      return;
    }
    const count = highlightMatches(viewerEl, q, searchStore.caseSensitive);
    searchStore.setViewerMatchCount(count);
  });

  $effect(() => {
    const idx = searchStore.currentMatchIndex;
    if (!viewerEl || idx < 0) return;
    const marks = viewerEl.querySelectorAll('mark[data-mdpad-search]');
    marks.forEach((m) => m.classList.remove('current'));
    const current = marks[idx];
    if (current) {
      current.classList.add('current');
      current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });

  function handleClick(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.tagName === 'A') {
      const href = (target as HTMLAnchorElement).href;
      if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
        e.preventDefault();
        void openUrl(href).catch((err) => {
          console.error('Failed to open link:', err);
        });
      } else if (href && href.startsWith('#')) {
        e.preventDefault();
        const id = href.slice(1);
        const element = document.getElementById(id);
        element?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  }

  function handleContextMenu(e: MouseEvent) {
    const target = e.target as HTMLElement;
    const link = target.closest('a');
    const img = target.closest('img');
    const pre = target.closest('pre');
    const selection = window.getSelection()?.toString() ?? '';

    const items: MenuItem[] = [];
    if (link) {
      items.push({
        label: 'Copy link address',
        action: () => void copyText(link.href),
      });
    }
    if (img) {
      items.push({
        label: 'Copy image address',
        action: () => void copyText(img.src),
      });
    }
    if (pre) {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      items.push({
        label: 'Copy code block',
        action: () => void copyText(code),
      });
    }
    if (selection) {
      items.push({
        label: 'Copy',
        action: () => void copyText(selection),
      });
    }
    if (items.length === 0) return;
    contextMenu = { x: e.clientX, y: e.clientY, items };
  }

  function addCodeBlockCopyButtons(root: HTMLElement) {
    root.querySelectorAll('pre').forEach((pre) => {
      if (pre.querySelector('.code-copy-btn')) return;
      pre.style.position = 'relative';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy-btn';
      btn.title = 'Copy code block';
      btn.textContent = 'Copy';
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
        await copyText(code);
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.textContent = 'Copy';
        }, 1000);
      });
      pre.appendChild(btn);
    });
  }

  $effect(() => {
    if (!viewerEl) return;
    void html;
    addCodeBlockCopyButtons(viewerEl);
  });

  async function renderMermaidBlocks(root: HTMLElement) {
    const blocks = root.querySelectorAll('.mermaid');
    for (const block of blocks) {
      if (block.querySelector('svg')) continue;
      const source = block.textContent ?? '';
      if (!source.trim()) continue;
      const svg = await renderMermaid(source);
      if (svg) {
        block.innerHTML = svg;
      } else {
        block.classList.add('mermaid-error');
        block.textContent = 'Unable to render diagram';
      }
    }
  }

  async function renderMathBlocks(root: HTMLElement) {
    const inline = root.querySelectorAll<HTMLElement>('.math-inline');
    for (const el of inline) {
      if (el.querySelector('.katex')) continue;
      const expr = el.dataset.math ?? el.textContent ?? '';
      const html = await renderKatex(expr, false);
      if (html) el.innerHTML = html;
    }
    const display = root.querySelectorAll<HTMLElement>('.math-display');
    for (const el of display) {
      if (el.querySelector('.katex')) continue;
      const expr = el.dataset.math ?? el.textContent ?? '';
      const html = await renderKatex(expr, true);
      if (html) el.innerHTML = html;
    }
  }

  $effect(() => {
    if (!viewerEl) return;
    void html;
    void renderMathBlocks(viewerEl);
  });
</script>

<div
  class="viewer"
  bind:this={viewerEl}
  aria-label="Preview"
  onclick={handleClick}
  oncontextmenu={handleContextMenu}
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick(e as unknown as MouseEvent);
    }
  }}
  role="button"
  tabindex="0"
>
  {@html html}
</div>

{#if contextMenu}
  <ContextMenu x={contextMenu.x} y={contextMenu.y} items={contextMenu.items} onClose={() => (contextMenu = null)} />
{/if}