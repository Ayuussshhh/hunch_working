//! The search bar's window, and pasting from it.

use crate::app::{paths::database_path, spotlight};
use crate::platform::paste;
use crate::{database, search};

#[tauri::command]
pub fn open_spotlight_window(app: tauri::AppHandle) {
    spotlight::show(&app, spotlight::SpotlightMode::Search);
}

/// Fits the search bar's window to its content.
#[tauri::command]
pub fn resize_spotlight(app: tauri::AppHandle, height: f64) {
    spotlight::resize(&app, height);
}

#[tauri::command]
pub fn hide_spotlight(app: tauri::AppHandle) {
    spotlight::hide(&app);
}

/// A search result to paste: the passage `chunk_id` of the file at `path`.
#[derive(serde::Deserialize)]
pub struct PasteItem {
    chunk_id: Option<i64>,
    path: String,
}

/// Paste search results into the app that was in front when Spotlight opened:
/// their passages as text, or the files as attachments. Only copies them when
/// there is no such app.
#[tauri::command]
pub async fn paste_hits(
    app: tauri::AppHandle,
    kind: paste::Kind,
    items: Vec<PasteItem>,
) -> Result<paste::Outcome, String> {
    let database = database_path(&app);
    tauri::async_runtime::spawn_blocking(move || {
        let content = match kind {
            paste::Kind::File => existing_files(items.into_iter().map(|i| i.path).collect())?,
            paste::Kind::Text => {
                let conn = database::open_connection(&database).map_err(|e| e.to_string())?;
                let passages = items
                    .into_iter()
                    .map(|item| {
                        let text = match item.chunk_id {
                            Some(id) => search::passage_text(&conn, id)?,
                            None => item.path.clone(),
                        };
                        Ok((item.path, text))
                    })
                    .collect::<Result<Vec<_>, String>>()?;
                paste::Content::Text(join_passages(&passages))
            }
        };
        paste::paste(content, || spotlight::hide(&app))
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Copy files, to paste into a folder, an email or a chat.
#[tauri::command]
pub async fn copy_files(paths: Vec<String>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || paste::copy(existing_files(paths)?))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn copy_text(text: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || paste::copy(paste::Content::Text(text)))
        .await
        .map_err(|e| e.to_string())?
}

/// The files to put on the clipboard, each once. An error names one that is gone.
fn existing_files(paths: Vec<String>) -> Result<paste::Content, String> {
    let mut files: Vec<String> = Vec::new();
    for path in paths {
        if !std::path::Path::new(&path).is_file() {
            return Err(format!("{} was moved or deleted.", file_name(&path)));
        }
        if !files.contains(&path) {
            files.push(path);
        }
    }
    if files.is_empty() {
        return Err("Nothing to copy.".into());
    }
    Ok(paste::Content::Files(files))
}

fn file_name(path: &str) -> &str {
    path.rsplit(['\\', '/']).next().unwrap_or(path)
}

/// One passage pastes as it is. Several each start with their file's name, so
/// the reader, or an AI assistant, can tell where each came from.
fn join_passages(passages: &[(String, String)]) -> String {
    match passages {
        [(_, text)] => text.clone(),
        _ => passages
            .iter()
            .map(|(path, text)| format!("From {}:\n{}", file_name(path), text.trim()))
            .collect::<Vec<_>>()
            .join("\n\n"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn several_passages_say_where_they_came_from() {
        let one = (
            r"C:\docs\Refunds.docx".to_string(),
            "30 days.\n".to_string(),
        );
        let two = (r"C:\docs\Terms.pdf".to_string(), "No fee.".to_string());
        assert_eq!(join_passages(&[one.clone()]), "30 days.\n");
        assert_eq!(
            join_passages(&[one, two]),
            "From Refunds.docx:\n30 days.\n\nFrom Terms.pdf:\nNo fee."
        );
    }

    #[test]
    fn files_are_checked_and_listed_once() {
        let here = std::env::current_exe()
            .unwrap()
            .to_string_lossy()
            .into_owned();
        assert_eq!(
            existing_files(vec![here.clone(), here.clone()]),
            Ok(paste::Content::Files(vec![here.clone()]))
        );
        assert_eq!(
            existing_files(vec![here, r"C:\nowhere\gone.pdf".into()]),
            Err("gone.pdf was moved or deleted.".into())
        );
    }
}
