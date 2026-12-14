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

  let editorDiv: HTMLDivElement;
  let view: EditorView;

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
      EditorView.updateListener.of((update: any) => {
        if (update.docChanged) {
          documentStore.setContent(update.state.doc.toString());
        }
      }),
    ];
    return EditorState.create({ doc: documentStore.content, extensions });
  }

  function updateConfig() {
    const s = settingsStore.settings.editor;
    const configExt: Extension[] = [];

    if (s.lineNumbers) {
      configExt.push(lineNumbers());
      configExt.push(highlightActiveLineGutter());
    }

    view.dispatch({
      effects: configCompartment.reconfigure(configExt),
    });

    // Apply font settings via CSS
    if (editorDiv && view) {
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
  }

  function applyWordWrap() {
    // CodeMirror handles word wrap via CSS
    const contentDiv = editorDiv?.querySelector('.cm-content');
    if (contentDiv) {
      (contentDiv as HTMLElement).style.whiteSpace = settingsStore.settings.editor.wordWrap ? 'pre-wrap' : 'pre';
    }
  }

  onMount(() => {
    view = new EditorView({
      state: createEditorState(),
      parent: editorDiv,
    });

    updateConfig();
    applyWordWrap();
  });

  onDestroy(() => {
    view?.destroy();
  });

  // Reactive updates for settings
  $: {
    if (view) {
      updateConfig();
      applyWordWrap();
    }
  }
</script>

<div bind:this={editorDiv} class="editor-container"></div>