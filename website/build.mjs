// Builds the static site from src/ into dist/.
//
// It fills {{TOKENS}} in the pages from environment variables and from the app
// repository on GitHub: the latest release (for the download button) and
// CHANGELOG.md (for the changelog page). Settings, all optional:
//
//   SITE_URL                  Public origin. On Vercel it defaults to the production domain.
//   GTM_ID                    Google Tag Manager container, "GTM-…". Default: GTM-N7TMFFBS.
//                             Set it to "off" to drop the container.
//   GA_MEASUREMENT_ID         Google Analytics 4 ID, "G-…". Used only when GTM is off;
//                             with GTM, set up the GA4 tag inside the container.
//   GOOGLE_SITE_VERIFICATION  Search Console HTML-tag verification code.
//   MS_STORE_ID               Microsoft Store product ID; shows "Get it from Microsoft".
//   HUNCH_REPO                GitHub repository of the app. Default: Keystones-Lab/hunch
//   GITHUB_TOKEN              Raises the GitHub API rate limit for frequent builds.
//   CHANGELOG_FILE            Read the changelog from a local file instead (for previews).
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { extname, join } from "node:path";
import { marked } from "marked";

const env = process.env;
const REPO = env.HUNCH_REPO || "Keystones-Lab/hunch";
const SITE_URL = (
  env.SITE_URL ||
  (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/+$/, "");
const GITHUB = `https://github.com/${REPO}`;
const isProduction = env.VERCEL_ENV === "production";
const GTM_ID = /^GTM-[A-Z0-9]+$/.test(env.GTM_ID ?? "") ? env.GTM_ID : env.GTM_ID ? "" : "GTM-N7TMFFBS";

const escape = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

async function fetchGitHub(url, as = "json") {
  const headers = { "User-Agent": "hunch-website-build", Accept: "application/vnd.github+json" };
  if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  try {
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return as === "json" ? await response.json() : await response.text();
  } catch (error) {
    console.warn(`warning: could not fetch ${url}: ${error.message}`);
    return null;
  }
}

// ---- Data from the app repository ----
const repoInfo = await fetchGitHub(`https://api.github.com/repos/${REPO}`);
const stars = Number.isFinite(repoInfo?.stargazers_count) ? repoInfo.stargazers_count : null;
const GITHUB_MARK = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>`;
// A GitHub-style "Star | count" button. The count is filled in at build time and
// refreshed in the browser by /assets/stars.js.
const starButton = (extra = "") => `<a class="gh-star${extra}" href="${GITHUB}" data-track="star_click" aria-label="Star Hunch on GitHub${stars !== null ? `, ${stars} stars` : ""}">`
  + `<span class="gh-star-label">${GITHUB_MARK}<span>Star</span></span>`
  + `<span class="gh-star-count" data-stars${stars === null ? " hidden" : ""}>${stars ?? ""}</span></a>`;
const releases = ((await fetchGitHub(`https://api.github.com/repos/${REPO}/releases?per_page=50`)) ?? [])
  .filter((r) => !r.draft && !r.prerelease);
const latest = releases[0];
// The offline installer is the Microsoft Store build; the website offers the small one.
const installer = latest?.assets.find((a) => /_x64-setup\.exe$/.test(a.name) && !/offline/.test(a.name));
const version = latest?.tag_name.replace(/^v/, "");
// The copy on main wins; the one in this checkout is the fallback, so the page is
// never empty when main has no CHANGELOG.md or GitHub is unreachable.
const changelogSource = env.CHANGELOG_FILE
  ? await readFile(env.CHANGELOG_FILE, "utf8")
  : (await fetchGitHub(`https://raw.githubusercontent.com/${REPO}/main/CHANGELOG.md`, "text")) ??
    (await readFile("CHANGELOG.md", "utf8").catch(() => null)) ??
    (await readFile("../CHANGELOG.md", "utf8").catch(() => null));

const sections = (changelogSource ?? "")
  .split(/^## \[/m)
  .slice(1)
  .map((chunk) => {
    const [heading, ...body] = chunk.split(/\r?\n/);
    const [, name, date] = heading.match(/^(.+?)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?/) ?? [];
    return { name, date, body: body.join("\n").trim() };
  })
  .filter((s) => s.name && s.body);

// The newest changelog section as a short list for the home page.
function renderLatest() {
  const first = sections[0];
  if (!first) return `<p><a href="/changelog">Read the changelog</a></p>`;
  const items = [...first.body.matchAll(/^- (.+)$/gm)].slice(0, 5).map((m) => `<li>${marked.parseInline(m[1])}</li>`);
  const title = first.name === "Unreleased"
    ? "Coming in the next release"
    : `Version ${escape(first.name)}${first.date ? `, ${formatDate(first.date)}` : ""}`;
  return `<div><h3>${title}</h3><ul>${items.join("")}</ul><p><a href="/changelog">Full changelog →</a></p></div>`;
}

function renderChangelog() {
  if (!sections.length) {
    return `<p>The changelog could not be loaded. See <a href="${GITHUB}/releases">releases on GitHub</a>.</p>`;
  }
  const byTag = new Map(releases.map((r) => [r.tag_name.replace(/^v/, ""), r]));
  return sections
    .map((s) => {
      const upcoming = s.name === "Unreleased";
      const release = byTag.get(s.name);
      const id = upcoming ? "upcoming" : `v${s.name}`;
      const title = upcoming ? "Coming next" : `Version ${escape(s.name)}`;
      const meta = [
        s.date ? `<time datetime="${s.date}">${formatDate(s.date)}</time>` : "",
        release ? `<a href="${release.html_url}" data-track="changelog_release_click">Download from GitHub</a>` : "",
        upcoming ? "In development, not released yet" : "",
      ].filter(Boolean).join(" · ");
      return `<section class="release" id="${id}">
  <header><h2><a href="#${id}">${title}</a></h2><p>${meta}</p></header>
  <div>${marked.parse(s.body)}</div>
</section>`;
    })
    .join("\n");
}

// ---- Shared page parts ----
const downloadUrl = installer?.browser_download_url ?? (releases.length ? `${GITHUB}/releases/latest` : GITHUB);
const NAV = `<header class="nav">
    <div class="container">
      <a class="logo" href="/"><img src="/assets/hunch.svg" alt="" width="28" height="28">Hunch</a>
      <nav class="nav-links" aria-label="Main">
        <a class="hide-sm" href="/#features">Features</a>
        <a class="hide-sm" href="/paste-into-ai">Paste into AI</a>
        <a class="hide-sm" href="/#demo">Demo</a>
        <a class="hide-sm" href="/#guides">Guides</a>
        <a class="hide-sm" href="/best-file-search-software-windows">Compare</a>
        <a class="hide-sm" href="/changelog">Changelog</a>
        ${starButton()}
        <a class="button button-primary button-small" href="${downloadUrl}" data-track="download_click">${installer ? "Download" : "Get Hunch"}</a>
      </nav>
    </div>
    <script src="/assets/stars.js" defer></script>
  </header>`;
const FOOTER_LINKS = {
  Guides: [
    ["/paste-files-into-chatgpt-claude-windows", "Give ChatGPT or Claude a file"],
    ["/how-to-find-a-document-on-my-computer", "Find a document on your PC"],
    ["/find-file-without-knowing-name", "Find a file without its name"],
    ["/search-text-in-files-windows", "Search text inside files"],
    ["/windows-search-not-finding-files", "Fix Windows Search"],
    ["/search-inside-excel-files-windows", "Search inside Excel files"],
    ["/search-inside-pdf-files-windows", "Search inside PDFs"],
    ["/search-inside-word-documents-windows", "Search inside Word documents"],
    ["/find-photos-by-description-windows", "Search photos by description"],
    ["/find-screenshot-by-text-windows", "Find a screenshot by its text"],
  ],
  "Use cases": [
    ["/use-cases", "All use cases"],
    ["/document-search-for-lawyers", "For lawyers"],
    ["/document-search-for-doctors", "For doctors"],
    ["/find-invoices-on-your-computer", "Find invoices"],
    ["/find-test-cases-and-logs-qa", "For QA testers"],
    ["/test-cases-for-search-functionality", "Search test cases"],
  ],
  Compare: [
    ["/best-ways-to-give-ai-your-files-windows", "Give AI your files faster"],
    ["/hunch-vs-windows-recall", "Hunch vs Windows Recall"],
    ["/best-file-search-software-windows", "Best file search tools"],
    ["/best-local-ai-file-search-windows", "Best local AI file search"],
    ["/best-photo-search-software-windows", "Best photo search apps"],
    ["/hunch-vs-everything-vs-windows-search", "Hunch vs Everything"],
    ["/hunch-vs-anytxt-searcher", "Hunch vs AnyTXT"],
    ["/hunch-vs-copernic-desktop-search", "Hunch vs Copernic"],
    ["/hunch-vs-docfetcher-vs-recoll", "Hunch vs DocFetcher and Recoll"],
  ],
  "How it works": [
    ["/what-is-hunch", "What is Hunch?"],
    ["/paste-into-ai", "Paste into AI tools"],
    ["/semantic-vs-keyword-search", "Semantic vs keyword search"],
    ["/semantic-search-windows-without-copilot-pc", "Semantic search without Copilot+"],
    ["/privacy", "Privacy"],
    ["/changelog", "Changelog"],
  ],
  Project: [
    [GITHUB, "GitHub"],
    [`${GITHUB}/blob/main/CONTRIBUTING.md`, "Contribute"],
    [`${GITHUB}/issues`, "Report a bug"],
  ],
};
const FOOTER = `<footer class="footer">
    <div class="container">
      <div>
        <a class="logo" href="/"><img src="/assets/hunch.svg" alt="" width="28" height="28">Hunch</a>
        <p>Free, open-source file search for Windows, by Keystones Lab.</p>
      </div>
      ${Object.entries(FOOTER_LINKS).map(([title, links]) => `<nav aria-label="${title}">
        <p>${title}</p>
        ${links.map(([href, text]) => `<a href="${href}">${text}</a>`).join("\n        ")}
      </nav>`).join("\n      ")}
    </div>
  </footer>`;

// ---- Tokens ----
const tokens = {
  SITE_URL,
  GITHUB,
  STAR_BUTTON: starButton(" gh-star-large"),
  // Goes right after <head>. Consent Mode v2 starts "denied" (or "granted" for a
  // visitor who already accepted). The GTM container loads after the page.
  GOOGLE_TAG: GTM_ID
    ? `<script>
  window.hunchTagManager = true;
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  var hunchConsent = null;
  try { hunchConsent = localStorage.getItem("hunch-analytics-consent"); } catch (e) {}
  gtag("consent", "default", {
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    analytics_storage: hunchConsent === "granted" ? "granted" : "denied",
    wait_for_update: 500
  });
  dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  // Load the container once the page has rendered, so it never delays it.
  addEventListener("load", function () {
    setTimeout(function () {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";
      document.head.appendChild(s);
    }, 1);
  });
  </script>`
    : "",
  GA_MEASUREMENT_ID: /^G-[A-Z0-9]+$/.test(env.GA_MEASUREMENT_ID ?? "") ? env.GA_MEASUREMENT_ID : "",
  NAV,
  FOOTER,
  // Let results show a full-size image and a long snippet, plus Search Console's tag.
  SITE_VERIFICATION: `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">` +
    (env.GOOGLE_SITE_VERIFICATION
      ? `\n  <meta name="google-site-verification" content="${escape(env.GOOGLE_SITE_VERIFICATION)}">`
      : ""),
  // Before the first release, send people to the project page rather than an empty releases list.
  DOWNLOAD_URL: downloadUrl,
  DOWNLOAD_TEXT: installer ? "Download for Windows" : "Get it on GitHub",
  // Say plainly whether there is an installer yet; both change at the first release.
  HUNCH_SETUP: installer ? "Installer" : "Source code; installer not released yet",
  HUNCH_AVAILABILITY: installer
    ? `Version ${escape(version)}, released ${formatDate(latest.published_at)}. <a href="${installer.browser_download_url}" data-track="download_click">Download the installer</a>`
    : "The source code is public. The first Windows installer hasn't been released yet",
  HUNCH_AVAILABILITY_TEXT: installer ? `Windows installer, version ${version}` : "source code is public; the first Windows installer has not been released yet",
  VERSION_NOTE: latest
    ? `Version ${escape(version)} · Windows 10 and 11 · Free and open source`
    : `Free and open source. The first installer is on its way; until then, build it from the source.`,
  SOFTWARE_VERSION_LD: version ? `"softwareVersion": "${escape(version)}",` : "",
  STORE_BUTTON: env.MS_STORE_ID
    ? `<a class="button button-secondary" href="https://apps.microsoft.com/detail/${encodeURIComponent(env.MS_STORE_ID)}" data-track="store_click">Get it from Microsoft</a>`
    : "",
  CHANGELOG: renderChangelog(),
  LATEST_CHANGES: renderLatest(),
  BUILD_DATE: new Date().toISOString().slice(0, 10),
};

// ---- Build ----
const fill = (text, file) =>
  text.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => {
    if (!(key in tokens)) throw new Error(`${file}: unknown token ${match}`);
    return tokens[key];
  });

await rm("dist", { recursive: true, force: true });
await cp("src", "dist", { recursive: true });

const pages = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if ([".html", ".js", ".txt", ".xml"].includes(extname(entry.name))) {
      await writeFile(path, fill(await readFile(path, "utf8"), path));
      if (entry.name.endsWith(".html") && entry.name !== "404.html") pages.push(path);
    }
  }
}
await walk("dist");

