// src-tauri/src/lib.rs
use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{AppHandle, State};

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
async fn file_save_as(content: String, encoding: String, app: AppHandle) -> Result<String, String> {
    // This command is kept for compatibility but the frontend should use the dialog plugin directly
    Err("Use frontend dialog plugin".to_string())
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

#[tauri::command]
async fn spellcheck_check(_text: String, _language: String) -> Result<Vec<SpellError>, String> {
    // Placeholder implementation - will integrate with Hunspell
    // For now, return empty (no errors)
    Ok(vec![])
}

#[tauri::command]
async fn spellcheck_add_word(_word: String, _language: String) -> Result<(), String> {
    // Placeholder - will add to personal dictionary
    Ok(())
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
    };
    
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
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            config_get,
            config_set,
            file_open,
            file_save,
            file_save_as,
            file_exists,
            cli_args,
            spellcheck_check,
            spellcheck_add_word,
            spellcheck_dictionaries,
            recent_get,
            recent_add,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}