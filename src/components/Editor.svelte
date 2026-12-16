// src/components/Editor.svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, lineNumbers, highlightActiveLineGutter } from '@codemirror/view';
  import { EditorState, Compartment, type Extension } from '@codemirror/state';
  import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
  import { highlightSelectionMatches } from '@codemirror/search';
  import { history } from '@codemirror/commands';
  import { autocompletion } from '@codemirror/autocomplete';
  import { settingsStore } from '../stores/settingsStore';
  import { documentStore } from '../stores/documentStore';
  import { setEditorView } from '../lib/editorRegistry';

  let editorDiv: HTMLDivElement;
  let view = $state<EditorView | null>(null);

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