// Version every /assets/ link with a hash of the file, so a changed file gets a
// new URL. Without it a browser can keep an hour-old site.css next to new HTML.
const hashes = new Map();
async function assetHash(path) {
  if (!hashes.has(path)) {
    const bytes = await readFile(join("dist", path)).catch(() => null);
    hashes.set(path, bytes && createHash("sha256").update(bytes).digest("hex").slice(0, 10));
  }
  return hashes.get(path);
}
async function versionAssets(file) {
  const text = await readFile(file, "utf8");
  const found = [...text.matchAll(/(?<=["'\s,(])\/assets\/(?!fonts\/)([^"'\s?#)]+)(?:\?v=[\w-]+)?/g)];
  let out = text;
  for (const m of found.reverse()) {
    const hash = await assetHash(join("assets", m[1]));
    if (hash) out = out.slice(0, m.index) + `/assets/${m[1]}?v=${hash}` + out.slice(m.index + m[0].length);
  }
  if (out !== text) await writeFile(file, out);
}
for (const page of [...pages, "dist/404.html"]) await versionAssets(page);

// Each page's lastmod comes from the dateModified in its JSON-LD, when it has one.
const entries = await Promise.all(
  pages.map(async (p) => {
    const url = p.replace(/\\/g, "/").replace(/^dist\//, "/").replace(/index\.html$/, "").replace(/\.html$/, "");
    const modified = (await readFile(p, "utf8")).match(/"dateModified":\s*"(\d{4}-\d{2}-\d{2})"/)?.[1];
    return { url, modified };
  }),
);
entries.sort((a, b) => a.url.localeCompare(b.url));

// The demo video, listed on the home page so it can appear in video results.
const VIDEO = `
    <video:video>
      <video:thumbnail_loc>${SITE_URL}/assets/video/hunch-demo-poster.jpg</video:thumbnail_loc>
      <video:title>Hunch demo: AI file search for Windows</video:title>
      <video:description>Searching by meaning and by keyword, finding rows in spreadsheets, reading text in photos and scans, finding recordings, and turning on AI search with one click.</video:description>
      <video:content_loc>${SITE_URL}/assets/video/hunch-demo.mp4</video:content_loc>
      <video:duration>88</video:duration>
      <video:publication_date>2026-12-21</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`;

// One sitemap per kind of page, listed from sitemap.xml (a sitemap index), so
// Search Console can report how much of each kind is indexed.
const kindOf = (url) =>
  ["/", "/changelog", "/privacy", "/what-is-hunch", "/paste-into-ai", "/use-cases"].includes(url) ? "pages"
    : /^\/(hunch-vs-|best-)/.test(url) ? "compare"
    : "guides";
const kinds = ["pages", "guides", "compare"];
for (const kind of kinds) {
  await writeFile(
    `dist/sitemap-${kind}.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${entries
  .filter(({ url }) => kindOf(url) === kind)
  .map(({ url, modified }) => {
    const lastmod = modified ? `<lastmod>${modified}</lastmod>` : "";
    const video = url === "/" ? VIDEO + "\n  " : "";
    return `  <url><loc>${SITE_URL}${url}</loc>${lastmod}${video}</url>`;
  })
  .join("\n")}
</urlset>
`,
  );
}
await writeFile(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${kinds
  .map((kind) => {
    const dates = entries.filter(({ url }) => kindOf(url) === kind).map((e) => e.modified).filter(Boolean).sort();
    const lastmod = dates.length ? `<lastmod>${dates.at(-1)}</lastmod>` : "";
    return `  <sitemap><loc>${SITE_URL}/sitemap-${kind}.xml</loc>${lastmod}</sitemap>`;
  })
  .join("\n")}
</sitemapindex>
`,
);

// llms-full.txt: every page's main content as plain Markdown, in one file, so an
// AI assistant can read the whole site in one request. llms.txt is the index.
const decode = (t) =>
  t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rarr;|→/g, "→").replace(/&middot;/g, "·");
function toMarkdown(html) {
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
  return decode(
    main
      .replace(/<(script|style|svg|video|button)[\s\S]*?<\/\1>/g, "")
      .replace(/<summary[^>]*>([\s\S]*?)<\/summary>/g, "\n**$1**\n")
      .replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/g, (_, n, t) => `\n\n${"#".repeat(Number(n))} ${t}\n\n`)
      .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, t) =>
        `[${t.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()}](${
          href.startsWith("/") ? SITE_URL + href : href.startsWith("#") ? `${SITE_URL}/${href}` : href})`)
      .replace(/<li[^>]*>/g, "\n- ")
      .replace(/<\/t[hd]>\s*<t[hd][^>]*>/g, " | ")
      .replace(/<tr[^>]*>\s*<t[hd][^>]*>/g, "\n| ")
      .replace(/<\/t[hd]>\s*<\/tr>/g, " |")
      .replace(/<(strong|b)>([\s\S]*?)<\/\1>/g, "**$2**")
      .replace(/<kbd>([\s\S]*?)<\/kbd>/g, "$1")
      .replace(/<(p|div|section|ul|ol|table|tbody|thead|br)[^>]*>/g, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    // Tables: rows on consecutive lines, with a separator under the header row.
    .replace(/(^\|.*\|$)\n\n(?=\|)/gm, "$1\n")
    .replace(/(^|\n\n)(\|.*\|)\n(?=\|)/g, (_, lead, head) =>
      `${lead}${head}\n|${" --- |".repeat(head.split(" | ").length)}\n`)
    .trim();
}
const full = [];
for (const { url } of entries) {
  const file = url === "/" ? "dist/index.html" : `dist${url}.html`;
  const html = await readFile(file, "utf8");
  const title = decode(html.match(/<title>([^<]+)<\/title>/)?.[1] ?? url);
  full.push(`---\n\nURL: ${SITE_URL}${url}\nTitle: ${title}\n\n${toMarkdown(html)}`);
}
const index = await readFile("dist/llms.txt", "utf8");
await writeFile("dist/llms-full.txt", `${index.split("\n## Pages")[0].trim()}\n\nThis file holds the full text of every page on ${SITE_URL}. The short index is ${SITE_URL}/llms.txt.\n\n${full.join("\n\n")}\n`);

console.log(`Built ${pages.length} pages for ${SITE_URL}`);
console.log(`Latest release: ${latest ? latest.tag_name : "none"} · changelog: ${changelogSource ? "loaded" : "unavailable"}`);
if (isProduction && !changelogSource) console.warn("warning: production build without a changelog");
