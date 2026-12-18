let viewerEl: HTMLElement | null = null;

export function setViewerElement(el: HTMLElement | null): void {
  viewerEl = el;
}

export function scrollViewerToHeading(slug: string): void {
  if (!viewerEl) return;
  const el = viewerEl.querySelector(`[id="${CSS.escape(slug)}"]`);
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}