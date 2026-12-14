// src/lib/search.ts
export function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findMatches(text: string, query: string, caseSensitive = false): { index: number; length: number }[] {
  if (!query) return [];

  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(escapeRegExp(query), flags);
  const matches: { index: number; length: number }[] = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    matches.push({ index: match.index, length: match[0].length });
    if (match.index === regex.lastIndex) {
      regex.lastIndex++;
    }
  }

  return matches;
}

export function highlightMatches(text: string, query: string, caseSensitive = false): string {
  if (!query) return text;

  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(escapeRegExp(query), flags);
  return text.replace(regex, '<mark>$&</mark>');
}

export function getContextAroundMatch(text: string, index: number, length: number, contextLength = 100): string {
  const start = Math.max(0, index - contextLength);
  const end = Math.min(text.length, index + length + contextLength);
  let context = text.slice(start, end);

  if (start > 0) context = '…' + context;
  if (end < text.length) context = context + '…';

  return context;
}