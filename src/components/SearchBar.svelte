// src/components/SearchBar.svelte
<script lang="ts">
  import { searchStore } from '../stores/searchStore';
  import { uiStore } from '../stores/uiStore';

  let searchInput = $state<HTMLInputElement | undefined>(undefined);
  let replaceInput = $state<HTMLInputElement | undefined>(undefined);

  $effect(() => {
    if (searchStore.isOpen) {
      setTimeout(() => searchInput?.focus(), 0);
    }
  });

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
    if (uiStore.viewMode === 'viewer') {
      searchStore.nextViewerMatch();
    } else {
      // Editor search next - handled by CodeMirror
    }
  }

  function handlePrev() {
    if (uiStore.viewMode === 'viewer') {
      searchStore.prevViewerMatch();
    } else {
      // Editor search prev - handled by CodeMirror
    }
  }

  function handleReplace() {
    // Replace logic handled by Editor component
  }

  function handleReplaceAll() {
    // Replace all logic handled by Editor component
  }

  function handleClose() {
    searchStore.close();
  }

  const hasMatches = $derived(
    uiStore.viewMode === 'viewer' && searchStore.hasViewerMatches
  );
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
      {#if hasMatches}
        <span class="match-count">
          {searchStore.currentMatchIndex + 1} / {searchStore.viewerMatches.length}
        </span>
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
      <button onclick={handleReplace} class="small-btn">Replace</button>
      <button onclick={handleReplaceAll} class="small-btn">Replace All</button>
    </div>
  </div>
{/if}