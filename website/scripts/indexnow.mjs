// Tells Bing, Yandex, Seznam, Naver and the other IndexNow engines that pages
// changed. Run it after a deploy is live:  npm run indexnow [url ...]
// With no URLs it sends every page in the live sitemaps. Google is not part of
// IndexNow; it reads the sitemaps.
import { readdir, readFile } from "node:fs/promises";

const SITE = (process.env.SITE_URL || "https://hunch.ayushhh.me").replace(/\/+$/, "");
const keyFile = (await readdir("src")).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No IndexNow key file (32 hex characters + .txt) in src/");
const key = (await readFile(`src/${keyFile}`, "utf8")).trim();

let urls = process.argv.slice(2);
if (!urls.length) {
  const index = await (await fetch(`${SITE}/sitemap.xml`)).text();
  for (const sitemap of [...index.matchAll(/<loc>([^<]+\.xml)<\/loc>/g)].map((m) => m[1])) {
    const xml = await (await fetch(sitemap)).text();
    urls.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !u.endsWith(".xml") && !/\.(mp4|jpg)$/.test(u)));
  }
}
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${keyFile}`, urlList: urls }),
});
console.log(`IndexNow: ${response.status} ${response.statusText} for ${urls.length} URLs`);
if (!response.ok && response.status !== 202) process.exitCode = 1;
