// src/components/Editor.svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, lineNumbers, highlightActiveLineGutter } from '@codemirror/view';
  import { EditorState, Compartment, StateField, StateEffect, type Extension } from '@codemirror/state';
  import { RangeSetBuilder } from '@codemirror/state';
  import { Decoration, type DecorationSet } from '@codemirror/view';
  import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
  import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
  import { tags as t } from '@lezer/highlight';
  import { highlightSelectionMatches } from '@codemirror/search';
  import { history, selectAll } from '@codemirror/commands';
  import { autocompletion } from '@codemirror/autocomplete';
  import { settingsStore } from '../stores/settingsStore.svelte.ts';
  import { documentStore } from '../stores/documentStore.svelte.ts';
  import { searchStore } from '../stores/searchStore.svelte.ts';
  import { setEditorView, getEditorView } from '../lib/editorRegistry';
  import { checkSpelling, spellcheckSuggest, type SpellError } from '../lib/spellcheck';
  import ContextMenu, { type MenuItem } from './ContextMenu.svelte';

  let editorDiv: HTMLDivElement;
  let view = $state<EditorView | null>(null);
  let applyingProgrammatic = false;

  const setSpellErrors = StateEffect.define<SpellError[]>();

  const spellField = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(value, tr) {
      value = value.map(tr.changes);
      for (const effect of tr.effects) {
        if (effect.is(setSpellErrors)) {
          const builder = new RangeSetBuilder<Decoration>();
          const sorted = [...effect.value].sort((a, b) => a.start - b.start);
          let prevEnd = -1;
          for (const error of sorted) {
            if (error.start >= prevEnd) {
              builder.add(error.start, error.end, Decoration.mark({ class: 'cm-spell-error' }));
              prevEnd = error.end;
            }
          }
          return builder.finish();
        }
      }
      return value;
    },
    provide: (f) => EditorView.decorations.from(f),
  });

  const markdownCompartment = new Compartment();
  const configCompartment = new Compartment();

  const markdownHighlight = HighlightStyle.define([
    { tag: t.heading, color: 'var(--syntax-heading)', fontWeight: 'bold' },
    { tag: t.strong, fontWeight: 'bold' },
    { tag: t.emphasis, fontStyle: 'italic' },
    { tag: t.strikethrough, textDecoration: 'line-through' },
    { tag: [t.link, t.url], color: 'var(--syntax-link)' },
    { tag: t.monospace, color: 'var(--syntax-code)' },
    { tag: t.quote, color: 'var(--syntax-quote)', fontStyle: 'italic' },
    { tag: [t.list, t.contentSeparator], color: 'var(--syntax-marker)' },
    { tag: [t.meta, t.processingInstruction, t.labelName], color: 'var(--syntax-meta)' },
  ]);

  function createEditorState(): EditorState {
    const extensions: Extension[] = [
      EditorView.lineWrapping,
      highlightSelectionMatches(),
      history(),
      markdownCompartment.of(markdown({ base: markdownLanguage, codeLanguages: [] })),
      syntaxHighlighting(markdownHighlight),
      autocompletion(),
      configCompartment.of([]),
      spellField,
      EditorView.updateListener.of((update) => {
        if (update.docChanged && view) {
          if (applyingProgrammatic) return;
          documentStore.setContent(view.state.doc.toString());
        }
      }),
    ];
    return EditorState.create({ doc: documentStore.content, extensions });
  }

  function updateConfig() {
    if (!view || !editorDiv) return;
    const s = settingsStore.settings.editor;
    const configExt: Extension[] = [];

    if (s.lineNumbers) {
      configExt.push(lineNumbers());
      configExt.push(highlightActiveLineGutter());
    }

    view.dispatch({
      effects: configCompartment.reconfigure(configExt),
    });

    const contentDiv = editorDiv.querySelector('.cm-content');
    if (contentDiv) {
      (contentDiv as HTMLElement).style.fontFamily = s.fontFamily;
      (contentDiv as HTMLElement).style.fontSize = `${s.fontSize}px`;
      (contentDiv as HTMLElement).style.lineHeight = String(s.lineHeight);
    }
    const scroller = editorDiv.querySelector('.cm-scroller');
    if (scroller) {
      (scroller as HTMLElement).style.lineHeight = String(s.lineHeight);
    }
  }

  function applyWordWrap() {
    const contentDiv = editorDiv?.querySelector('.cm-content');
    if (contentDiv) {
      (contentDiv as HTMLElement).style.whiteSpace = settingsStore.settings.editor.wordWrap ? 'pre-wrap' : 'pre';
    }
  }

  onMount(() => {
    const editor = new EditorView({
      state: createEditorState(),
      parent: editorDiv,
    });
    view = editor;
    setEditorView(editor);
    updateConfig();
    applyWordWrap();
  });

  onDestroy(() => {
    setEditorView(null);
    view?.destroy();
    view = null;
  });

  $effect(() => {
    if (view) {
      updateConfig();
      applyWordWrap();
    }
  });

  $effect(() => {
    const v = view;
    if (!v) return;
    const content = documentStore.content;
    const spell = settingsStore.settings.spellcheck;
    if (!spell.enabled) {
      v.dispatch({ effects: setSpellErrors.of([]) });
      return;
    }
    const tab = documentStore.activeTab;
    const language = tab?.language ?? spell.language;
    const timer = setTimeout(() => {
      checkSpelling(content, language).then((errors) => {
        if (view && view.state.doc.toString() === content) {
          view.dispatch({ effects: setSpellErrors.of(errors) });
        }
      });
    }, 500);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    const content = documentStore.content;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== content) {
      applyingProgrammatic = true;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: content },
      });
      applyingProgrammatic = false;
    }
  });

  type ContextMenuState = { x: number; y: number; items: MenuItem[] } | null;
  let contextMenu = $state<ContextMenuState>(null);

  function wordAtCursor(v: EditorView): { word: string; from: number; to: number } | null {
    const pos = v.state.selection.main.head;
    const line = v.state.doc.lineAt(pos);
    const col = pos - line.from;
    const before = line.text.slice(0, col);
    const after = line.text.slice(col);
    const mBefore = before.match(/([\w'-]*)$/);
    const mAfter = after.match(/^([\w'-]*)/);
    const word = (mBefore?.[1] ?? '') + (mAfter?.[1] ?? '');
    if (!word) return null;
    return {
      word,
      from: line.from + col - (mBefore?.[1]?.length ?? 0),
      to: line.from + col + (mAfter?.[1]?.length ?? 0),
    };
  }

  async function copySelection(v: EditorView): Promise<void> {
    const sel = v.state.selection.main;
    if (sel.empty) return;
    try {
      await navigator.clipboard.writeText(v.state.sliceDoc(sel.from, sel.to));
    } catch (err) {
      console.error('Copy failed:', err);
    }
  }

  async function cutSelection(v: EditorView): Promise<void> {
    const sel = v.state.selection.main;
    if (sel.empty) return;
    try {
      await navigator.clipboard.writeText(v.state.sliceDoc(sel.from, sel.to));
    } catch (err) {
      console.error('Cut copy failed:', err);
    }
    v.dispatch({ changes: { from: sel.from, to: sel.to, insert: '' } });
  }

  async function pasteAt(v: EditorView): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const sel = v.state.selection.main;
        v.dispatch({ changes: { from: sel.from, to: sel.to, insert: text } });
      }
    } catch (err) {
      console.error('Paste failed:', err);
    }
  }

  async function handleContextMenu(e: MouseEvent) {
    const v = getEditorView();
    if (!v) return;
    const items: MenuItem[] = [
      { label: 'Cut', action: () => void cutSelection(v) },
      { label: 'Copy', action: () => void copySelection(v) },
      { label: 'Paste', action: () => void pasteAt(v) },
      { label: 'Select All', action: () => selectAll(v), separatorBefore: true },
      { label: 'Find…', action: () => searchStore.open(), separatorBefore: true },
    ];
    const word = wordAtCursor(v);
    if (word && settingsStore.settings.spellcheck.enabled) {
      const suggestions = await spellcheckSuggest(word.word, settingsStore.settings.spellcheck.language);
      if (suggestions.length > 0) {
        items.push({ label: `Spelling: ${word.word}`, action: () => {}, separatorBefore: true });
        for (const s of suggestions) {
          items.push({
            label: s,
            action: () => v.dispatch({ changes: { from: word.from, to: word.to, insert: s } }),
          });
        }
      }
    }
    contextMenu = { x: e.clientX, y: e.clientY, items };
  }
</script>

<div bind:this={editorDiv} class="editor-container" role="textbox" aria-multiline="true" aria-label="Editor" tabindex="-1" oncontextmenu={handleContextMenu}></div>

{#if contextMenu}
  <ContextMenu x={contextMenu.x} y={contextMenu.y} items={contextMenu.items} onClose={() => (contextMenu = null)} />
{/if}