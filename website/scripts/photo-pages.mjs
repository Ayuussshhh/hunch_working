// The photo search pages, rendered by compare-pages.mjs:
//   /find-photos-by-description-windows     the main guide
//   /find-screenshot-by-text-windows        screenshots, by the words in them
//   /best-photo-search-software-windows     apps compared
// They link to each other, so together they cover the topic.

const shot = (name, alt, caption) => `
      <figure class="shot">
        <img src="/assets/screens/${name}.webp" srcset="/assets/screens/${name}-760.webp 760w, /assets/screens/${name}.webp 1260w" sizes="(max-width: 760px) 100vw, 720px" width="1260" height="768" alt="${alt}">
        <figcaption>${caption}</figcaption>
      </figure>`;

export const photoPages = ({ table, Y }) => [
  // -------------------------------------------------------------- Main guide
  {
    slug: "find-photos-by-description-windows",
    section: "photos",
    published: "2026-12-10",
    modified: "2026-12-19",
    image: "og-photos.png",
    title: "How to Search Photos by Description on Windows (No Upload)",
    h1: "How to search photos by description on a Windows PC",
    description:
      "Type “dog on the beach” and find the photo, without uploading anything. Four ways to search pictures by what's in them on Windows 10 and 11, compared.",
    lead: "Your photos are called <code>IMG_4821.jpg</code>, but what you remember is a red car, a receipt or your dog at the beach. To search for that on Windows, use the Photos app if you have a Copilot+ PC, or a local AI search app such as Hunch on any other Windows 10 or 11 PC. Neither one needs your photos in the cloud.",
    body: `
      <h2>Which option fits you?</h2>
      ${table(
        ["Option", "Search by description", "Photos stay on your PC", "What you need"],
        [
          ["Windows Photos and File Explorer", "Yes", "Yes", "A Copilot+ PC"],
          ["<strong>Hunch</strong>", Y, Y, "Any 64-bit Windows 10 or 11 PC"],
          ["Google Photos", "Yes", "No, uploaded", "An account and enough storage"],
          ["File Explorer by date", "No", "Yes", "A rough idea of when you took it"],
        ],
      )}

      <h2>1. Windows Photos, if you have a Copilot+ PC</h2>
      <p>Open the Photos app, click the search box and describe the picture, for example <em>sunset over a lake</em>. File Explorer's search box understands descriptions on these PCs too. Microsoft limits this to Copilot+ PCs, which are recent computers with a neural processor. The photo has to be stored on the PC, in a folder Windows has indexed.</p>
      <p>Not sure what you have? The first Copilot+ PCs came out in June 2024, so anything older isn't one. Here's <a href="/semantic-search-windows-without-copilot-pc">how to get the same kind of search without one</a>.</p>

      <h2>2. Hunch, on any Windows 10 or 11 PC</h2>
      <p>Hunch is a free, open-source app that looks at the pictures in your folders with an AI model running on your own computer. No account, no upload and no special hardware.</p>
      <ol>
        <li><a href="{{DOWNLOAD_URL}}" data-track="download_click">Get Hunch</a> and choose your photo folders. Pictures, Desktop, Downloads and OneDrive are already on the list, and you can add another drive.</li>
        <li>Click <strong>Turn on AI search</strong>. The model downloads once, about 990 MB, and works offline after that.</li>
        <li>Let it index. This runs in the background, and you can pause it.</li>
        <li>Press <kbd>Ctrl</kbd> + <kbd>Win</kbd> + <kbd>Space</kbd> and describe the photo.</li>
      </ol>${shot(
        "search-photo",
        "Hunch on Windows with the search “photo of a receipt”, showing IMG_20261102_1841.jpg as the first result and a preview of the receipt",
        "Searching for “photo of a receipt” finds IMG_20261102_1841.jpg. Shown with sample files.",
      )}
      <p>It also reads the words in pictures, so a store name or an order number works too. If that's what you need, see <a href="/find-screenshot-by-text-windows">how to find a screenshot by the text in it</a>.</p>
      <p><strong>What it can't do:</strong> it reads JPG, PNG, WEBP and BMP files, but not HEIC or RAW yet. It doesn't recognize faces either, so you can search for <em>two people at a wedding</em>, but not for a person by name.</p>

      <h2>3. Google Photos, if you don't mind uploading</h2>
      <p>Google Photos is very good at this, and it can find people by name. The catch is that it only searches photos you've uploaded, and new uploads count toward your Google storage. For a large folder on your PC, that can mean a long upload and a paid plan.</p>

      <h2>4. File Explorer, if you know roughly when</h2>
      <p>No AI needed. Open your Pictures folder, click the search box and type one of these:</p>
      <ul>
        <li><code>kind:picture datetaken:last month</code></li>
        <li><code>kind:picture datetaken:7/1/2026..7/31/2026</code> for an exact range, in your PC's own date format</li>
        <li><code>kind:picture size:&gt;5MB</code> to skip thumbnails and other small images</li>
      </ul>
      <p>Then switch to <strong>View &gt; Extra large icons</strong> and scan. If photos you know exist are missing, <a href="/windows-search-not-finding-files">the Windows index may need fixing</a>.</p>

      <h2>What to type to find the right photo</h2>
      <p>These tips help in any app that searches by description:</p>
      <ul>
        <li><strong>Describe what the camera saw.</strong> <em>Birthday cake with candles</em> works better than <em>Emma's party</em>.</li>
        <li><strong>Add a place or a color.</strong> <em>Red car in snow</em> narrows things down more than <em>car</em>.</li>
        <li><strong>Say what kind of picture it is.</strong> Try <em>screenshot of a map</em>, <em>photo of a whiteboard</em> or <em>scanned letter</em>.</li>
        <li><strong>Looking for words in the picture?</strong> Type the words themselves, such as the name on a sign.</li>
      </ul>

      <h2>iPhone photos on a Windows PC</h2>
      <p>Most iPhones save photos as HEIC files by default, and many Windows tools can't read them, Hunch included. There are two ways around it:</p>
      <ul>
        <li><strong>For new photos:</strong> on the iPhone, go to <strong>Settings &gt; Camera &gt; Formats</strong> and pick <strong>Most Compatible</strong>. New photos are then saved as JPG.</li>
        <li><strong>When you copy over USB:</strong> in the iPhone's Photos settings, under <strong>Transfer to Mac or PC</strong>, choose <strong>Automatic</strong>. Photos can then be converted as they're copied.</li>
      </ul>
      <p>If your library is already full of HEIC files, pick an app that reads them. Our <a href="/best-photo-search-software-windows">comparison of photo search software</a> shows which ones do.</p>`,
    faq: [
      ["Can Windows 11 search photos by what is in them?", "Yes, on Copilot+ PCs, where the Photos app and File Explorer understand descriptions. On other PCs you need a separate app, such as Hunch, which works on any 64-bit Windows 10 or 11 PC."],
      ["How do I search photos on my computer without uploading them?", "Use an app that runs its AI model on your own PC. Hunch does: it downloads the model once, then indexes and searches your photos offline."],
      ["Is there a free way to search photos by description?", "Yes. Hunch and Lap are both free and open source, and both run on your PC. The Windows Photos app is free too, but the feature needs a Copilot+ PC."],
      ["Can I find photos of a specific person?", "Not with Hunch, which has no face recognition. Google Photos can group and name faces, and so can some local photo managers, such as digiKam."],
    ],
  },

  // -------------------------------------------------------------- Screenshots
  {
    slug: "find-screenshot-by-text-windows",
    section: "photos",
    published: "2026-12-19",
    modified: "2026-12-19",
    image: "og-photos.png",
    title: "How to Find a Screenshot by the Text in It (Windows 10, 11)",
    h1: "How to find a screenshot by the text in it on Windows",
    description:
      "Remember the words but not the file? Where Windows saves screenshots, and how to search hundreds of them by the text they show, on Windows 10 and 11.",
    lead: "Windows names screenshots by date or number, not by what they show. To find one by its words, you need a search tool that reads text in images, which is called OCR. Start with where screenshots are saved, then search them all at once.",
    body: `
      <h2>First, where are your screenshots?</h2>
      ${table(
        ["How you took it", "Where it goes"],
        [
          ["<kbd>Win</kbd> + <kbd>PrtScn</kbd>", "Pictures &gt; Screenshots"],
          ["<kbd>Win</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> (Snipping Tool)", "The clipboard. Windows 11 also saves a copy in Pictures &gt; Screenshots unless you turned that off"],
          ["<kbd>Win</kbd> + <kbd>Alt</kbd> + <kbd>PrtScn</kbd> (Game Bar)", "Videos &gt; Captures"],
          ["<kbd>PrtScn</kbd> on its own", "The clipboard or Snipping Tool, depending on your settings"],
        ],
      )}
      <p>If OneDrive backs up your Pictures folder, look in <strong>OneDrive &gt; Pictures &gt; Screenshots</strong> instead. If you only copied the screenshot and never saved it, press <kbd>Win</kbd> + <kbd>V</kbd>. It may still be in your clipboard history, if that was turned on.</p>

      <h2>Option 1: Try File Explorer first</h2>
      <p>Open your Screenshots folder and type a word you remember into the search box. On some Windows 11 PCs, File Explorer now finds text inside images. In <a href="https://learn.microsoft.com/answers/a/12833550" rel="noopener">a Microsoft Q&amp;A thread</a>, an advisor links this to the <strong>Enhanced</strong> setting for <strong>Find My Files</strong>, under <strong>Settings &gt; Privacy &amp; security &gt; Search</strong>. Don't count on it: test it with a screenshot whose text you know.</p>

      <h2>Option 2: Search every screenshot with Hunch</h2>
      <p>Hunch is a free, open-source app for Windows 10 and 11. It reads the text in your screenshots with the OCR built into Windows, then lets you search all of them from one box. Nothing is uploaded.</p>
      <ol>
        <li><a href="{{DOWNLOAD_URL}}" data-track="download_click">Get Hunch</a>. It looks in your Pictures, Desktop, Downloads and OneDrive folders from the start.</li>
        <li>Let it index. After that, new screenshots are added within seconds.</li>
        <li>Press <kbd>Ctrl</kbd> + <kbd>Win</kbd> + <kbd>Space</kbd> and type any words from the screenshot: an error code, an order number or a name.</li>
      </ol>${shot(
        "search-screenshot",
        "Hunch on Windows with a screenshot of an order confirmation selected, showing the text it read from the picture",
        "Hunch shows the screenshot and the text it read from it. Shown with sample files.",
      )}
      <p>Searching for exact words works right after install. If you also <strong>turn on AI search</strong>, you can describe a screenshot that has little text in it, such as <em>map with a blue route</em>. That's the same way you can <a href="/find-photos-by-description-windows">search photos by description</a>.</p>
      <p><strong>What to expect:</strong> OCR is good with clear, printed text, and can miss tiny, blurry or handwritten words. It uses the languages set up in Windows, so add a language there if your screenshots are in another one. Hunch can read PNG, JPG, WEBP and BMP files.</p>

      <h2>Option 3: You have the screenshot and only need its text</h2>
      <p>These tools copy text out of one picture at a time. They don't search your folders.</p>
      <ul>
        <li><strong>Snipping Tool</strong> (Windows 11): open the image, click <strong>Text actions</strong>, then copy what you need.</li>
        <li><strong>PowerToys Text Extractor</strong> (Windows 10 and 11): press <kbd>Win</kbd> + <kbd>Shift</kbd> + <kbd>T</kbd> and draw a box around the text.</li>
      </ul>

      <h2>Make the next one easier to find</h2>
      <ul>
        <li>Keep all your screenshots in one folder. To move the default one, right-click <strong>Screenshots</strong>, then choose <strong>Properties &gt; Location</strong>.</li>
        <li>Include the window title or web address in the shot. Those are often the words you'll remember later.</li>
        <li>Scanned documents have the same problem. Here's <a href="/search-inside-pdf-files-windows">how to search inside PDFs, including scanned ones</a>.</li>
      </ul>`,
    faq: [
      ["Can Windows search for text inside screenshots?", "Sometimes. File Explorer finds text in images on some Windows 11 PCs. For a way that works on both Windows 10 and 11, use an app with OCR, such as Hunch."],
      ["Where do screenshots go on Windows 11?", "Win + PrtScn saves to the Screenshots folder inside Pictures, and so does Snipping Tool when automatic saving is on. With OneDrive backup, that folder is inside OneDrive. Game Bar saves to the Captures folder inside Videos."],
      ["Do I have to upload my screenshots to search the text in them?", "No. Hunch uses the OCR built into Windows, so the text is read on your own PC. That matters, because screenshots often show private messages, addresses and account numbers."],
    ],
  },

  // -------------------------------------------------------------- Roundup
  {
    slug: "best-photo-search-software-windows",
    section: "photos",
    published: "2026-12-19",
    modified: "2026-12-19",
    image: "og-photos.png",
    title: "Best AI Photo Search Software for Windows (Local, 2026)",
    h1: "The best AI photo search software for Windows in 2026",
    description:
      "Hunch, Lap, PhotoCHAT, PixaFind, Immich, digiKam and Windows Photos compared: which find photos by description, read HEIC, work offline, and are free.",
    lead: "These apps help you find a photo on your own PC without uploading it, and most let you simply type what's in the picture, much like Google Photos. Here's how they compare on price, file types and setup, and which one to pick.",
    note: "Written by the people who make Hunch. We say where another app is the better pick. Details come from each app's own site or its AlternativeTo listing, checked in December 2026. We haven't benchmarked the other apps. Prices change, so check before you buy.",
    body: `
      <h2>The short answer</h2>
      <ul>
        <li><strong>You want one search for photos, screenshots and documents:</strong> Hunch.</li>
        <li><strong>You have iPhone HEIC photos or camera RAW files:</strong> Lap. It's free, and reads far more image formats than Hunch.</li>
        <li><strong>You have a Copilot+ PC:</strong> try the built-in Photos app before installing anything.</li>
        <li><strong>You want a Google Photos replacement for the whole family, phones included:</strong> Immich, if you're happy to run a server.</li>
        <li><strong>You tag and organize a big collection:</strong> digiKam.</li>
      </ul>

      <h2>Comparison table</h2>
      ${table(
        ["App", "Finds photos by description", "HEIC", "Setup", "Price", "Open source"],
        [
          ["<strong>Hunch</strong>", Y, "Not yet", "Windows app", "Free", `${Y}, Apache 2.0`],
          ["Lap", "Yes", "Yes, and RAW", "Windows, Mac or Linux app", "Free", "Yes, GPL"],
          ["Windows Photos", "Copilot+ PCs only", "Opens them with an extension; search not documented", "Built in", "Free", "No"],
          ["PhotoCHAT", "Yes", "Not listed", "Windows app", "$39 once", "No"],
          ["PixaFind", "Yes", "Not listed", "Windows app", "Limited free version, then from $29", "No"],
          ["Immich", "Yes", "Yes", "Self-hosted server (Docker)", "Free", "Yes, AGPL"],
          ["digiKam", "Mainly tags, dates, places and faces", "Yes", "Windows, Mac or Linux app", "Free", "Yes, GPL"],
          ["Pitara", "No, searches dates and places", "Yes", "Windows app", "Free", "No"],
        ],
        true,
      )}
      <p>All of them can search on your own hardware, so none needs your photos in someone else's cloud.</p>

      <h2>Hunch: photos and everything else in one search</h2>
      <p>Hunch isn't a photo manager. It's a search box for your whole PC that also understands pictures. Press <kbd>Ctrl</kbd> + <kbd>Win</kbd> + <kbd>Space</kbd>, type <em>whiteboard from the planning meeting</em>, and it searches your photos along with your notes and slides. It also <a href="/find-screenshot-by-text-windows">reads the text in screenshots</a>.</p>
      <p><strong>Skip it if</strong> you need albums, editing, face recognition, or HEIC and RAW support. <a href="/find-photos-by-description-windows">How photo search works in Hunch</a></p>

      <h2>Lap: a real photo manager with AI search</h2>
      <p><a href="https://github.com/julyx10/lap" rel="noopener">Lap</a> works with the folders you already have, and lists support for more than 60 image, RAW and video formats. Its AI search runs on your device. It's the closest free match if you want to browse and organize photos as well as find them. The Windows installer isn't signed, so Windows may show a warning when you run it.</p>

      <h2>PhotoCHAT and PixaFind: paid, photo-first</h2>
      <p><a href="https://alternativeto.net/software/photochat/about" rel="noopener">PhotoCHAT</a> is a one-time $39 purchase and can use NVIDIA, AMD or Intel hardware to speed things up. <a href="https://alternativeto.net/software/pixafind/about/" rel="noopener">PixaFind</a> has a limited free version and paid licenses from $29. Both say everything runs on your PC.</p>

      <h2>Immich: your own Google Photos</h2>
      <p>Immich backs up phones, shares albums and searches by description. It's a server, though, not a desktop app. On Windows it needs Docker Desktop or WSL 2, and <a href="https://docs.immich.app/install/requirements" rel="noopener">its own documentation</a> strongly discourages running it on anything but Linux. It asks for at least 6 GB of memory. It's a great fit for a home server, and too much if you only want to find a photo.</p>

      <h2>digiKam and Pitara: search by the facts about a photo</h2>
      <p><a href="https://www.digikam.org/about/" rel="noopener">digiKam</a> is a long-standing free photo manager, strong on tags, ratings, dates and locations. <a href="https://alternativeto.net/software/pitara-photo-search-/about/" rel="noopener">Pitara</a> takes plain-English searches such as <em>Paris summer 2019</em>, but matches them to details saved with each photo, like its date and location, not to what the picture shows.</p>

      <h2>How to choose</h2>
      <ol>
        <li><strong>Check your file types first.</strong> If your photos come from an iPhone, look at the file endings. An app that can't read HEIC will miss those files.</li>
        <li><strong>Decide if you want a manager or a search box.</strong> Managers have albums and editing. A search box is quicker when you only need the file.</li>
        <li><strong>Test with ten photos you know.</strong> Describe each one and see how often it shows up in the first few results. That tells you more than any review.</li>
      </ol>`,
    faq: [
      ["What is the best free AI photo search for Windows?", "Lap if you want a photo manager or have HEIC and RAW files. Hunch if you want to search photos, screenshots and documents together. Both are free, open source and run on your PC."],
      ["Is there something like Google Photos search that works offline?", "Yes. Hunch, Lap, PhotoCHAT and PixaFind all search photos by description on your own PC. Immich does too, but you run it as a server."],
      ["Do I need a graphics card to search photos with AI?", "Not for Hunch, which runs on your PC's processor. A graphics card can speed up some other apps, such as PhotoCHAT."],
    ],
  },
];
