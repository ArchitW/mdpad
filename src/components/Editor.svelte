// src/components/Editor.svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, lineNumbers, highlightActiveLineGutter } from '@codemirror/view';
  import { EditorState, Compartment, StateField, StateEffect, type Extension } from '@codemirror/state';
  import { RangeSetBuilder } from '@codemirror/state';
  import { Decoration, type DecorationSet } from '@codemirror/view';
  import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
  import { highlightSelectionMatches } from '@codemirror/search';
  import { history } from '@codemirror/commands';
  import { autocompletion } from '@codemirror/autocomplete';
  import { settingsStore } from '../stores/settingsStore';
  import { documentStore } from '../stores/documentStore';
  import { setEditorView } from '../lib/editorRegistry';
  import { checkSpelling, type SpellError } from '../lib/spellcheck';

  let editorDiv: HTMLDivElement;
  let view = $state<EditorView | null>(null);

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

  function createEditorState(): EditorState {
    const extensions: Extension[] = [
      EditorView.lineWrapping,
      highlightSelectionMatches(),
      history(),
      markdownCompartment.of(markdown({ base: markdownLanguage, codeLanguages: [] })),
      autocompletion(),
      configCompartment.of([]),
      spellField,
      EditorView.updateListener.of((update) => {
        if (update.docChanged && view) {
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
    const language = spell.language;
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
      view.dispatch({
        changes: { from: 0, to: current.length, insert: content },
      });
    }
  });
</script>

<div bind:this={editorDiv} class="editor-container"></div>