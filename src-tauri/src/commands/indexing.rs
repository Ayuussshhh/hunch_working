//! Starting, pausing and following indexing.

use crate::app::index_jobs::{self, index_state_of, spawn_index, IndexState, IndexingFlag};
use std::sync::Arc;
use tauri::State;

/// Start machine indexing on a background thread — does not freeze the UI.
#[tauri::command]
pub fn index_files(
    app: tauri::AppHandle,
    flag: State<'_, Arc<IndexingFlag>>,
) -> Result<(), String> {
    spawn_index(app, flag.inner().clone())
}

#[tauri::command]
pub fn index_state(app: tauri::AppHandle) -> IndexState {
    index_state_of(&app)
}

#[tauri::command]
pub fn set_paused(app: tauri::AppHandle, paused: bool) -> IndexState {
    index_jobs::set_paused(&app, paused);
    index_state_of(&app)
}
