<div align="center">

<img src="public/hunch.svg" alt="" width="72" height="72">

# Hunch

**Find any file on your Windows PC by describing it, and paste what you find straight into ChatGPT, Claude or any app.**

Free · Open source · Runs offline on your PC · Windows 10 and 11

[![Latest release](https://img.shields.io/github/v/release/Keystones-Lab/hunch?label=download&color=2563eb)](https://github.com/Keystones-Lab/hunch/releases/latest)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)
[![CI](https://github.com/Keystones-Lab/hunch/actions/workflows/ci.yml/badge.svg)](https://github.com/Keystones-Lab/hunch/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/Keystones-Lab/hunch?style=social)](https://github.com/Keystones-Lab/hunch/stargazers)

**[Download for Windows](https://github.com/Keystones-Lab/hunch/releases/latest)** · [Website](https://hunch.ayushhh.me) · [Paste into AI tools](https://hunch.ayushhh.me/paste-into-ai) · [Changelog](https://hunch.ayushhh.me/changelog) · [Good first issues](https://github.com/Keystones-Lab/hunch/labels/good%20first%20issue)

<a href="https://hunch.ayushhh.me/paste-into-ai"><img src="docs/media/hunch-paste-demo.gif" alt="In an AI chat, Alt+Shift+Space opens Hunch; typing &quot;refund policy&quot; finds the company policy, Enter pastes its passage into a reply to a customer, and in a job-application chat, Shift+Enter attaches the whole résumé PDF." width="820"></a>

<sub>Press <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>Space</kbd> in any text box, describe the file, press <kbd>Enter</kbd>.</sub>

</div>

## Two shortcuts

| Press | What happens |
|---|---|
| <kbd>Ctrl</kbd> + <kbd>Win</kbd> + <kbd>Space</kbd> | **Search.** Describe the file in your own words, or type an exact word or number. Hunch looks *inside* your documents, PDFs, spreadsheets, slides, screenshots, photos and recordings. <kbd>Enter</kbd> opens it. |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>Space</kbd> | **Paste.** Press it in the message box of ChatGPT, Claude, Codex, an email or any app. Find what you need and <kbd>Enter</kbd> pastes the matching passage where you were typing; <kbd>Shift</kbd> + <kbd>Enter</kbd> attaches the whole file. <kbd>Tab</kbd> picks several results to paste together. |

Prefer other keys? Change both in **Settings > Shortcuts**.

Search by meaning uses Google's EmbeddingGemma 2, running inside Hunch on your own PC. No account, no cloud, no telemetry: only what you choose to paste leaves your computer.

**If Hunch saves you a few minutes, please [star the repo](https://github.com/Keystones-Lab/hunch/stargazers)**: it is how other people find it. Ideas and bug reports are just as welcome in [Issues](https://github.com/Keystones-Lab/hunch/issues).

Hunch used to be called Atlas. Existing indexes are imported automatically on first launch.

---

## What problem does it solve?

Most of us keep important things in Documents, Desktop, Downloads, or OneDrive — notes, PDFs, presentations, code, and random files. Windows search often only helps if you remember the **file name**. Hunch goes further: it looks **inside** your files, so you can search by the words you actually remember.

It also quietly keeps track of which app and window you’re using, so you can glance back at what you were focused on, and shows simple live info about how busy your computer is.

---

## What can Hunch do?

### Observe
- See which app and window you are using **right now**
- Browse a scrollable **focus history** of recent app and window switches

### Remember
- Index the folders you choose. It starts with **Documents**, **Desktop**, **Downloads**, **OneDrive**, **Pictures**, **Music** and **Videos**; add any folder or drive (such as `D:\`) and skip folders by name (`node_modules`) or path (`D:\Games`) in **Settings**
- Remember everyday file types such as text, PDFs, Word docs, PowerPoint decks, common code files, photos, recordings and videos
- Search sheet names and saved cell values in visible Excel (`.xlsx`, `.xls`) and OpenDocument (`.ods`) worksheets. Results show the sheet and row range. Hunch reads saved formula results without recalculating them.
- Read the words in screenshots, photos of documents and scanned PDFs with the OCR built into Windows
- Stay up to date on its own: after the first index, Hunch watches your folders and indexes new, changed, renamed and deleted files within seconds. It also catches up on changes made while it was closed

### Find
- Search by a phrase you remember from *inside* a file, not just the name
- See helpful snippets so you know why a result matched
- Open the file from the result (and for PDFs, jump closer to the right page when Hunch knows it)

### Navigate
- Call up **Spotlight** from anywhere on your PC with a keyboard shortcut
- Preview a match in the main window before you open it
- Browse your indexed files in a simple **Library**

### Stay aware of your machine
- Live meters for **CPU**, **memory**, and **Disk C:**
- A quick view of the processes using the most CPU

---

## Turn on AI search

Hunch uses Google's EmbeddingGemma 2 for documents and media, run inside the app with ONNX Runtime. Keyword search works straight after install. To add AI search, choose **Turn on AI search** during first-run setup, in **Settings**, or from the status chip at the top right. Hunch downloads the model once (about 990 MB, from [onnx-community/embeddinggemma-2-ONNX](https://huggingface.co/onnx-community/embeddinggemma-2-ONNX), pinned to one revision and checked against SHA-256 hashes) to `%LOCALAPPDATA%\<app id>\models`. A stopped download resumes where it left off.

After that, everything runs on the PC with no internet connection and nothing else to install. The model loads in about three seconds when Hunch starts.

| Part | File | Size |
|---|---|---|
| Text model (search, documents) | `model_fp16.onnx` | 542 MB |
| Image encoder (pictures, video frames) | `vision_encoder_q4.onnx` | 109 MB |
| Audio encoder (recordings) | `audio_encoder_quantized.onnx` | 340 MB |

Vectors match the original PyTorch model (cosine similarity 0.99999 for text, 0.98 for pictures, 0.996 for audio), so indexes built by earlier versions keep working without re-indexing.

For development, set `HUNCH_MODEL_DIR` to a folder holding those files and `tokenizer.json` to skip the download. The accuracy tests compare with reference vectors from the Python pipeline:

```powershell
$env:HUNCH_MODEL_DIR = "C:\models\embeddinggemma-2-onnx"
cargo test --release --manifest-path src-tauri/Cargo.toml --lib -- --ignored
```

### How search works

Hunch runs two searches for every query and merges them:

| | Keyword search (SQLite FTS5, BM25) | Meaning search (EmbeddingGemma 2) |
|---|---|---|
| Finds | The exact words you typed: `ERR_4021`, `INV-2291`, `parse_config` | Passages that mean the same thing: *"fix a leaking sink"* finds *"replace the worn washer"* |
| Works on | Text | Text, images, audio and video |
| Needs | Nothing | The model, downloaded once |

The two ranked lists are combined with Reciprocal Rank Fusion, so a passage both methods agree on comes first. Keyword search is always on. Without the model, Hunch indexes files for keywords only and embeds them on a later update once AI search is on. Search compares your query with passages, slides, PDF text, text read from pictures and scanned PDF pages (up to 40 pages each), images, audio (WAV, FLAC, MP3, OGG, M4A; the first 30 seconds), and up to eight frames sampled across each video. Documents are indexed before media, so they are searchable sooner. Files larger than 80 MB are skipped.

Closing the dashboard keeps Hunch in the notification area, so Spotlight and the folder watcher keep working. Its tray menu has **Search**, **Open Hunch**, **Pause indexing**, **Settings** and **Quit Hunch**. When Hunch starts at sign-in, it starts in the tray.

## How do you use it?

1. **Open Hunch**
2. Click **Index this PC** and let it finish in the background — you can keep using the app while it works, and pause it from the tray. After that, Hunch keeps the index current on its own
3. Search from the **Search** page, or open **Spotlight** anytime
4. Type a phrase you remember → pick a result → **Open** the file
5. Open **Library**, **Activity** or **System** in the sidebar when you want more context

### Shortcuts

**Search: Ctrl + Windows + Space** (or **Alt + Space** if another app took it). A search bar opens over whatever you are doing. **Enter** opens a result and **Ctrl+Enter** shows it in its folder. **Ctrl+C** copies the file.

**Paste: Alt + Shift + Space** (or **Ctrl + Shift + Space** if another app took it). Press it while you type in any app, such as ChatGPT, Claude, Codex or an email. A small search bar opens right at the text box. Find what you need and press **Enter**: the passage is pasted where you were typing. **Shift+Enter** pastes the whole file instead, so apps that take files attach it, and **Alt+Enter** opens it. Your clipboard is put back afterwards if it held text.

**Several at once: Tab.** In the paste bar, press **Tab** on each result you need. You can search again in between; your picks stay. **Enter** then pastes all the passages, each under its file's name, and **Shift+Enter** pastes the files.

**Your own keys.** In **Settings > Shortcuts**, click the keys and press the ones you want. Hunch tells you if another app already has them. You can also turn a shortcut off.

**Files, not only text.** In the main window, click to select a file and Ctrl+click or Shift+click to select more. Then copy the files (**Ctrl+C**) into a folder, an email or a chat, copy their paths, or show them in their folders.

**Esc**, or clicking anywhere else, closes the bar. If no shortcut registers, choose **Search** in the tray menu.

---

## Who is it for?

Anyone who works with lots of files on a Windows PC — students, writers, developers, office workers — and wants a calmer way to:

- find “that document” without guessing folder names
- see what they were just focused on
- keep a light eye on how hard the machine is working

You don’t need to be technical to use it. If you can search Google, you can use Hunch.

---

## In short

Hunch is your personal map of what’s on your computer and what you’ve been doing with it — so finding things again feels natural, not like a scavenger hunt.

---

## Contributing

Hunch is young, and there is plenty of room to shape it. New here? **[Start with this issue](https://github.com/Keystones-Lab/hunch/issues/77)**: it lists what is open, from small first tasks to bigger pieces.

Every kind of help counts:

- **Try it and tell us what broke or what you missed.** Open an [issue](https://github.com/Keystones-Lab/hunch/issues/new/choose); the templates ask for what we need.
- **Pick up a [good first issue](https://github.com/Keystones-Lab/hunch/labels/good%20first%20issue).** Each one says which file to start in and when it is done.
- **Suggest a feature or a file type.** The [roadmap](docs/ROADMAP.md) lists what is planned; feature requests decide what comes next.
- **Improve the docs or the website**, which live in this repository under [`docs/`](docs) and [`website/`](website).

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to build Hunch, how the code is organised (Rust and Tauri for the engine, React for the windows) and what CI checks. A development build keeps its own empty index, so cloning and running the project never touches your own files' index or anyone else's data. Please follow the [code of conduct](CODE_OF_CONDUCT.md), and report security problems privately as described in [SECURITY.md](SECURITY.md).

### Thank you

[Everyone who has contributed code](https://github.com/Keystones-Lab/hunch/graphs/contributors) helps make Hunch better. The first pull request from outside the project came from [@danielfullsite](https://github.com/danielfullsite), who added the [list of searches that averages can hide](docs/BENCHMARKS.md#searches-an-average-can-hide).

## License

[Apache 2.0](LICENSE)
