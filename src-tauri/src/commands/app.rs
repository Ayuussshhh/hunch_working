//! The app itself: version, shortcuts, start at sign-in, quit.

use crate::app::{autostart, shortcuts, spotlight::SpotlightMode};
use crate::embeddings;
use serde::Serialize;

#[derive(Serialize)]
pub struct AppInfo {
    version: String,
    /// Keys of the registered Spotlight shortcut, such as ["Ctrl", "Win", "Space"].
    shortcut: Option<Vec<String>>,
    /// Keys of the registered paste shortcut, such as ["Alt", "Shift", "Space"].
    paste_shortcut: Option<Vec<String>>,
    /// Whether the user changed the shortcut from Hunch's default.
    shortcut_custom: bool,
    paste_shortcut_custom: bool,
    autostart: bool,
    /// Whether the AI model is downloaded.
    ai_installed: bool,
}

#[tauri::command]
pub fn app_info(app: tauri::AppHandle) -> AppInfo {
    AppInfo {
        version: app.package_info().version.to_string(),
        shortcut: shortcuts::keys(SpotlightMode::Search),
        paste_shortcut: shortcuts::keys(SpotlightMode::Paste),
        shortcut_custom: shortcuts::is_custom(&app, SpotlightMode::Search),
        paste_shortcut_custom: shortcuts::is_custom(&app, SpotlightMode::Paste),
        autostart: autostart::enabled(),
        ai_installed: embeddings::installed(),
    }
}

/// Change a global shortcut: keys such as "ctrl+alt+h", "" for off, or none for
/// Hunch's default.
#[tauri::command]
pub fn set_shortcut(
    app: tauri::AppHandle,
    mode: SpotlightMode,
    keys: Option<String>,
) -> Result<AppInfo, String> {
    shortcuts::change(&app, mode, keys)?;
    Ok(app_info(app))
}

/// Let go of the global shortcuts while Settings listens for new keys.
#[tauri::command]
pub fn record_shortcut(app: tauri::AppHandle, recording: bool) {
    if recording {
        shortcuts::suspend(&app);
    } else {
        shortcuts::resume(&app);
    }
}

/// Start Hunch minimized when the user signs in to Windows, or stop doing so.
#[tauri::command]
pub fn set_autostart(enabled: bool) -> Result<bool, String> {
    autostart::set(enabled)
}

#[tauri::command]
pub fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}
