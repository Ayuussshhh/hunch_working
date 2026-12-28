//! Measures how well and how fast Hunch searches. docs/BENCHMARKS.md explains it.
//!
//!     cargo run --release --manifest-path src-tauri/Cargo.toml --example benchmark
//!
//! Options:
//!     --files <csv or folder>   what to index (default: benchmark/files.csv)
//!     --searches <csv>          what to search for (default: benchmark/searches.csv)
//!     --results <csv>           where every rank goes (default: benchmark/results.csv)
//!     --download-model          fetch the AI model first if it is missing (575 MB)

use files_lib::benchmark::{self, Index, Mode};
use serde::Deserialize;
use std::error::Error;
use std::path::{Path, PathBuf};

const MODES: [(Mode, &str); 3] = [
    (Mode::Keyword, "keyword"),
    (Mode::Hybrid, "hybrid"),
    (Mode::Meaning, "meaning"),
];
const TOP: usize = 5;

#[derive(Deserialize)]
struct SampleFile {
    file: String,
    text: String,
}

#[derive(Deserialize)]
struct Search {
    search_id: String,
    kind: String,
    search: String,
    /// The file that should be found. Several are separated by `;`, and the
    /// best placed one counts.
    right_file: String,
}

/// One search in one mode: where the right file came, and the first files.
struct Outcome {
    rank: Option<usize>,
    top: Vec<String>,
}

struct Options {
    files: PathBuf,
    searches: PathBuf,
    results: PathBuf,
    download_model: bool,
}

fn options() -> Result<Options, String> {
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).with_file_name("benchmark");
    let mut options = Options {
        files: data.join("files.csv"),
        searches: data.join("searches.csv"),
        results: data.join("results.csv"),
        download_model: false,
    };
    let mut args = std::env::args().skip(1);
    while let Some(arg) = args.next() {
        let mut path = || {
            args.next()
                .map(PathBuf::from)
                .ok_or(format!("{arg} needs a path"))
        };
        match arg.as_str() {
            "--files" => options.files = path()?,
            "--searches" => options.searches = path()?,
            "--results" => options.results = path()?,
            "--download-model" => options.download_model = true,
            _ => return Err(format!("Unknown option {arg}")),
        }
    }
    Ok(options)
}

fn read_csv<T: for<'de> Deserialize<'de>>(path: &Path) -> Result<Vec<T>, Box<dyn Error>> {
    csv::Reader::from_path(path)
        .and_then(|mut reader| reader.deserialize().collect())
        .map_err(|e| format!("{}: {e}", path.display()).into())
}

fn main() -> Result<(), Box<dyn Error>> {
    let options = options()?;
    let searches: Vec<Search> = read_csv(&options.searches)?;
    eprintln!("Loading the AI model");
    benchmark::load_model(options.download_model).map_err(|e| {
        format!("{e}\nAdd --download-model, or set HUNCH_MODEL_DIR to a folder that has the model.")
    })?;

    // Everything is written to a new temporary folder, never to Hunch's own data.
    let work = tempfile::tempdir()?;
    let own_files = options.files.is_dir();
    let folder = if own_files {
        options.files.clone()
    } else {
        let folder = work.path().join("files");
        std::fs::create_dir(&folder)?;
        for file in read_csv::<SampleFile>(&options.files)? {
            std::fs::write(folder.join(format!("{}.txt", file.file)), file.text)?;
        }
        folder
    };
    eprintln!("Indexing {}", folder.display());
    let (index, index_time) = Index::build(&folder, &work.path().join("index/hunch.db"))?;

    eprintln!("Running {} searches", searches.len());
    let mut outcomes: Vec<Vec<Outcome>> = Vec::new();
    let mut hybrid_times = Vec::new();
    for search in &searches {
        let mut row = Vec::new();
        for (mode, _) in MODES {
            let start = std::time::Instant::now();
            let mut found = index.search(&search.search, mode)?;
            if mode == Mode::Hybrid {
                hybrid_times.push(start.elapsed());
            }
            // The sample's files are listed without the `.txt` they are saved with.
            if !own_files {
                for name in &mut found {
                    name.truncate(name.len() - ".txt".len());
                }
            }
            let rank = found
                .iter()
                .position(|name| search.right_file.split(';').any(|right| right == name))
                .map(|i| i + 1);
            found.truncate(TOP);
            row.push(Outcome { rank, top: found });
        }
        outcomes.push(row);
    }
    write_results(&options.results, &searches, &outcomes)?;

    hybrid_times.sort();
    println!("| | |\n|---|---|");
    println!("| Time to index | {:.1} s |", index_time.as_secs_f64());
    if let Some(median) = hybrid_times.get(hybrid_times.len() / 2) {
        println!("| Median hybrid search | {} ms |", median.as_millis());
    }
    if let Some(bytes) = benchmark::peak_memory() {
        println!("| Peak memory | {} MB |", bytes / 1_000_000);
    }
    let mut kinds: Vec<&str> = Vec::new();
    for search in &searches {
        if !kinds.contains(&search.kind.as_str()) {
            kinds.push(&search.kind);
        }
    }
    println!(
        "\n| Searches | Mode | Right file first | Recall@{TOP} | MRR |\n|---|---|---|---|---|"
    );
    print_averages("all", &outcomes.iter().collect::<Vec<_>>());
    for kind in kinds {
        let rows: Vec<_> = searches
            .iter()
            .zip(&outcomes)
            .filter(|(search, _)| search.kind == kind)
            .map(|(_, row)| row)
            .collect();
        print_averages(kind, &rows);
    }
    println!("\nEvery search is in {}", options.results.display());
    Ok(())
}

fn print_averages(label: &str, rows: &[&Vec<Outcome>]) {
    let total = rows.len();
    for (i, (_, mode)) in MODES.iter().enumerate() {
        let ranks: Vec<usize> = rows.iter().filter_map(|row| row[i].rank).collect();
        let first = ranks.iter().filter(|rank| **rank == 1).count();
        let top = ranks.iter().filter(|rank| **rank <= TOP).count();
        let mrr = ranks.iter().map(|rank| 1.0 / *rank as f64).sum::<f64>() / total.max(1) as f64;
        println!("| {label} ({total}) | {mode} | {first} | {top} of {total} | {mrr:.3} |");
    }
}

/// One line per search. There are no timings in it, so `git diff` shows exactly
/// which searches a change to the ranking made better or worse.
fn write_results(
    path: &Path,
    searches: &[Search],
    outcomes: &[Vec<Outcome>],
) -> Result<(), Box<dyn Error>> {
    let mut out = csv::Writer::from_path(path)?;
    let mut header: Vec<String> = ["search_id", "kind", "search", "right_file"]
        .map(String::from)
        .into();
    for (_, mode) in MODES {
        header.push(format!("{mode}_rank"));
        header.push(format!("{mode}_top{TOP}"));
    }
    out.write_record(&header)?;
    for (search, row) in searches.iter().zip(outcomes) {
        let mut record = vec![
            search.search_id.clone(),
            search.kind.clone(),
            search.search.clone(),
            search.right_file.clone(),
        ];
        for outcome in row {
            record.push(
                outcome
                    .rank
                    .map_or("not found".into(), |rank| rank.to_string()),
            );
            record.push(outcome.top.join(";"));
        }
        out.write_record(&record)?;
    }
    out.flush()?;
    Ok(())
}
