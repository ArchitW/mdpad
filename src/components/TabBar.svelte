<script lang="ts">
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { X } from 'lucide-svelte';

  function closeTab(id: string, e: Event) {
    e.stopPropagation();
    documentStore.closeTab(id);
  }
</script>

<div class="tab-bar" role="tablist" aria-label="Open documents">
  {#each documentStore.tabs as tab (tab.id)}
    <div class="tab" class:active={tab.id === documentStore.activeTabId} role="tab" aria-selected={tab.id === documentStore.activeTabId}>
      <button class="tab-main" onclick={() => documentStore.setActiveTab(tab.id)} title={tab.path ?? 'Untitled'}>
        <span class="tab-title">{tab.path ? (tab.path.split('/').pop() || tab.path) : 'Untitled'}</span>
        {#if tab.modified}
          <span class="dirty-dot" aria-label="Unsaved changes"></span>
        {/if}
      </button>
      <button class="tab-close" onclick={(e) => closeTab(tab.id, e)} aria-label="Close tab">
        <X size={12} />
      </button>
    </div>
  {/each}
</div>

<style>
  .tab-bar {
    display: flex;
    align-items: stretch;
    gap: 2px;
    padding: 4px 8px 0 8px;
    background: var(--sidebar-bg, var(--bg-secondary, #1e1e1e));
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
    flex-shrink: 0;
  }

  .tab-bar button {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--text-secondary);
    cursor: pointer;
    font-size: 12px;
    white-space: nowrap;
    max-width: 220px;
  }

  .tab {
    display: flex;
    align-items: center;
    max-width: 220px;
    border-bottom: 2px solid transparent;
  }

  .tab.active {
    border-bottom-color: var(--accent);
  }

  .tab.active .tab-main {
    color: var(--text);
  }

  .tab-main {
    flex: 1;
    text-align: left;
    overflow: hidden;
  }

  .tab-bar button:hover {
    background: var(--button-hover);
  }

  .tab-title {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dirty-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--accent);
    flex-shrink: 0;
  }

  .tab-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-left: 4px;
    padding: 2px;
    border-radius: 4px;
    color: inherit;
    opacity: 0.6;
  }

  .tab-close:hover {
    opacity: 1;
    background: var(--button-hover);
  }
</style>