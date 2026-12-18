// src/components/SearchBar.svelte
<script lang="ts">
  import { searchStore } from '../stores/searchStore.svelte.ts';
  import { uiStore } from '../stores/uiStore.svelte.ts';
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { getEditorView } from '../lib/editorRegistry';
  import { findMatches } from '../lib/search';
  import {
    SearchQuery,
    setSearchQuery,
    findNext,
    findPrevious,
    replaceNext,
    replaceAll,
  } from '@codemirror/search';

  let searchInput = $state<HTMLInputElement | undefined>(undefined);
  let replaceInput = $state<HTMLInputElement | undefined>(undefined);

  $effect(() => {
    if (searchStore.isOpen) {
      setTimeout(() => searchInput?.focus(), 0);
    }
  });

  const editorVisible = $derived(uiStore.viewMode === 'editor' || uiStore.viewMode === 'split');

  $effect(() => {
    const q = searchStore.query;
    const cs = searchStore.caseSensitive;
    const view = getEditorView();
    if (!view) return;
    view.dispatch({
      effects: setSearchQuery.of(new SearchQuery({ search: q, caseSensitive: cs })),
    });
  });

  const editorMatchCount = $derived(
    searchStore.query
      ? findMatches(documentStore.content, searchStore.query, searchStore.caseSensitive).length
      : 0
  );

  const matchTotal = $derived(editorVisible ? editorMatchCount : searchStore.viewerMatchCount);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      searchStore.close();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        handlePrev();
      } else {
        handleNext();
      }
    }
  }

  function handleNext() {
    if (editorVisible) {
      const view = getEditorView();
      if (view) findNext(view);
    } else {
      searchStore.nextViewerMatch();
    }
  }

  function handlePrev() {
    if (editorVisible) {
      const view = getEditorView();
      if (view) findPrevious(view);
    } else {
      searchStore.prevViewerMatch();
    }
  }

  function handleReplace() {
    if (!editorVisible) return;
    const view = getEditorView();
    if (view) replaceNext(view);
  }

  function handleReplaceAll() {
    if (!editorVisible) return;
    const view = getEditorView();
    if (view) replaceAll(view);
  }

  function handleClose() {
    searchStore.close();
  }
</script>

{#if searchStore.isOpen}
  <div class="searchbar" role="search">
    <div class="search-row">
      <input
        bind:this={searchInput}
        type="text"
        placeholder="Find..."
        value={searchStore.query}
        oninput={(e) => searchStore.setQuery((e.target as HTMLInputElement).value)}
        onkeydown={handleKeydown}
        class="search-input"
      />
      <label class="checkbox-label">
        <input
          type="checkbox"
          checked={searchStore.caseSensitive}
          onchange={(e) => searchStore.setCaseSensitive((e.target as HTMLInputElement).checked)}
        />
        Aa
      </label>
      {#if matchTotal > 0}
        {#if editorVisible}
          <span class="match-count">{matchTotal} match{matchTotal === 1 ? '' : 'es'}</span>
        {:else}
          <span class="match-count">
            {searchStore.currentMatchIndex + 1} / {matchTotal}
          </span>
        {/if}
      {/if}
      <button onclick={handlePrev} title="Previous (Shift+Enter)" class="icon-btn">↑</button>
      <button onclick={handleNext} title="Next (Enter)" class="icon-btn">↓</button>
      <button onclick={handleClose} title="Close (Esc)" class="icon-btn">✕</button>
    </div>

    <div class="search-row">
      <input
        bind:this={replaceInput}
        type="text"
        placeholder="Replace with..."
        value={searchStore.replaceQuery}
        oninput={(e) => searchStore.setReplaceQuery((e.target as HTMLInputElement).value)}
        onkeydown={handleKeydown}
        class="search-input"
      />
      <button onclick={handleReplace} class="small-btn" disabled={!editorVisible}>Replace</button>
      <button onclick={handleReplaceAll} class="small-btn" disabled={!editorVisible}>Replace All</button>
    </div>
  </div>
{/if}