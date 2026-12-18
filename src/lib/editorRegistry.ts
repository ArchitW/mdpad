import { EditorView } from '@codemirror/view';

let current: EditorView | null = null;

export function setEditorView(view: EditorView | null): void {
  current = view;
}

export function getEditorView(): EditorView | null {
  return current;
}

export interface CursorPosition {
  line: number;
  column: number;
}

export function getCursorPosition(): CursorPosition | null {
  if (!current) return null;
  const pos = current.state.selection.main.head;
  const line = current.state.doc.lineAt(pos);
  return {
    line: line.number,
    column: pos - line.from + 1,
  };
}

export function scrollEditorToLine(lineNumber: number): void {
  if (!current) return;
  const line = current.state.doc.line(Math.min(Math.max(1, lineNumber), current.state.doc.lines));
  current.dispatch({
    effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
    selection: { anchor: line.from },
  });
}