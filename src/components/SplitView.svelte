// src/components/SplitView.svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import Editor from './Editor.svelte';
  import Viewer from './Viewer.svelte';
  import { uiStore } from '../stores/uiStore.svelte.ts';

  let splitRatio = $state(50); // Percentage: 50% editor, 50% viewer
  let isDragging = $state(false);
  let splitContainer = $state<HTMLDivElement | null>(null);

  function getScrollRatio(el: HTMLElement): number {
    const max = el.scrollHeight - el.clientHeight;
    return max > 0 ? el.scrollTop / max : 0;
  }

  function setScrollRatio(el: HTMLElement, ratio: number): void {
    const max = el.scrollHeight - el.clientHeight;
    if (max > 0) el.scrollTop = ratio * max;
  }

  onMount(() => {
    if (!splitContainer) return () => {};
    const panel: HTMLDivElement = splitContainer;

    function handleScroll(e: Event) {
      if (uiStore.viewMode !== 'split') return;
      const target = e.target as HTMLElement;
      const editorScroller = panel.querySelector('.editor-panel .cm-scroller') as HTMLElement | null;
      const viewerPanel = panel.querySelector('.viewer-panel') as HTMLElement | null;
      if (!editorScroller || !viewerPanel || editorScroller === viewerPanel) return;

      if (target === editorScroller) {
        const editorRatio = getScrollRatio(editorScroller);
        const viewerRatio = getScrollRatio(viewerPanel);
        if (Math.abs(editorRatio - viewerRatio) > 0.005) {
          setScrollRatio(viewerPanel, editorRatio);
        }
      } else if (target === viewerPanel) {
        const editorRatio = getScrollRatio(editorScroller);
        const viewerRatio = getScrollRatio(viewerPanel);
        if (Math.abs(editorRatio - viewerRatio) > 0.005) {
          setScrollRatio(editorScroller, viewerRatio);
        }
      }
    }

    panel.addEventListener('scroll', handleScroll, true);
    return () => {
      panel.removeEventListener('scroll', handleScroll, true);
    };
  });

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

<div bind:this={splitContainer} class="split-container">
  {#if uiStore.viewMode === 'editor' || uiStore.viewMode === 'split'}
    <div
      class="split-panel editor-panel"
      style={uiStore.viewMode === 'split' ? `width: ${splitRatio}%` : 'width: 50%'}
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

  {#if uiStore.viewMode === 'viewer' || uiStore.viewMode === 'split' || uiStore.viewMode === 'editor'}
    <div
      class="split-panel viewer-panel"
      style={uiStore.viewMode === 'split' ? `width: ${100 - splitRatio}%` : uiStore.viewMode === 'editor' ? 'width: 50%' : 'width: 100%'}
    >
      <Viewer />
    </div>
  {/if}
</div>