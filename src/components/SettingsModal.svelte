// src/components/SettingsModal.svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { settingsStore } from '../stores/settingsStore.svelte.ts';
  import { uiStore } from '../stores/uiStore.svelte.ts';
  import { getAvailableDictionaries, getInstalledDictionaries, installLanguage } from '../lib/spellcheck';
  import { loadPlugins, EXAMPLE_PLUGINS, isPluginEnabled, type PluginInfo } from '../lib/plugins';

  let availableLanguages: string[] = $state(['en_US']);
  let installedLanguages: string[] = $state([]);
  let pluginList: PluginInfo[] = $state([]);

  const UI_FONT_FAMILIES = [
    'system-ui',
    'sans-serif',
    'serif',
    'monospace',
    'ui-monospace',
    'Segoe UI',
    'Helvetica Neue',
    'Georgia',
  ];

  const EDITOR_FONT_FAMILIES = [
    'monospace',
    "'Cascadia Code'",
    "'Fira Code'",
    "'JetBrains Mono'",
    'Consolas',
    'Courier New',
  ];

  function fontOptions(current: string, common: string[]): string[] {
    return [current, ...common.filter((f) => f !== current)];
  }


  onMount(async () => {
    availableLanguages = await getAvailableDictionaries();
    installedLanguages = await getInstalledDictionaries();
    const diskPlugins = await loadPlugins();
    const seen = new Set<string>(EXAMPLE_PLUGINS.map((p) => p.id));
    pluginList = [...EXAMPLE_PLUGINS];
    for (const plugin of diskPlugins) {
      if (!seen.has(plugin.id)) {
        seen.add(plugin.id);
        pluginList = [...pluginList, plugin];
      }
    }
  });

  function handleClose() {
    uiStore.closeSettings();
  }

  function handleReset() {
    if (confirm('Reset all settings to defaults?')) {
      settingsStore.reset();
    }
  }

  function updateEditor<K extends keyof typeof settingsStore.settings.editor>(
    key: K,
    value: (typeof settingsStore.settings.editor)[K]
  ) {
    settingsStore.updateNested('editor', key, value);
  }

  function updateUI<K extends keyof typeof settingsStore.settings.ui>(
    key: K,
    value: (typeof settingsStore.settings.ui)[K]
  ) {
    settingsStore.updateNested('ui', key, value);
  }

  function updateMarkdown<K extends keyof typeof settingsStore.settings.markdown>(
    key: K,
    value: (typeof settingsStore.settings.markdown)[K]
  ) {
    settingsStore.updateNested('markdown', key, value);
  }

  function updateSpellcheck<K extends keyof typeof settingsStore.settings.spellcheck>(
    key: K,
    value: (typeof settingsStore.settings.spellcheck)[K]
  ) {
    settingsStore.updateNested('spellcheck', key, value);
  }

  function togglePlugin(id: string, checked: boolean) {
    const plugins = { ...settingsStore.settings.plugins };
    if (checked) {
      plugins[id] = true;
    } else {
      delete plugins[id];
    }
    settingsStore.update('plugins', plugins);
  }

  async function installLanguageButton(lang: string) {
    await installLanguage(lang);
    installedLanguages = await getInstalledDictionaries();
  }

  function updateFiles<K extends keyof typeof settingsStore.settings.files>(
    key: K,
    value: (typeof settingsStore.settings.files)[K]
  ) {
    settingsStore.updateNested('files', key, value);
  }

  function updateTheme(value: 'light' | 'dark' | 'sublime') {
    settingsStore.update('theme', value);
    uiStore.setTheme(value);
  }

  function updateViewMode(value: 'editor' | 'viewer' | 'split') {
    settingsStore.update('viewMode', value);
    uiStore.setViewMode(value);
  }
</script>

