// Guides rendered by compare-pages.mjs:
//   /search-inside-excel-files-windows     searching many workbooks at once

export const guidePages = ({ table, Y }) => [
  {
    slug: "search-inside-excel-files-windows",
    section: "guides",
    published: "2026-12-20",
    modified: "2026-12-20",
    title: "How to Search Inside Multiple Excel Files on Windows | Hunch",
    h1: "How to search inside Excel files on Windows, without opening each one",
    description:
      "Find a word or number in one workbook or a whole folder of Excel files on Windows 10 and 11. Ctrl+F, File Explorer, Agent Ransack and Hunch, step by step.",
    lead: "To search one workbook, press <kbd>Ctrl</kbd> + <kbd>F</kbd> and set <strong>Within</strong> to <strong>Workbook</strong>. To search a folder of them, use File Explorer’s <code>content:</code> search if Windows has indexed the folder, or a search app such as Hunch that reads the cells for you.",
    body: `
      <h2>Which method fits?</h2>
      ${table(
        ["Method", "Searches", "Shows which sheet", "Finds it by description"],
        [
          ["Ctrl + F in Excel", "One open workbook", "Yes", "No"],
          ["File Explorer", "Folders Windows has indexed", "No", "No"],
          ["Agent Ransack", "Any folder, read at search time", "Varies by file", "No"],
          ["<strong>Hunch</strong>", "Every folder you choose", `${Y}, with the rows`, Y],
        ],
      )}

      <h2>1. One workbook: Ctrl + F across all sheets</h2>
      <p>Excel’s Find only looks at the current sheet unless you tell it otherwise.</p>
      <ol>
        <li>Open the workbook and press <kbd>Ctrl</kbd> + <kbd>F</kbd>.</li>
        <li>Choose <strong>Options</strong>.</li>
        <li>Set <strong>Within</strong> to <strong>Workbook</strong>, so every sheet is searched.</li>
        <li>Set <strong>Look in</strong> to <strong>Values</strong> to match what cells show, or <strong>Formulas</strong> to match what was typed into them.</li>
        <li>Choose <strong>Find All</strong> for a list of matches.</li>
      </ol>
      <p>If a number you can see isn’t found, check <strong>Look in</strong> first. A total of 1,200 made by <code>=SUM(B2:B9)</code> is only found under Values.</p>

      <h2>2. A folder of workbooks: File Explorer</h2>
      <p>File Explorer can look inside files, as long as Windows has indexed their contents.</p>
      <ol>
        <li>Open the folder, click the search box and type <code>content:"brightline"</code>.</li>
        <li>No results? Open the Start menu, type <strong>Indexing Options</strong> and check that the folder is in the list. If it isn’t, choose <strong>Modify</strong> and add it.</li>
        <li>Choose <strong>Advanced</strong>, then <strong>File Types</strong>. Find <code>xlsx</code> and <code>xls</code>, and select <strong>Index Properties and File Contents</strong>.</li>
        <li>On the <strong>Index Settings</strong> tab, choose <strong>Rebuild</strong>, and give it time to finish.</li>
      </ol>
      <p><strong>If it still finds nothing,</strong> you’re not alone. In a long <a href="https://techcommunity.microsoft.com/t5/windows-11/windows-11-file-explorer-search-contents-fails/td-p/2934905" rel="noopener">Microsoft community thread</a>, people report content search missing Excel files even after a rebuild, and there’s no confirmed fix in it. We cover the other causes in <a href="/windows-search-not-finding-files">Windows Search not finding files</a>.</p>

      <h2>3. A one-off search: Agent Ransack</h2>
      <p><a href="https://www.mythicsoft.com/agentransack/" rel="noopener">Agent Ransack</a> is free for personal and commercial use and supports popular Office formats. Pick a folder, put your word in <strong>Containing text</strong> and start the search. It reads files as it goes instead of keeping an index. That makes it thorough, but slow if you search the same large folder often.</p>

      <h2>4. Every workbook, every time: Hunch</h2>
      <p>Hunch is a free, open-source app that reads your spreadsheets once, then keeps up as they change. Press <kbd>Ctrl</kbd> + <kbd>Win</kbd> + <kbd>Space</kbd> anywhere and type a word, a number, or a description.</p>
      <figure class="shot">
        <img src="/assets/screens/try-sheet.webp" srcset="/assets/screens/try-sheet-1000.webp 1000w, /assets/screens/try-sheet.webp 2000w" sizes="(max-width: 760px) 100vw, 720px" width="2000" height="1240" alt="Hunch results for “unpaid invoices from brightline”. Freelance budget 2026.xlsx comes first, with Invoices, Rows 1–7 as the location and the rows shown as a table.">
        <figcaption>The result names the sheet and the rows, and the preview shows them. Shown with sample files.</figcaption>
      </figure>
      <ul>
        <li><strong>All visible sheets</strong> in <code>.xlsx</code>, <code>.xls</code> and <code>.ods</code> files are read, along with their names. CSV files are too.</li>
        <li><strong>Exact values match exactly,</strong> so <code>INV-2291</code> finds that invoice.</li>
        <li><strong>Descriptions work too.</strong> “What we spent on travel” can find a sheet headed Flights and hotels, once AI search is turned on.</li>
        <li><strong>It’s private.</strong> The index and the AI model are on your PC, and no workbook is uploaded.</li>
      </ul>
      <p><strong>What it doesn’t do:</strong> Hunch reads the results saved in a workbook, so it won’t find text inside a formula, and it doesn’t recalculate anything. It skips hidden sheets and files larger than 80 MB, and it doesn’t read <code>.xlsb</code> files.</p>

      <h2>Searching for a formula</h2>
      <p>Use Excel itself: <kbd>Ctrl</kbd> + <kbd>F</kbd>, <strong>Within: Workbook</strong>, <strong>Look in: Formulas</strong>. Searching for <code>VLOOKUP(</code> lists every cell that uses it. You have to open each workbook to do this.</p>`,
    faq: [
      ["How do I search all sheets in Excel at once?", "Press Ctrl+F, choose Options, set Within to Workbook, then choose Find All. Excel lists every match in every sheet of the open workbook."],
      ["How do I search multiple Excel files without opening them?", "In File Explorer, open the folder and search for content:\"your words\". Windows must have indexed the contents of that folder. If that misses files, a search app such as Hunch or Agent Ransack reads the workbooks for you."],
      ["Why can't Windows find text inside my Excel files?", "Usually the folder isn't indexed, or the xlsx file type is set to index properties only. Both settings are in Indexing Options. Some people still get no results after fixing them and rebuilding the index."],
      ["Can I search Excel files without uploading them?", "Yes. Excel, File Explorer, Agent Ransack and Hunch all search on your own PC."],
    ],
  },
];
