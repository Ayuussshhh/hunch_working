// Pages that answer what people ask search engines and AI assistants, rendered
// by compare-pages.mjs:
//   /best-local-ai-file-search-windows      local AI file search apps compared
//   /what-is-hunch                          the facts about Hunch on one page
// Keep /what-is-hunch in step with the app: limits live in src-tauri/src/indexer.rs.

export const answerPages = ({ table, Y }) => [
  {
    slug: "best-local-ai-file-search-windows",
    published: "2026-12-19",
    modified: "2026-12-19",
    title: "Best Local AI File Search for Windows in 2026 (Offline)",
    h1: "The best local AI file search apps for Windows in 2026",
    description:
      "Seven apps that search your files by meaning on your own PC, compared: Hunch, Kensaku, Remex, Soma, File Brain, PFS and BeaconFind. Price, setup, photos and OCR.",
    lead: "These apps find files by what they're about, not only by name, and run the AI on your own PC. Most are free. They differ in two ways that matter: how hard they are to set up, and whether they understand photos and recordings or only text.",
    note: "Written by the people who make Hunch. We say where another app is the better pick. Details come from each project's own page or its AlternativeTo listing, checked in December 2026. We haven't benchmarked the other apps. “Not stated” means we couldn't find it there, not that the app can't do it.",
    body: `
      <h2>The short answer</h2>
      <ul>
        <li><strong>You want to describe documents, photos, recordings and videos in one search box:</strong> Hunch.</li>
        <li><strong>You want one app on Windows, Mac and Linux, or to connect AI agents:</strong> Kensaku. It has a signed Windows build and an MCP server.</li>
        <li><strong>You want written answers with sources from your documents:</strong> Remex.</li>
        <li><strong>You like the command line:</strong> Soma Search.</li>
        <li><strong>You need to search email by meaning too, and don't mind paying:</strong> BeaconFind.</li>
        <li><strong>You have a Copilot+ PC:</strong> try <a href="/semantic-search-windows-without-copilot-pc">the search built into Windows 11</a> first.</li>
      </ul>

      <h2>Comparison table</h2>
      ${table(
        ["App", "Photos by description", "Text in images (OCR)", "Audio and video", "Setup on Windows", "Price", "License"],
        [
          ["<strong>Hunch</strong>", Y, Y, Y, "{{HUNCH_SETUP}}", "Free", "Apache 2.0"],
          ["Kensaku", "No, text in images only", "Yes, optional download", "Not stated", "Installer, signed", "Free", "MIT"],
          ["Remex", "Not stated", "Not stated", "Not stated", "Installer, unsigned", "Free", "FSL app, Apache 2.0 command line"],
          ["Soma Search", "Indexes images, method not stated", "Yes", "Yes", "winget, then command line or web page", "Free", "MIT"],
          ["File Brain", "Not stated", "Yes", "Video planned for a paid version", "Python and Docker", "Free", "GPL"],
          ["PFS", "Not stated", "Not stated", "Not stated", "Python from source; an installer is mentioned", "Not stated", "MPL 2.0"],
          ["BeaconFind", "Yes", "Yes", "Not stated", "Windows app", "$29 once or $2 a month", "Proprietary"],
        ],
        true,
      )}

      <h2>Hunch</h2>
      <p>Hunch searches documents, PDFs, slides, photos, voice notes and videos together, by meaning and by exact words. You open it from any app with <kbd>Ctrl</kbd> + <kbd>Win</kbd> + <kbd>Space</kbd>. The AI model is one 990 MB download, and needs no graphics card, Python or Docker.</p>
      <p><strong>Skip it if</strong> you use a Mac or Linux, want to search email, or want written answers instead of files. It also can't read iPhone HEIC photos yet. See <a href="/what-is-hunch">every format and limit</a>.</p>

      <h2>Kensaku</h2>
      <p><a href="https://github.com/yjid/kensaku" rel="noopener">Kensaku</a> combines file-name, full-text and meaning search, and covers PDFs, Office files, email and ebooks. Its meaning model is tiny, about 8 MB, so it should be light on older PCs. It reads text in screenshots, but doesn't search photos by what they show.</p>

      <h2>Remex</h2>
      <p><a href="https://github.com/adm-crow/remex" rel="noopener">Remex</a> searches documents by meaning, and can write an answer that cites them if you connect an AI model, including a local one through Ollama. Search itself runs on your processor. Windows may warn you about the installer, because it isn't signed.</p>

      <h2>Soma Search</h2>
      <p><a href="https://alternativeto.net/software/awesomedog-soma/about/" rel="noopener">Soma</a> is a single program with a command line, a web page and an HTTP interface. It mixes keyword and meaning search, as Hunch does. It suits people who want to script their searches.</p>

      <h2>File Brain and PFS</h2>
      <p><a href="https://pypi.org/project/file-brain/" rel="noopener">File Brain</a> claims support for over 1,000 file formats, the widest here, but Docker has to be running. <a href="https://github.com/PFS-AI/PFS" rel="noopener">PFS</a> adds AI sorting of files into categories, and strongly recommends a dedicated graphics card. Both suit people who are comfortable with developer tools.</p>

      <h2>BeaconFind</h2>
      <p><a href="https://alternativeto.net/software/beaconfind/about/" rel="noopener">BeaconFind</a> is the commercial option, for Windows and Apple Silicon Macs. It searches files, emails and photos by meaning, and reads text in over 50 languages. It isn't open source.</p>

      <h2>Do you need AI search at all?</h2>
      <p>If you usually remember the file's name, no. <a href="/hunch-vs-everything-vs-windows-search">Everything</a> is faster and simpler. AI search helps when you remember what a file was about, but not its name or wording. Our <a href="/best-file-search-software-windows">guide to all kinds of Windows file search</a> covers the rest.</p>`,
    faq: [
      ["What is the best free AI file search for Windows?", "Hunch if you want to find photos, recordings and documents by describing them. Kensaku if you mainly search text and also use a Mac or Linux. Both are open source and search on your own PC."],
      ["Can AI search my files without sending them to the cloud?", "Yes. Every app in this comparison searches on your own PC. Some, such as Remex, can also connect to a cloud AI service if you choose to, so check the settings."],
      ["Do I need a graphics card for local AI file search?", "Not for Hunch, Kensaku or Remex. PFS strongly recommends one, and BeaconFind and File Brain can use one if you have it."],
      ["Can ChatGPT or Copilot search the files on my PC?", "Not by default in a normal chat: you give it the files you want it to read. A local search app indexes whole folders on your PC, so you don't need to know which file to share."],
    ],
  },

  // -------------------------------------------------------------- Facts page
  {
    slug: "what-is-hunch",
    section: "about",
    published: "2026-12-19",
    modified: "2026-12-19",
    title: "What Is Hunch? AI File Search App for Windows: Key Facts",
    h1: "What is Hunch?",
    description:
      "Hunch is a free, open-source AI file search app for Windows 10 and 11. File types, system requirements, limits, privacy, price and how it works, on one page.",
    lead: "Hunch is a free, open-source app for Windows 10 and 11 that finds files by what's in them. You describe a document, photo or recording in your own words, or type an exact word, and it searches on your PC without uploading anything. It's made by Keystones Lab.",
    body: `
      <h2>Key facts</h2>
      ${table(
        ["", "Hunch"],
        [
          ["Type of app", "Desktop file search, by meaning and by keyword"],
          ["Works on", "Windows 10 and 11, 64-bit. No Mac, Linux or phone version"],
          ["Price", "Free. No paid tier and no account"],
          ["License", "Apache 2.0, open source"],
          ["Availability", "{{HUNCH_AVAILABILITY}}"],
          ["Made by", "Keystones Lab"],
          ["AI model", "Google's EmbeddingGemma, running on your PC"],
          ["Internet", "Needed once, to download the AI model (about 990 MB)"],
          ["Special hardware", "None. No graphics card, NPU or Copilot+ PC needed"],
          ["Opens with", "Ctrl + Win + Space, from any app"],
          ["Source code", '<a href="{{GITHUB}}">github.com/Keystones-Lab/hunch</a>'],
        ],
      )}

      <h2>What it can find</h2>
      ${table(
        ["Kind of file", "Formats", "How it's searched"],
        [
          ["Documents", "PDF, Word (DOCX), PowerPoint (PPTX), text, Markdown, HTML, CSV", "By meaning and exact words"],
          ["Spreadsheets", "Excel (XLSX, XLS), OpenDocument (ODS)", "By sheet names and saved cell values, in visible sheets"],
          ["Code and data", "Common source code files, JSON, SQL", "By meaning and exact words"],
          ["Photos and screenshots", "JPG, PNG, WEBP, BMP", "By what they show, and by the text in them"],
          ["Scanned PDFs", "PDF", "By the text in them, read with Windows OCR"],
          ["Recordings", "MP3, WAV, FLAC, OGG, M4A", "By what they sound like, from the first 30 seconds"],
          ["Videos", "MP4, MOV, WEBM, MKV", "By what they show, from up to eight frames"],
        ],
      )}

      <h2>What it can't do</h2>
      <ul>
        <li>It doesn't search email or files that exist only in the cloud.</li>
        <li>It can't read HEIC (the default iPhone format) or RAW photos yet.</li>
        <li>It skips files larger than 80 MB, and reads up to 40 pages of a scanned PDF.</li>
        <li>It has no face recognition, so you can't search for a person by name in photos.</li>
        <li>It finds files. It doesn't write answers or summaries like a chatbot.</li>
      </ul>

      <h2>How it works</h2>
      <p>Hunch reads the folders you choose and builds an index, a single file stored on your PC. Each search then runs two ways at once: one looks for the exact words, and one compares meaning. The two lists are merged, so a search for <em>leaking sink</em> can find a note that says <em>replace the worn washer</em>, while an invoice number still matches exactly. More in <a href="/semantic-vs-keyword-search">semantic vs keyword search</a>.</p>

      <h2>Privacy</h2>
      <p>Your files, searches and index stay on your computer. The app has no account and no telemetry. <a href="/privacy">Privacy details</a></p>

      <h2>When to use something else</h2>
      <ul>
        <li><strong>You know the file name:</strong> <a href="/hunch-vs-everything-vs-windows-search">Everything</a> is faster.</li>
        <li><strong>You want albums, editing or HEIC support:</strong> use a <a href="/best-photo-search-software-windows">photo manager with AI search</a>.</li>
        <li><strong>You're on a Mac or Linux:</strong> some <a href="/best-local-ai-file-search-windows">other local AI search apps</a> run there.</li>
      </ul>`,
    faq: [
      ["Is Hunch safe and private?", "Hunch reads and indexes files on your own PC, and has no account and no telemetry. Its source code is public on GitHub, so anyone can check what it does."],
      ["Is this the same Hunch as other products with that name?", "No. This is Hunch the Windows file search app by Keystones Lab, at hunch.ayushhh.me. It isn't connected to other apps, games or websites called Hunch."],
      ["Was Hunch called something else before?", "Yes. It used to be called Atlas. Indexes made by Atlas are imported the first time Hunch starts."],
      ["Does Hunch work without the AI model?", "Yes. Keyword search works without it, including text in screenshots and scans. Searching by meaning, and finding photos and recordings by description, needs the model."],
    ],
  },
];
