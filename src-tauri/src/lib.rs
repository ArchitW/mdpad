// src-tauri/src/lib.rs
use anyhow::{Context, Result};
use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{Emitter, State};
use zspell::Dictionary;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Settings {
    #[serde(rename = "viewMode")]
    pub view_mode: String,
    pub theme: String,
    pub editor: EditorSettings,
    pub ui: UISettings,
    pub markdown: MarkdownSettings,
    pub spellcheck: SpellcheckSettings,
    pub files: FileSettings,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EditorSettings {
    #[serde(rename = "fontFamily")]
    pub font_family: String,
    #[serde(rename = "fontSize")]
    pub font_size: u32,
    #[serde(rename = "lineHeight")]
    pub line_height: f32,
    #[serde(rename = "wordWrap")]
    pub word_wrap: bool,
    #[serde(rename = "lineNumbers")]
    pub line_numbers: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UISettings {
    #[serde(rename = "fontFamily")]
    pub font_family: String,
    #[serde(rename = "fontSize")]
    pub font_size: u32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MarkdownSettings {
    #[serde(rename = "sanitizeHtml")]
    pub sanitize_html: bool,
    #[serde(rename = "enableGfm")]
    pub enable_gfm: bool,
    #[serde(rename = "enableFootnotes")]
    pub enable_footnotes: bool,
    #[serde(rename = "enableRawHtml")]
    pub enable_raw_html: bool,
    #[serde(rename = "enableMermaid")]
    pub enable_mermaid: bool,
    #[serde(rename = "enableMath")]
    pub enable_math: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SpellcheckSettings {
    pub enabled: bool,
    pub language: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FileSettings {
    #[serde(rename = "restoreLastFile")]
    pub restore_last_file: bool,
    #[serde(rename = "defaultEncoding")]
    pub default_encoding: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            view_mode: "split".to_string(),
            theme: "system".to_string(),
            editor: EditorSettings {
                font_family: "monospace".to_string(),
                font_size: 14,
                line_height: 1.6,
                word_wrap: true,
                line_numbers: false,
            },
            ui: UISettings {
                font_family: "system-ui".to_string(),
                font_size: 13,
            },
            markdown: MarkdownSettings {
                sanitize_html: true,
                enable_gfm: true,
                enable_footnotes: true,
                enable_raw_html: false,
                enable_mermaid: false,
                enable_math: false,
            },
            spellcheck: SpellcheckSettings {
                enabled: true,
                language: "en_US".to_string(),
            },
            files: FileSettings {
                restore_last_file: false,
                default_encoding: "utf-8".to_string(),
            },
        }
    }
}

#[derive(Debug, Serialize)]
pub struct FileOpenResult {
    pub path: String,
    pub content: String,
    pub encoding: String,
}

#[derive(Debug, Serialize)]
pub struct SpellError {
    pub word: String,
    pub start: usize,
    pub end: usize,
    pub suggestions: Vec<String>,
}

#[derive(Debug, Serialize, Clone)]
pub struct CliArgsResult {
    pub files: Vec<String>,
    pub view_mode: Option<String>,
    pub readonly: bool,
}

// Global state for CLI args
pub struct AppState {
    pub cli_args: Mutex<CliArgsResult>,
    pub config_cache: Mutex<Option<Settings>>,
    pub dict_cache: Mutex<HashMap<String, Dictionary>>,
    pub watcher: Mutex<Option<RecommendedWatcher>>,
}

fn get_config_path() -> Result<PathBuf> {
    let config_dir = dirs::config_dir()
        .context("Failed to get config directory")?
        .join("mdpad");
    std::fs::create_dir_all(&config_dir)?;
    Ok(config_dir.join("config.json"))
}

fn get_recent_path() -> Result<PathBuf> {
    let data_dir = dirs::data_dir()
        .context("Failed to get data directory")?
        .join("mdpad");
    std::fs::create_dir_all(&data_dir)?;
    Ok(data_dir.join("recent.json"))
}

fn load_settings() -> Result<Settings> {
    let path = get_config_path()?;
    if path.exists() {
        let content = std::fs::read_to_string(&path)?;
        let settings: Settings = serde_json::from_str(&content)
            .unwrap_or_default();
        Ok(settings)
    } else {
        Ok(Settings::default())
    }
}

fn save_settings(settings: &Settings) -> Result<()> {
    let path = get_config_path()?;
    let content = serde_json::to_string_pretty(settings)?;
    std::fs::write(path, content)?;
    Ok(())
}

// Tauri commands

#[tauri::command]
async fn config_get(state: State<'_, AppState>) -> Result<Settings, String> {
    let mut cache = state.config_cache.lock().map_err(|e| e.to_string())?;
    if cache.is_none() {
        *cache = Some(load_settings().map_err(|e| e.to_string())?);
    }
    Ok(cache.as_ref().unwrap().clone())
}

#[tauri::command]
async fn config_set(settings: Settings, state: State<'_, AppState>) -> Result<(), String> {
    save_settings(&settings).map_err(|e| e.to_string())?;
    let mut cache = state.config_cache.lock().map_err(|e| e.to_string())?;
    *cache = Some(settings);
    Ok(())
}

#[tauri::command]
async fn file_open(path: String) -> Result<FileOpenResult, String> {
    let content = std::fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read file: {}", e))?;
    Ok(FileOpenResult {
        path: path.clone(),
        content,
        encoding: "utf-8".to_string(),
    })
}

#[tauri::command]
async fn file_save(path: String, content: String, _encoding: String) -> Result<(), String> {
    std::fs::write(&path, content)
        .map_err(|e| format!("Failed to write file: {}", e))?;
    Ok(())
}

#[tauri::command]
async fn file_watch_start(
    path: String,
    app: tauri::AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    if let Some(old) = state.watcher.lock().map_err(|e| e.to_string())?.take() {
        drop(old);
    }
    *state.watcher.lock().map_err(|e| e.to_string())? = None;

    let target = Path::new(&path);
    let parent = target.parent().unwrap_or_else(|| Path::new("."));
    let file_name = target
        .file_name()
        .ok_or("Invalid file path")?
        .to_string_lossy()
        .to_string();

    let (tx, rx) = std::sync::mpsc::channel::<notify::Result<Event>>();
    let mut watcher =
        notify::RecommendedWatcher::new(tx, notify::Config::default()).map_err(|e| e.to_string())?;
    watcher
        .watch(parent, RecursiveMode::NonRecursive)
        .map_err(|e| e.to_string())?;
    *state.watcher.lock().map_err(|e| e.to_string())? = Some(watcher);

    let app_handle = app.clone();
    std::thread::spawn(move || {
        while let Ok(result) = rx.recv() {
            let Ok(event) = result else { continue };
            let relevant = event.paths.iter().any(|p| {
                p.file_name().map(|n| n.to_string_lossy() == file_name).unwrap_or(false)
            }) && matches!(
                event.kind,
                EventKind::Modify(_)
                    | EventKind::Create(_)
                    | EventKind::Remove(_)
            );
            if relevant {
                let _ = app_handle.emit("file-modified", &path);
            }
        }
    });
    Ok(())
}

#[tauri::command]
async fn file_watch_stop(state: State<'_, AppState>) -> Result<(), String> {
    if let Some(watcher) = state.watcher.lock().map_err(|e| e.to_string())?.take() {
        drop(watcher);
    }
    Ok(())
}

#[tauri::command]
async fn file_exists(path: String) -> Result<bool, String> {
    Ok(Path::new(&path).exists())
}

#[tauri::command]
async fn cli_args(state: State<'_, AppState>) -> Result<CliArgsResult, String> {
    let args = state.cli_args.lock().map_err(|e| e.to_string())?;
    Ok(args.clone())
}

fn personal_dict_path(language: &str) -> PathBuf {
    let dir = dirs::config_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("mdpad");
    dir.join(format!("personal_{}", language))
}

fn load_dictionary(language: &str) -> Result<Dictionary, String> {
    let dict_dir = Path::new("/usr/share/hunspell");
    let aff_path = dict_dir.join(format!("{}.aff", language));
    let dic_path = dict_dir.join(format!("{}.dic", language));
    let aff = std::fs::read_to_string(&aff_path)
        .map_err(|_| format!("No affix file for language {} at {:?}", language, aff_path))?;
    let dic = std::fs::read_to_string(&dic_path)
        .map_err(|_| format!("No dictionary file for language {} at {:?}", language, dic_path))?;
    let personal_path = personal_dict_path(language);
    let personal = std::fs::read_to_string(&personal_path).unwrap_or_default();

    zspell::DictBuilder::new()
        .config_str(&aff)
        .dict_str(&dic)
        .personal_str(&personal)
        .build()
        .map_err(|e| format!("Failed to parse dictionary {}: {}", language, e))
}

fn get_dictionary(state: &State<'_, AppState>, language: &str) -> Result<Dictionary, String> {
    let mut cache = state.dict_cache.lock().map_err(|e| e.to_string())?;
    if let Some(dict) = cache.get(language) {
        return Ok(dict.clone());
    }
    let dict = load_dictionary(language)?;
    cache.insert(language.to_string(), dict.clone());
    Ok(dict)
}

fn tokenize_words(text: &str) -> Vec<(usize, &str)> {
    let mut tokens: Vec<(usize, &str)> = Vec::new();
    let mut start: Option<usize> = None;
    let mut prev_alnum = false;

    for (i, ch) in text.char_indices() {
        let alnum = ch.is_alphanumeric();
        let joining_apostrophe = (ch == '\'' || ch == '\u{2019}') && prev_alnum;
        if alnum || joining_apostrophe {
            if start.is_none() && alnum {
                start = Some(i);
            }
        } else if let Some(s) = start {
            tokens.push((s, &text[s..i]));
            start = None;
        }
        prev_alnum = alnum;
    }
    if let Some(s) = start {
        tokens.push((s, &text[s..]));
    }
    tokens
}

const SPELLCHECK_ERROR_LIMIT: usize = 200;
const SUGGESTION_LIMIT: usize = 5;

fn collect_spell_errors(dict: &Dictionary, text: &str) -> Vec<SpellError> {
    let mut errors: Vec<SpellError> = Vec::new();
    for (byte_start, word) in tokenize_words(text) {
        if word.chars().all(|c| c.is_numeric()) {
            continue;
        }
        if dict.check_word(word) {
            continue;
        }
        let utf16_start: usize = text[..byte_start].chars().map(|c| c.len_utf16()).sum();
        let word_utf16_len: usize = word.chars().map(|c| c.len_utf16()).sum();
        let suggestions: Vec<String> = dict
            .entry(word)
            .suggest()
            .map(|v| v.into_iter().take(SUGGESTION_LIMIT).map(String::from).collect())
            .unwrap_or_default();
        errors.push(SpellError {
            word: word.to_string(),
            start: utf16_start,
            end: utf16_start + word_utf16_len,
            suggestions,
        });
        if errors.len() >= SPELLCHECK_ERROR_LIMIT {
            break;
        }
    }
    errors
}

#[tauri::command]
async fn spellcheck_check(text: String, language: String, state: State<'_, AppState>) -> Result<Vec<SpellError>, String> {
    let dict = get_dictionary(&state, &language)?;
    Ok(collect_spell_errors(&dict, &text))
}

#[tauri::command]
async fn spellcheck_add_word(word: String, language: String, state: State<'_, AppState>) -> Result<(), String> {
    let word = word.trim();
    if word.is_empty() {
        return Ok(());
    }
    let path = personal_dict_path(&language);
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let mut content = std::fs::read_to_string(&path).unwrap_or_default();
    if !content.is_empty() && !content.ends_with('\n') {
        content.push('\n');
    }
    content.push_str(word);
    content.push('\n');
    std::fs::write(&path, content).map_err(|e| e.to_string())?;

    state
        .dict_cache
        .lock()
        .map_err(|e| e.to_string())?
        .remove(&language);
    Ok(())
}

#[tauri::command]
async fn spellcheck_suggest(word: String, language: String, state: State<'_, AppState>) -> Result<Vec<String>, String> {
    let word = word.trim();
    if word.is_empty() {
        return Ok(Vec::new());
    }
    let dict = get_dictionary(&state, &language)?;
    if dict.check_word(word) {
        return Ok(Vec::new());
    }
    let suggestions: Vec<String> = dict
        .entry(word)
        .suggest()
        .map(|v| v.into_iter().take(SUGGESTION_LIMIT).map(String::from).collect())
        .unwrap_or_default();
    Ok(suggestions)
}

#[tauri::command]
async fn spellcheck_dictionaries() -> Result<Vec<String>, String> {
    // Check for available hunspell dictionaries
    let dict_dir = Path::new("/usr/share/hunspell");
    let mut dictionaries = vec!["en_US".to_string()];
    
    if dict_dir.exists() {
        if let Ok(entries) = std::fs::read_dir(dict_dir) {
            for entry in entries.flatten() {
                if let Some(name) = entry.file_name().to_str() {
                    if name.ends_with(".dic") {
                        let lang = name.trim_end_matches(".dic").to_string();
                        if !dictionaries.contains(&lang) {
                            dictionaries.push(lang);
                        }
                    }
                }
            }
        }
    }
    
    Ok(dictionaries)
}

#[tauri::command]
async fn recent_get() -> Result<Vec<String>, String> {
    let path = get_recent_path().map_err(|e| e.to_string())?;
    if path.exists() {
        let content = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
        let recent: Vec<String> = serde_json::from_str(&content).unwrap_or_default();
        Ok(recent)
    } else {
        Ok(vec![])
    }
}

#[tauri::command]
async fn recent_add(path: String) -> Result<(), String> {
    let recent_path = get_recent_path().map_err(|e| e.to_string())?;
    let mut recent: Vec<String> = if recent_path.exists() {
        let content = std::fs::read_to_string(&recent_path).map_err(|e| e.to_string())?;
        serde_json::from_str(&content).unwrap_or_default()
    } else {
        vec![]
    };
    
    // Remove if already exists
    recent.retain(|p| p != &path);
    // Add to front
    recent.insert(0, path);
    // Limit to 20 most recent
    recent.truncate(20);
    
    let content = serde_json::to_string_pretty(&recent).map_err(|e| e.to_string())?;
    std::fs::write(recent_path, content).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Parse CLI args
    let args: Vec<String> = std::env::args().collect();
    let mut files = Vec::new();
    let mut view_mode = None;
    let mut readonly = false;
    
    let mut i = 1;
    while i < args.len() {
        let arg = &args[i];
        match arg.as_str() {
            "--view" => {
                if i + 1 < args.len() {
                    view_mode = Some(args[i + 1].clone());
                    i += 2;
                } else {
                    i += 1;
                }
            }
            "--editor" => {
                view_mode = Some("editor".to_string());
                i += 1;
            }
            "--split" => {
                view_mode = Some("split".to_string());
                i += 1;
            }
            "--new" => {
                i += 1;
            }
            "--edit" => {
                view_mode = Some("editor".to_string());
                i += 1;
            }
            "--readonly" => {
                readonly = true;
                view_mode = Some("viewer".to_string());
                i += 1;
            }
            _ if arg.starts_with('-') => {
                i += 1;
            }
            _ => {
                files.push(arg.clone());
                i += 1;
            }
        }
    }
    
    let parsed_args = CliArgsResult {
        files,
        view_mode,
        readonly,
    };
    
    let state = AppState {
        cli_args: Mutex::new(parsed_args),
        config_cache: Mutex::new(None),
        dict_cache: Mutex::new(HashMap::new()),
        watcher: Mutex::new(None),
    };
    
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};

    fn setup_native_menu(app: &tauri::AppHandle) -> tauri::Result<()> {
        let new = MenuItem::with_id(app, "menu-new", "New", true, Some("CmdOrCtrl+N"))?;
        let open = MenuItem::with_id(app, "menu-open", "Open", true, Some("CmdOrCtrl+O"))?;
        let save = MenuItem::with_id(app, "menu-save", "Save", true, Some("CmdOrCtrl+S"))?;
        let save_as = MenuItem::with_id(app, "menu-save-as", "Save As", true, Some("CmdOrCtrl+Shift+S"))?;
        let exit = PredefinedMenuItem::quit(app, None)?;
        let file = Submenu::with_items(app, "File", true, &[&new, &open, &save, &save_as, &PredefinedMenuItem::separator(app)?, &exit])?;

        let undo = PredefinedMenuItem::undo(app, None)?;
        let redo = PredefinedMenuItem::redo(app, None)?;
        let cut = PredefinedMenuItem::cut(app, None)?;
        let copy = PredefinedMenuItem::copy(app, None)?;
        let paste = PredefinedMenuItem::paste(app, None)?;
        let select_all = PredefinedMenuItem::select_all(app, None)?;
        let edit = Submenu::with_items(app, "Edit", true, &[&undo, &redo, &PredefinedMenuItem::separator(app)?, &cut, &copy, &paste, &select_all])?;

        let settings = MenuItem::with_id(app, "menu-settings", "Settings...", true, Some("CmdOrCtrl+,"))?;
        let preferences = Submenu::with_items(app, "Preferences", true, &[&settings])?;

        let about = PredefinedMenuItem::about(app, None, None)?;
        let menu = Menu::with_items(app, &[&about, &file, &edit, &preferences])?;
        app.set_menu(menu)?;
        Ok(())
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .manage(state)
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            setup_native_menu(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            config_get,
            config_set,
            file_open,
            file_save,
            file_exists,
            file_watch_start,
            file_watch_stop,
            cli_args,
            spellcheck_check,
            spellcheck_add_word,
            spellcheck_suggest,
            spellcheck_dictionaries,
            recent_get,
            recent_add,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
#[cfg(test)]
mod tests {
    use super::*;

    fn load_en_us() -> Dictionary {
        let aff = std::fs::read_to_string("/usr/share/hunspell/en_US.aff")
            .expect("en_US.aff not found; install hunspell-en-us");
        let dic = std::fs::read_to_string("/usr/share/hunspell/en_US.dic")
            .expect("en_US.dic not found; install hunspell-en-us");
        zspell::DictBuilder::new()
            .config_str(&aff)
            .dict_str(&dic)
            .build()
            .expect("failed to build dictionary")
    }

    #[test]
    fn tokenize_keeps_contractions_and_splits_hyphens() {
        let tokens = tokenize_words("don't well-known isn’t 42");
        let words: Vec<&str> = tokens.iter().map(|(_, w)| *w).collect();
        assert_eq!(words, vec!["don't", "well", "known", "isn’t", "42"]);
    }

    #[test]
    fn tokenize_word_boundary_positions() {
        let tokens = tokenize_words("hello teh world");
        assert_eq!(tokens[0], (0, "hello"));
        assert_eq!(tokens[1], (6, "teh"));
        assert_eq!(tokens[2], (10, "world"));
    }

    #[test]
    fn check_dictionary_real_en_us() {
        let dict = load_en_us();
        assert!(dict.check_word("don't"));
        assert!(dict.check_word("running"));
        assert!(dict.check_word("hello"));
        assert!(!dict.check_word("teh"));
        assert!(!dict.check_word("missspelled"));
    }

    #[test]
    fn collect_errors_positions_are_utf16() {
        let dict = load_en_us();
        let errors = collect_spell_errors(&dict, "😀 teh");
        assert_eq!(errors.len(), 1);
        assert_eq!(errors[0].word, "teh");
        assert_eq!(errors[0].start, 3);
        assert_eq!(errors[0].end, 6);
        assert!(!errors[0].suggestions.is_empty());
    }

    #[test]
    fn numbers_are_skipped() {
        let dict = load_en_us();
        let errors = collect_spell_errors(&dict, "42 2026 100%");
        assert!(errors.is_empty());
    }
}
