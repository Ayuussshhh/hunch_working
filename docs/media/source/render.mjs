// Renders scene.html frame by frame: render(t) draws the exact state at time t.
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

const [scene, outDir, fpsArg] = process.argv.slice(2);
const fps = Number(fpsArg || 30);
mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: true,
  args: ["--allow-file-access-from-files", "--hide-scrollbars", "--force-color-profile=srgb"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(scene).href, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const duration = await page.evaluate(() => window.DURATION);
const frames = Math.round(duration * fps);
for (let i = 0; i < frames; i++) {
  await page.evaluate((t) => window.render(t), i / fps);
  await page.screenshot({ path: `${outDir}/f${String(i).padStart(4, "0")}.png` });
  if (i % 100 === 0) console.log(`frame ${i}/${frames}`);
}
await browser.close();
console.log(`done: ${frames} frames, ${duration}s`);
