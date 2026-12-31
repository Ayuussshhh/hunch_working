# Roadmap

Where Hunch stands against other Windows search tools, and what would make it the obvious choice. The full public comparison is on the website: [The best file search software for Windows](https://hunch.ayushhh.me/best-file-search-software-windows).

## Where Hunch already leads

No other tool in the comparison has all of these together:

- **Search by meaning on any PC.** Windows only offers it on Copilot+ PCs; Everything, AnyTXT, Copernic, DocFetcher and Recoll match words only.
- **Keyword and meaning in one ranked list**, so codes and descriptions both work in the same box.
- **Photos, voice notes and videos found by what is in them**, not just their names.
- **Text in screenshots and scanned PDFs**, with the OCR built into Windows.
- **Part of the work, not a stop on the way:** press a shortcut where you type, pick one or several results, and their passages or files land there.
- **Free, open source, offline, no account.**

## Gaps, by priority

Each item names the tool that does it today, so we know what "good" looks like.

### Next release

1. **More formats** (`.odt`, `.rtf`, `.epub`, `.msg`/`.eml`). Excel and `.ods` spreadsheets are done.
2. **File-name search everywhere, instantly.** Everything lists every name on a drive at once. Hunch matches names only in indexed folders; reading the NTFS file table (or the USN journal) would cover whole drives.
3. **Filters in the search box:** type, date and folder (`type:pdf`, `after:2026-01`, `in:Documents`). Every power tool has them.
4. **Drag a result into another app.** Copying files, copying paths and showing the folder are done.
5. **A local MCP server**, so Claude, Cursor and other AI tools can search your files through Hunch, on your PC and only when you allow it.
6. **Updates from inside the app**, so people don't have to download each version by hand.

### After that

7. **Explorer integration:** search from File Explorer and Open/Save dialogs, like Listary.
8. **Outlook and Thunderbird email**, the main reason people pay for Copernic and X1.
9. **Search inside archives** (`.zip`, `.7z`), like FileLocator Pro.
10. **Question answering over results:** a short answer with the passage it came from, using a small local model, kept optional and offline.
11. **Smaller AI download:** offer a quantized text model (about 200 MB) for laptops, with the full model as an upgrade.

### Trust and reach

12. **Signed installer and Microsoft Store listing**, so SmartScreen doesn't warn first-time users.
13. **Winget package** (`winget install Hunch`).
14. **Translations** of the app and website.
15. **Public benchmarks:** index speed, memory, and search quality on a shared sample set, compared with the tools above.

## How to help

Pick an item, open an issue saying you're on it, and see [CONTRIBUTING.md](../CONTRIBUTING.md). Items 1, 3 and 4 are good first contributions.
