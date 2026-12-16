import { escapeRegExp } from './search';

export function clearHighlights(root: HTMLElement): void {
  const marks = Array.from(root.querySelectorAll('mark[data-mdpad-search]'));
  for (const mark of marks) {
    const parent = mark.parentNode;
    if (!parent) continue;
    parent.replaceChild(document.createTextNode(mark.textContent ?? ''), mark);
    parent.normalize();
  }
}

export function highlightMatches(root: HTMLElement, query: string, caseSensitive: boolean): number {
  clearHighlights(root);
  if (!query) return 0;

  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(escapeRegExp(query), flags);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = (node as Text).parentElement;
      if (parent && (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    nodes.push(node as Text);
    node = walker.nextNode();
  }

  let count = 0;
  for (const textNode of nodes) {
    const text = textNode.nodeValue ?? '';
    regex.lastIndex = 0;
    if (!regex.test(text)) continue;
    regex.lastIndex = 0;

    const fragment = document.createDocumentFragment();
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > last) {
        fragment.appendChild(document.createTextNode(text.slice(last, match.index)));
      }
      const mark = document.createElement('mark');
      mark.dataset.mdpadSearch = 'true';
      mark.textContent = match[0];
      fragment.appendChild(mark);
      count++;
      last = match.index + match[0].length;
      if (match[0].length === 0) regex.lastIndex++;
    }
    if (last < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(last)));
    }
    textNode.parentNode?.replaceChild(fragment, textNode);
  }

  return count;
}