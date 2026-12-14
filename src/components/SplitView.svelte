// src/components/SplitView.svelte
<script lang="ts">
  import Editor from './Editor.svelte';
  import Viewer from './Viewer.svelte';
  import { uiStore } from '../stores/uiStore';

  let splitRatio = $state(50); // Percentage: 50% editor, 50% viewer
  let isDragging = $state(false);

  function handleMouseMove(e: MouseEvent) {
    if (!isDragging) return;
    const container = (e.target as HTMLElement).closest('.split-container') as HTMLElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    splitRatio = Math.max(20, Math.min(80, percentage));
  }

  function handleMouseDown(e: MouseEvent) {
    isDragging = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp, { once: true });
  }

  function handleMouseUp() {
    isDragging = false;
    document.removeEventListener('mousemove', handleMouseMove);
  }
</script>

<div class="split-container">
  {#if uiStore.viewMode === 'editor' || uiStore.viewMode === 'split'}
    <div
      class="split-panel editor-panel"
      style={uiStore.viewMode === 'split' ? `width: ${splitRatio}%` : 'width: 100%'}
    >
      <Editor />
    </div>
  {/if}

  {#if uiStore.viewMode === 'split'}
    <button
      class="split-resizer"
      onmousedown={handleMouseDown}
      aria-label="Resize split view"
      title="Drag to resize"
    >
      <span class="resizer-handle">⋮</span>
    </button>
  {/if}

  {#if uiStore.viewMode === 'viewer' || uiStore.viewMode === 'split'}
    <div
      class="split-panel viewer-panel"
      style={uiStore.viewMode === 'split' ? `width: ${100 - splitRatio}%` : 'width: 100%'}
    >
      <Viewer />
    </div>
  {/if}
</div>