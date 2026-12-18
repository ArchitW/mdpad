// src/lib/outline.ts
export interface OutlineItem {
  level: number;
  text: string;
  line: number;
  ordinal: number;
  slug: string;
}

const ATX = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const SETEXT_UNDERLINE = /^(=+|-+)\s*$/;

function cleanInline(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .trim();
}

export function extractHeadings(content: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  const lines = content.split('\n');
  const used = new Map<string, number>();
  let ordinal = 0;
  let pendingText: string | null = null;

  const add = (level: number, text: string, line: number) => {
    const base = anchorSlug(text);
    let slug = base;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    if (count > 1) slug = `${base}-${count - 1}`;
    items.push({ level, text, line, ordinal: ordinal++, slug });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const atx = line.match(ATX);
    if (atx) {
      const text = cleanInline(atx[2]);
      if (text) add(atx[1].length, text, i + 1);
      pendingText = null;
      continue;
    }

    if (pendingText !== null && SETEXT_UNDERLINE.test(line)) {
      const level = line.trim().startsWith('=') ? 1 : 2;
      add(level, pendingText, i);
      pendingText = null;
      continue;
    }

    if (line.trim() === '') {
      pendingText = null;
      continue;
    }

    if (!line.startsWith('#') && !line.startsWith('>') && !line.startsWith('-') && !line.startsWith('*') && !line.startsWith('+')) {
      pendingText = line.trim();
    } else {
      pendingText = null;
    }
  }

  return items;
}

export function buildToc(items: OutlineItem[]): string {
  if (items.length === 0) return '';
  const lines: string[] = [];
  for (const item of items) {
    const indent = '  '.repeat(Math.max(0, item.level - 1));
    lines.push(`${indent}- [${item.text}](#${item.slug})`);
  }
  return lines.join('\n');
}

// Mirrors markdown-it-anchor's default slugify so TOC links resolve in the viewer.
export function anchorSlug(text: string): string {
  return encodeURIComponent(String(text).trim().toLowerCase().replace(/\s+/g, '-'));
}

export function slugify(text: string): string {
  return anchorSlug(text);
}