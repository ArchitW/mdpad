<script lang="ts">
  export interface MenuItem {
    label: string;
    action: () => void;
    separatorBefore?: boolean;
    disabled?: boolean;
  }

  let {
    x,
    y,
    items,
    onClose,
  }: {
    x: number;
    y: number;
    items: MenuItem[];
    onClose: () => void;
  } = $props();

  let menuEl = $state<HTMLDivElement | undefined>(undefined);

  $effect(() => {
    if (!menuEl) return;
    const rect = menuEl.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - rect.width - 8);
    const top = Math.min(y, window.innerHeight - rect.height - 8);
    menuEl.style.left = `${Math.max(8, left)}px`;
    menuEl.style.top = `${Math.max(8, top)}px`;

    const onOutside = (e: MouseEvent) => {
      if (!menuEl?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  });
</script>

<div class="context-menu" role="menu" bind:this={menuEl}>
  {#each items as item (item.label)}
    {#if item.separatorBefore}<div class="separator" role="separator"></div>{/if}
    <button
      role="menuitem"
      disabled={item.disabled}
      onclick={(e) => {
        e.stopPropagation();
        if (item.disabled) return;
        item.action();
        onClose();
      }}
    >
      {item.label}
    </button>
  {/each}
</div>

<style>
  .context-menu {
    position: fixed;
    z-index: 100;
    min-width: 180px;
    max-width: 320px;
    background: var(--dropdown-bg);
    color: var(--text);
    border: 1px solid var(--dropdown-border);
    border-radius: 8px;
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
    padding: 4px;
  }

  .context-menu button {
    display: block;
    width: 100%;
    text-align: left;
    padding: 7px 14px;
    background: none;
    border: none;
    border-radius: 6px;
    color: var(--text);
    cursor: pointer;
    font-size: 13px;
    font-family: inherit;
  }

  .context-menu button:hover:not(:disabled) {
    background: var(--dropdown-hover);
  }

  .context-menu button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .separator {
    height: 1px;
    margin: 4px 8px;
    background: var(--dropdown-border);
  }
</style>