{#if uiStore.settingsOpen}
  <div class="modal-overlay" onclick={(e) => { if (e.target === e.currentTarget) handleClose(); }} onkeydown={(e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') handleClose(); }} role="button" tabindex="0" aria-label="Close settings">
    <div class="modal" role="dialog" aria-label="Settings" aria-modal="true" tabindex="-1">
      <div class="modal-header">
        <h2>Settings</h2>
        <button onclick={handleClose} class="close-btn" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <section>
          <h3>Appearance</h3>
          <div class="setting-row">
            <label for="theme">Theme</label>
            <select
              id="theme"
              value={settingsStore.settings.theme}
              onchange={(e) => updateTheme((e.target as HTMLSelectElement).value as 'light' | 'dark' | 'sublime')}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="sublime">Sublime</option>
            </select>
          </div>

          <div class="setting-row">
            <label for="viewMode">Default View</label>
            <select
              id="viewMode"
              value={settingsStore.settings.viewMode}
              onchange={(e) => updateViewMode((e.target as HTMLSelectElement).value as 'editor' | 'viewer' | 'split')}
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
              <option value="split">Split</option>
            </select>
          </div>

          <div class="setting-row">
            <label for="uiFont">UI Font Family</label>
            <select
              id="uiFont"
              value={settingsStore.settings.ui.fontFamily}
              onchange={(e) => updateUI('fontFamily', (e.target as HTMLSelectElement).value)}
            >
              {#each fontOptions(settingsStore.settings.ui.fontFamily, UI_FONT_FAMILIES) as font}
                <option value={font}>{font}</option>
              {/each}
            </select>
          </div>

          <div class="setting-row">
            <label for="uiFontSize">UI Font Size</label>
            <input
              id="uiFontSize"
              type="number"
              min="10"
              max="24"
              value={settingsStore.settings.ui.fontSize}
              oninput={(e) => updateUI('fontSize', parseInt((e.target as HTMLInputElement).value))}
            />
          </div>
        </section>

        <section>
          <h3>Editor</h3>
          <div class="setting-row">
            <label for="editorFont">Editor Font Family</label>
            <select
              id="editorFont"
              value={settingsStore.settings.editor.fontFamily}
              onchange={(e) => updateEditor('fontFamily', (e.target as HTMLSelectElement).value)}
            >
              {#each fontOptions(settingsStore.settings.editor.fontFamily, EDITOR_FONT_FAMILIES) as font}
                <option value={font}>{font}</option>
              {/each}
            </select>
          </div>

          <div class="setting-row">
            <label for="editorFontSize">Editor Font Size</label>
            <input
              id="editorFontSize"
              type="number"
              min="10"
              max="24"
              value={settingsStore.settings.editor.fontSize}
              oninput={(e) => updateEditor('fontSize', parseInt((e.target as HTMLInputElement).value))}
          />
          </div>

          <div class="setting-row">
            <label for="editorLineHeight">Line Height</label>
            <input
              id="editorLineHeight"
              type="number"
              step="0.1"
              min="1"
              max="3"
              value={settingsStore.settings.editor.lineHeight}
              oninput={(e) => updateEditor('lineHeight', parseFloat((e.target as HTMLInputElement).value))}
            />
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.editor.wordWrap}
                onchange={(e) => updateEditor('wordWrap', (e.target as HTMLInputElement).checked)}
              />
              Word Wrap
            </label>
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.editor.lineNumbers}
                onchange={(e) => updateEditor('lineNumbers', (e.target as HTMLInputElement).checked)}
              />
              Line Numbers
            </label>
          </div>
        </section>

        <section>
          <h3>Markdown</h3>
          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.markdown.sanitizeHtml}
                onchange={(e) => updateMarkdown('sanitizeHtml', (e.target as HTMLInputElement).checked)}
              />
              Sanitize HTML (recommended)
            </label>
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.markdown.enableGfm}
                onchange={(e) => updateMarkdown('enableGfm', (e.target as HTMLInputElement).checked)}
              />
              GitHub Flavored Markdown
            </label>
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.markdown.enableFootnotes}
                onchange={(e) => updateMarkdown('enableFootnotes', (e.target as HTMLInputElement).checked)}
              />
              Footnotes
            </label>
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.markdown.enableRawHtml}
                onchange={(e) => updateMarkdown('enableRawHtml', (e.target as HTMLInputElement).checked)}
              />
              Raw HTML (⚠️ security risk)
            </label>
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.markdown.enableMermaid}
                onchange={(e) => updateMarkdown('enableMermaid', (e.target as HTMLInputElement).checked)}
              />
              Mermaid Diagrams
            </label>
          </div>

          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.markdown.enableMath}
                onchange={(e) => updateMarkdown('enableMath', (e.target as HTMLInputElement).checked)}
              />
              Math (KaTeX)
            </label>
          </div>
        </section>

        <section>
          <h3>Spellcheck</h3>
          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.spellcheck.enabled}
                onchange={(e) => updateSpellcheck('enabled', (e.target as HTMLInputElement).checked)}
              />
              Enable Spellcheck
            </label>
          </div>

          <div class="setting-row">
            <label for="language">Language</label>
            <select
              id="language"
              value={settingsStore.settings.spellcheck.language}
              onchange={(e) => updateSpellcheck('language', (e.target as HTMLSelectElement).value)}
            >
              {#each availableLanguages as lang}
                <option value={lang}>{lang}</option>
              {/each}
            </select>
          </div>
          {#each availableLanguages as lang}
            {#if !installedLanguages.includes(lang)}
              <div class="setting-row">
                <button onclick={() => installLanguageButton(lang)}>Install {lang}</button>
              </div>
            {/if}
          {/each}
        </section>

        <section>
          <h3>Plugins</h3>
          {#each pluginList as plugin}
            <div class="setting-row">
              <label>
                <input
                  type="checkbox"
                  checked={isPluginEnabled(plugin.id, settingsStore.settings)}
                  onchange={(e) => togglePlugin(plugin.id, (e.target as HTMLInputElement).checked)}
                />
                {plugin.name}
              </label>
              <span>{plugin.kind}</span>
              <div class="plugin-description">{plugin.description}</div>
            </div>
          {/each}
        </section>

        <section>
          <h3>Files</h3>
          <div class="setting-row checkbox">
            <label>
              <input
                type="checkbox"
                checked={settingsStore.settings.files.restoreLastFile}
                onchange={(e) => updateFiles('restoreLastFile', (e.target as HTMLInputElement).checked)}
              />
              Restore Last File on Startup
            </label>
          </div>

          <div class="setting-row">
            <label for="encoding">Default Encoding</label>
            <select
              id="encoding"
              value={settingsStore.settings.files.defaultEncoding}
              onchange={(e) => updateFiles('defaultEncoding', (e.target as HTMLSelectElement).value)}
            >
              <option value="utf-8">UTF-8</option>
              <option value="utf-16">UTF-16</option>
              <option value="latin1">Latin1</option>
            </select>
          </div>
        </section>
      </div>

      <div class="modal-footer">
        <button onclick={handleReset} class="btn-danger">Reset to Defaults</button>
        <button onclick={handleClose} class="btn-primary">Done</button>
      </div>
    </div>
  </div>
{/if}