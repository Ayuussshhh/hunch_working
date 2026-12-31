//! What `examples/benchmark.rs` needs from Hunch: index a folder and rank its
//! files for a search, with the same code the app runs. Nothing in the app uses
//! this, and it never opens the app's own index.

use crate::embeddings::{self, models};
use crate::indexer;
use crate::settings::{self, Settings};
use crate::{database, search};
use rusqlite::Connection;
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

/// Results the app asks for in one search (see `commands/search.rs`).
const LIMIT: usize = 40;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Mode {
    /// Search without the AI model, as Hunch works until it is downloaded.
    Keyword,
    /// Search as Hunch works with the AI model.
    Hybrid,
    /// The AI model alone. Hunch has no such mode; it shows what each half of
    /// hybrid search adds.
    Meaning,
}

pub struct Index {
    conn: Connection,
}

/// Load the AI model from `HUNCH_MODEL_DIR` or the app's folder. With
/// `download`, fetch the text model (about 575 MB) if it is not there.
pub fn load_model(download: bool) -> Result<(), String> {
    let local = PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or("LOCALAPPDATA is not set")?);
    let app_data = local.join("com.keystoneslab.hunch");
    embeddings::set_data_dir(&app_data, &[local.join("com.hp.files")]);
    if download && !embeddings::installed() {
        let dir = std::env::var_os("HUNCH_MODEL_DIR")
            .map_or_else(|| models::dir_in(&app_data), PathBuf::from);
        models::download(&dir, &[models::Part::Text], &|_, _| {}, &|| false)?;
    }
    embeddings::ensure_ready()
}

impl Index {
    /// Index `folder` into a new database at `database`. Returns how long
    /// reading the files took, without loading the model.
    pub fn build(folder: &Path, database: &Path) -> Result<(Self, Duration), String> {
        if database.exists() {
            return Err(format!("{} already exists", database.display()));
        }
        let conn = database::init(database, &[]).map_err(|e| e.to_string())?;
        let settings = Settings {
            roots: vec![folder.to_string_lossy().into_owned()],
            excludes: Vec::new(),
            watch: false,
            ocr: true,
        };
        settings::save(&conn, settings)?;
        let start = Instant::now();
        let report = indexer::index_machine_with_progress(&conn, |_| {})?;
        let time = start.elapsed();
        match report.first_error {
            Some(error) => Err(format!(
                "{} files could not be read. {error}",
                report.failed
            )),
            None => Ok((Self { conn }, time)),
        }
    }

    /// The names of the files found, best first, each once.
    pub fn search(&self, query: &str, mode: Mode) -> Result<Vec<String>, String> {
        let names: Vec<String> = match mode {
            Mode::Hybrid => search::search(&self.conn, query, LIMIT)?
                .into_iter()
                .map(|hit| hit.name)
                .collect(),
            Mode::Keyword => search::ranked_hits(&self.conn, query, &[], LIMIT)
                .map_err(|e| e.to_string())?
                .into_iter()
                .map(|hit| hit.name)
                .collect(),
            Mode::Meaning => self.by_meaning(&embeddings::encode_query(query)?)?,
        };
        let mut seen = std::collections::HashSet::new();
        Ok(names
            .into_iter()
            .filter(|name| seen.insert(name.clone()))
            .collect())
    }

    fn by_meaning(&self, query: &[f32]) -> Result<Vec<String>, String> {
        let load = || -> rusqlite::Result<Vec<(f32, String)>> {
            self.conn
                .prepare(
                    "SELECT v.embedding, d.name FROM gemma2_vectors v
                     JOIN chunks c ON c.id = v.chunk_id
                     JOIN documents d ON d.id = c.document_id ORDER BY c.id",
                )?
                .query_map([], |row| {
                    let score = row
                        .get_ref(0)?
                        .as_blob()?
                        .chunks_exact(4)
                        .zip(query)
                        .map(|(b, q)| f32::from_le_bytes([b[0], b[1], b[2], b[3]]) * q)
                        .sum();
                    Ok((score, row.get(1)?))
                })?
                .collect()
        };
        let mut scored = load().map_err(|e| e.to_string())?;
        scored.sort_by(|a, b| b.0.total_cmp(&a.0));
        scored.truncate(LIMIT);
        Ok(scored.into_iter().map(|(_, name)| name).collect())
    }
}

/// The most memory this process has used so far, in bytes.
#[cfg(windows)]
pub fn peak_memory() -> Option<u64> {
    use windows::Win32::System::ProcessStatus::{GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS};
    use windows::Win32::System::Threading::GetCurrentProcess;
    let mut counters = PROCESS_MEMORY_COUNTERS::default();
    let size = std::mem::size_of_val(&counters) as u32;
    // SAFETY: `counters` is a valid, writable struct of the size passed with it.
    unsafe { GetProcessMemoryInfo(GetCurrentProcess(), &mut counters, size) }.ok()?;
    Some(counters.PeakWorkingSetSize as u64)
}

#[cfg(not(windows))]
pub fn peak_memory() -> Option<u64> {
    None
}
