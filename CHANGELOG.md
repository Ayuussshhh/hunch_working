# Changelog

All notable changes to Hunch are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and Hunch uses [Semantic Versioning](https://semver.org/).

To release, run `node scripts/release.mjs <version>`. It turns **Unreleased** into that version with today's date. The Release workflow copies that section into the GitHub release, and the website's changelog page shows it.

## [Unreleased]

## [1.1.7] - 2026-12-31

### Added
- **Choose your own shortcuts.** In **Settings > Shortcuts**, click the keys and press the ones you want, for searching and for pasting. Hunch tells you if another app already has them. You can also turn a shortcut off, or go back to the default.
- **Paste several results at once.** In the paste search bar, press **Tab** to pick each result you need, across as many searches as you like. **Enter** pastes all the passages, each under its file's name. **Shift+Enter** pastes the files themselves.
- **Copy files straight from Hunch.** Ctrl+C on a result copies the file, ready to paste into a folder, an email or a chat. The preview has **Copy file** and **Copy path** too.
- **Select several files** in results and in the Library with Ctrl+click and Shift+click, then copy them, copy their paths or show them in their folders.

### Changed
- **The paste shortcut is now Alt + Shift + Space.** Ctrl + Shift + Space is used by code editors, Word and Excel, so it is only a fallback. To keep it, set it in Settings.
- **Settings is a page of its own**, with sections for shortcuts, folders, indexing, AI search and general options, instead of one long window.
- In the Library and Recently indexed, one click selects a file and a double-click opens it, as in File Explorer.
- The installer has Hunch's own look. It still installs for your account only, so it needs no administrator password.
- The program file is now `hunch.exe`, so it is easy to recognise in Task Manager. It was `files.exe`.

### Fixed
- **One damaged file no longer stops indexing.** A PDF that Hunch's reader could not handle ended indexing for good: every file after it was never searchable, and Pause and Resume did nothing. Such a file is now read with Windows' text recognition instead, and the rest carry on. After updating, Hunch reads the files it had missed.
- **Resume always resumes.** It shows progress at once, and looks for changed files if nothing was waiting.

## [1.1.6] - 2026-12-22

### Added
- **Paste from your files into any app.** While you type in Claude, ChatGPT, Codex, an email or a document, press **Ctrl + Shift + Space**. A small search bar opens right at the text box. Describe what you need and press **Enter**: the matching passage is pasted where you were typing. **Shift+Enter** pastes the whole file, so chat apps and email attach it. **Alt+Enter** opens the file. Your clipboard is put back afterwards if it held text.
- **Ctrl + Win + Space** stays the search shortcut, and no longer falls back to Ctrl + Shift + Space.
- **A new look, with light and dark themes.** Search is now the home screen, with Library, Activity and System beside it. Hunch uses Windows' own font and follows the theme Windows is set to.
- **A small search bar.** Spotlight is now just a search box that grows to fit its results. It opens near the top of the screen you are using, and closes when you click away or press the shortcut again. Ctrl+Enter shows a result in its folder.
- **Search inside spreadsheets.** Sheet names and cell values in Excel (.xlsx, .xls) and OpenDocument (.ods) files are searchable. Results show the sheet and rows, and the preview shows them as a table.
- **Preview results in the main window**, not only in the search shortcut. Pictures show the picture itself. Use the arrow keys to move and Enter to open.
- **Filter results by type:** documents, spreadsheets, images, audio and video, or code.
- **Show in folder** opens File Explorer at the file.
- **Turn on AI search with one click, with nothing else to install.** The model now runs inside Hunch. It downloads once (about 990 MB, with progress), is checked before use, and picks up where it left off if the download stops.
- **Hunch keeps itself up to date.** It watches your folders and makes new, changed and renamed files searchable within seconds, forgets deleted ones, and catches up on changes made while it was closed.
- **Choose what Hunch reads.** In the new **Settings**, add any folder or drive (such as D:), remove folders, and skip folders by name (node_modules) or path (D:\Games).
- **Search the words in screenshots, photos of documents and scanned PDFs**, read with the OCR built into Windows, on your PC.
- **Hunch lives in the notification area.** Its menu has Search, Open Hunch, Pause indexing, Settings and Quit. Closing the window keeps the shortcut working.
- **Pause indexing** from the tray or Settings, and resume when it suits you.
- **First-run setup** that walks through which folders Hunch reads, turning on AI search and trying the search shortcut. Open it again from **Getting started**.
- **Start Hunch when you sign in.** It starts quietly in the tray, so search is ready when you need it.
- The home screen lists the files Hunch indexed most recently.

### Changed
- **Hunch is much lighter on your PC.** Indexing runs at background priority, so other apps come first for the CPU and disk. The AI model no longer keeps the CPU busy between files, and uses fewer cores.
- Text, code and data files over 2 MB (such as JSON exports, logs and generated XML) are skipped. They are almost never documents people search for, and one such file could make thousands of passages. Files Hunch already read are forgotten on the next update.
- A very long file gets AI search for its first 64 passages. The rest is still found by keyword, so one file can no longer keep the PC busy for hours.
- The System page reads only CPU, memory and processes each time it refreshes, instead of taking a full snapshot of the PC twice every 2 seconds.
- Photos, recordings and videos now say why they matched, instead of "Match".
- Hunch no longer loads fonts from Google each time it starts, or contacts anyone to draw its window.
- CPU, memory and processes are only measured while you are looking at the System page.
- The AI model loads in about 3 seconds instead of about 45, and no longer needs Python. Files indexed by 0.1.4 keep their AI search; nothing is re-indexed.
- Documents are indexed before photos, recordings and videos, so they are searchable sooner.
- The search shortcut shown in the app is the one Windows actually registered, even when another app took Ctrl + Win + Space.
- Starting Hunch again brings up the copy that is already running.

### Fixed
- A file that was moved or deleted now shows a message when you try to open it, instead of doing nothing.
- The library shows the date a file was indexed, not only the time.

### Removed
- The Python runtime for AI search, and the HUNCH_PYTHON setting.

## [0.1.4] - 2026-12-08

### Added
- **Search by meaning** with Google's EmbeddingGemma 2, running entirely on your PC. "How do I fix a leaking sink" now finds a note that says "replace the worn washer".
- **Hybrid search:** every query combines meaning search with exact keyword search, so names, error codes and invoice numbers still match word for word.
- Search inside **images, audio and video**, not just their file names.
- A status chip shows whether AI search is loading, on, or off.
- Indexing shows a real progress bar, with clear steps: looking through folders, starting the AI model, reading files.

### Changed
- The app is now called **Hunch** (it was Atlas), including the installer. Your existing index is imported on first launch.
- Your index is stored in your Windows app data folder instead of next to the app. An older index is imported on first launch.
- Results stay on screen while a new search runs, instead of flashing empty.
- Closing the dashboard minimizes it, so Spotlight keeps working. Use **Quit Hunch** to exit.

### Fixed
- Search keeps working with keyword results when the AI model is missing or still loading, instead of showing an error.

## [0.1.0] - 2026-09-11

First preview, built from source only.

### Added
- Index Documents, Desktop, Downloads, OneDrive, Pictures, Music and Videos.
- Search inside text, code, PDF, Word and PowerPoint files.
- **Spotlight**: a search bar over any app with Ctrl + Win + Space, with file previews.
- Open PDFs near the matching page.
- Focus history of the apps and windows you used.
- Live CPU, memory and disk meters, and the busiest processes.
