# Benchmarks

How well and how fast Hunch searches, measured with the same code the app runs. This is the first part of [#76](https://github.com/Keystones-Lab/hunch/issues/76).

## Run it

You need Windows and Rust, set up as in [CONTRIBUTING.md](../CONTRIBUTING.md). Tauri also expects a `dist` folder, so run `npm run build` once first.

```powershell
cargo run --release --manifest-path src-tauri/Cargo.toml --example benchmark -- --download-model
```

`--download-model` fetches the AI model (575 MB) if Hunch has not already. The first build takes several minutes, and the benchmark itself about two.

It indexes the sample in a new temporary folder and never opens your own Hunch index. It prints the averages and writes every search to `benchmark/results.csv`. That file has no timings in it, so after changing the ranking, `git diff benchmark/results.csv` shows which searches got better or worse.

To use your own files:

```powershell
cargo run --release --manifest-path src-tauri/Cargo.toml --example benchmark -- --files D:\sample --searches D:\searches.csv --results D:\results.csv
```

The searches file needs the columns `search_id`, `kind`, `search` and `right_file`. For your own files, `right_file` is the file name with its extension. If several files are right, separate them with `;`, and the best placed one counts.

## The sample

`benchmark/files.csv` has 338 short text files and `benchmark/searches.csv` has 91 searches, each with one right file. All of them are invented, so there is no personal data, and they are free to reuse (CC0).

| Kind | Searches | Example |
|---|---|---|
| `description` | 29 | how do I get out of my rental contract |
| `check` | 24 | tips for the gym |
| `exact` | 26 | An invoice number, an error code, a function name |
| `mixed` | 12 | Harrow Dental requirements |

`check` searches are descriptions too. They were written after the others, to check that a finding was not only true for the first set.

## Results

Hunch 1.1.6, 28 December 2026, on a laptop with a Ryzen 5 5600H and no use of the graphics card.

| | |
|---|---|
| Time to index 338 files | 85 s |
| Median hybrid search | 163 ms |
| Peak memory | 518 MB |

- **Keyword** is Hunch before the AI model is downloaded.
- **Hybrid** is Hunch with the AI model.
- **Meaning** is the AI model alone. Hunch has no such mode. It is here to show what each half adds.

| Searches | Mode | Right file first | Recall@5 | MRR |
|---|---|---|---|---|
| all (91) | keyword | 49 | 57 of 91 | 0.580 |
| all (91) | hybrid | 65 | 74 of 91 | 0.767 |
| all (91) | meaning | 83 | 88 of 91 | 0.944 |
| description (29) | keyword | 2 | 5 of 29 | 0.113 |
| description (29) | hybrid | 12 | 18 of 29 | 0.509 |
| description (29) | meaning | 26 | 28 of 29 | 0.937 |
| mixed (12) | keyword | 12 | 12 of 12 | 1.000 |
| mixed (12) | hybrid | 12 | 12 of 12 | 1.000 |
| mixed (12) | meaning | 12 | 12 of 12 | 1.000 |
| exact (26) | keyword | 26 | 26 of 26 | 1.000 |
| exact (26) | hybrid | 26 | 26 of 26 | 1.000 |
| exact (26) | meaning | 22 | 24 of 26 | 0.893 |
| check (24) | keyword | 9 | 14 of 24 | 0.481 |
| check (24) | hybrid | 15 | 18 of 24 | 0.708 |
| check (24) | meaning | 23 | 24 of 24 | 0.979 |

What this says:

- Hybrid beats keyword search, and finds every exact number, code and name.
- **Hybrid does worse than meaning alone on descriptions.** It has the right file in the first five for 36 of 53 (`description` and `check`), against 52. Any word of a search may match, so common words such as "for" and "notes" bring in files that have nothing to do with it. This is a weakness in Hunch's ranking that we want to fix.

## Searches an average can hide

A better average can still lose single searches. This lists every search whose right file leaves or enters the first five between two modes:

```powershell
node scripts/benchmark-changes.mjs meaning hybrid
```

It only reads `benchmark/results.csv`, so it needs neither Windows nor the AI model. Add a path at the end to read another results file.

| From | To | Lost | Gained |
|---|---|---|---|
| keyword | hybrid | 0 | 17 |
| meaning | hybrid | 16 | 2 |

The 16 are all descriptions (`description` and `check`). The 2 are exact numbers.

## Limits

- The files are short, invented and in plain text. Long documents, PDFs, spreadsheets and pictures may behave differently.
- The people who make Hunch wrote both the files and the searches.
- Times depend on the PC, and on what else it is doing.

## Still to do

All of this is open in [#76](https://github.com/Keystones-Lab/hunch/issues/76). Comment there before you start.

- About 1,000 real, freely licensed files, with a script that downloads them
- Searches that describe pictures
- The same searches in Windows Search and other tools
