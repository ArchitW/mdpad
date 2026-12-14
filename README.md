# mdpad

A lightweight Markdown editor and viewer for Debian-based Linux (Ubuntu, Linux Mint, Debian).

Most Markdown apps are Electron shells around a web page: slow to start, heavy on memory, and poorly integrated with the desktop. mdpad is a native app built with [Tauri 2](https://v2.tauri.app), Rust, and Svelte 5. It starts fast, uses little memory, follows your system theme, and behaves like a normal Linux application — open a `.md` file from your file manager and it just works.

## Features

- **Three views** — Editor, Viewer, and Split (live preview) with a draggable divider
- **Fast editor** — CodeMirror 6 with Markdown syntax highlighting, word wrap, and optional line numbers
- **Correct rendering** — GitHub Flavored Markdown via markdown-it: tables, task lists, footnotes, heading anchors, and syntax-highlighted code blocks
- **Safe by default** — rendered HTML is sanitized with DOMPurify
- **Light / Dark / System themes** — follows your desktop setting or your choice
- **Your fonts** — separate editor and UI font family, size, and line height
- **Keyboard-first** — shortcuts for every common action (see table below)
- **Recent files** and a status bar with word/char count, encoding, and view mode

## Install

### Build from source

You need Node.js 18+, Rust (stable), and the [Tauri Linux prerequisites](https://v2.tauri.app/start/prerequisites/#linux) (WebKitGTK 4.1, GTK 3, and related development libraries).

```bash
git clone https://github.com/ArchitW/mdpad.git
cd mdpad
npm install
npm run tauri:build
```

On Debian-based systems this produces a `.deb` package at:

```
src-tauri/target/release/bundle/deb/mdpad_0.1.0_amd64.deb
```

Install it with:

```bash
sudo apt install ./src-tauri/target/release/bundle/deb/mdpad_0.1.0_amd64.deb
```

The package depends on `hunspell` and `hunspell-en-us` for spellchecking.

## Usage

```bash
mdpad notes.md            # open a file
mdpad --view editor notes.md
mdpad --split notes.md
mdpad --readonly notes.md
mdpad --new
```

| Option | Description |
|---|---|
| `--view <editor\|viewer\|split>` | Initial view mode |
| `--edit` / `--editor` | Start in editor view |
| `--split` | Start in split view |
| `--readonly` | Open read-only in viewer |
| `--new` | Start with a new empty document |

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+O` | Open file |
| `Ctrl+N` | New document |
| `Ctrl+S` | Save |
| `Ctrl+Shift+S` | Save as |
| `Ctrl+F` | Find |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | Editor / Viewer / Split view |
| `Ctrl+,` | Settings |
| `F11` | Fullscreen |
| `Esc` | Close find bar / settings |

## Settings

Settings are stored in `~/.config/mdpad/config.json` and recent files in `~/.local/share/mdpad/recent.json`. Open Settings with `Ctrl+,` or the toolbar button to change theme, default view, fonts, Markdown options (GFM, footnotes, raw HTML, sanitization), and spellcheck language.

## Development

```bash
npm install          # install frontend dependencies
npm run tauri:dev    # run the app with hot reload (Vite dev server on :1420)
npm run build        # build the frontend only
npm run check        # typecheck (svelte-check + tsc)
cargo check --manifest-path src-tauri/Cargo.toml   # check the Rust backend
```

### Project structure

```
src/
  components/   Editor, Viewer, SplitView, Toolbar, StatusBar, SearchBar, SettingsModal
  stores/       document, settings, ui, search state (Svelte 5 runes)
  lib/          markdown rendering, theming, search, spellcheck, files, shortcuts
src-tauri/
  src/lib.rs    Tauri commands: config, file I/O, recent files, spellcheck, CLI args
```

## Roadmap

- **Phase 2 (MVP):** full spellcheck with system Hunspell dictionaries, `.deb` release testing
- **Phase 3 (Polish):** scroll sync in split view, right-click context menus, copy-code-block button, external-change detection with file watcher
- **Phase 4 (Advanced):** Mermaid diagrams, math rendering, PDF/HTML export, tabs, document outline

## Contributing

Issues and pull requests are welcome. Keep changes small and focused, follow the existing patterns (Svelte 5 runes, Tauri commands, stores for shared state), and make sure `npm run check` and `cargo check` pass before submitting. Do not add heavy UI libraries or Electron-style dependencies — staying lightweight is the point of the project.

## License

MIT — see [LICENSE](LICENSE).
