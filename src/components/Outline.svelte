// src/components/Outline.svelte
<script lang="ts">
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { extractHeadings, buildToc, type OutlineItem } from '../lib/outline';
  import { scrollEditorToLine, getEditorView } from '../lib/editorRegistry';
  import { scrollViewerToHeading } from '../lib/viewerRegistry';

  let headings = $derived(extractHeadings(documentStore.content));

  function scrollTo(item: OutlineItem) {
    scrollEditorToLine(item.line);
    scrollViewerToHeading(item.slug);
  }

  function insertToc() {
    const toc = buildToc(headings);
    if (!toc) return;
    const v = getEditorView();
    if (!v) return;
    const pos = v.state.selection.main.head;
    const insert = (pos > 0 && v.state.sliceDoc(0, pos).endsWith('\n') ? '' : '\n') + toc + '\n';
    v.dispatch({
      changes: { from: pos, insert: insert },
      selection: { anchor: pos + insert.length },
    });
  }
</script>

<aside class="outline" aria-label="Document outline">
  <div class="outline-header">
    <span class="outline-title">Outline</span>
    <button type="button" class="outline-toc" onclick={insertToc} title="Insert table of contents">TOC</button>
  </div>
  {#if headings.length === 0}
    <div class="outline-empty">No headings found</div>
  {:else}
    <nav class="outline-list">
      {#each headings as item (item.ordinal)}
        <button
          type="button"
          class="outline-item"
          class:level1={item.level === 1}
          class:level2={item.level === 2}
          class:level3={item.level === 3}
          class:level4={item.level === 4}
          class:level5={item.level === 5}
          class:level6={item.level === 6}
          onclick={() => scrollTo(item)}
          title={item.text}
        >
          {item.text}
        </button>
      {/each}
    </nav>
  {/if}
</aside>

<style>
  .outline {
    width: 240px;
    flex-shrink: 0;
    border-right: 1px solid var(--border);
    background: var(--panel-bg, var(--bg));
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .outline-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    border-bottom: 1px solid var(--border);
    font-weight: 600;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-secondary);
  }

  .outline-toc {
    background: none;
    border: 1px solid var(--border);
    color: var(--text);
    cursor: pointer;
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 4px;
    text-transform: none;
    letter-spacing: 0;
  }

  .outline-toc:hover {
    background: var(--dropdown-hover, rgba(128, 128, 128, 0.15));
  }

  .outline-empty {
    padding: 12px;
    color: var(--text-secondary);
    font-size: 12px;
  }

  .outline-list {
    overflow-y: auto;
    padding: 6px;
  }

  .outline-item {
    display: block;
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    color: var(--text);
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    line-height: 1.4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .outline-item:hover {
    background: var(--dropdown-hover, rgba(128, 128, 128, 0.15));
  }

  .outline-item.level1 { font-weight: 600; }
  .outline-item.level2 { padding-left: 16px; }
  .outline-item.level3 { padding-left: 28px; }
  .outline-item.level4 { padding-left: 40px; }
  .outline-item.level5 { padding-left: 52px; }
  .outline-item.level6 { padding-left: 64px; }
</style>