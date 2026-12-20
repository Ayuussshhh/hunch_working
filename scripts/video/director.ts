// Plays the Hunch demo video in a 1920x1080 page: captions and title cards around
// the real app UI, rendered by the screenshot harness with sample files.
// record.mjs captures it; see README.md.

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const frame = $<HTMLIFrameElement>("#frame");
const frameWrap = $("#frame-wrap");
const caption = $("#caption");
const card = $("#card");
const brand = $("#brand");
const SHOTS = "/scripts/screenshots/shots.html";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function setCaption(title: string, sub: string) {
  caption.classList.add("is-hidden");
  await wait(350);
  caption.querySelector("h1")!.textContent = title;
  caption.querySelector(".sub")!.textContent = sub;
  caption.classList.remove("is-hidden");
}

function hideCaption() {
  caption.classList.add("is-hidden");
}

async function showCard(html: string, ms: number) {
  frameWrap.classList.add("is-hidden");
  hideCaption();
  brand.classList.add("is-hidden");
  card.innerHTML = html;
  card.classList.remove("is-hidden");
  await wait(ms);
  card.classList.add("is-hidden");
  await wait(600);
}

type Caption = [title: string, sub: string];

/**
 * Load a harness page at its window size, scaled into the stage, then bring in
 * its caption and the window together, so no scene opens on an empty stage.
 */
async function loadApp(params: string, width: number, height: number, scale: number, top: number, text: Caption) {
  frameWrap.classList.add("is-hidden");
  hideCaption();
  await wait(600);
  frame.width = String(width);
  frame.height = String(height);
  frameWrap.style.width = `${width}px`;
  frameWrap.style.top = `${top}px`;
  frameWrap.style.transform = `translateX(-50%) scale(${scale})`;
  await new Promise<void>((resolve) => {
    frame.onload = () => resolve();
    frame.src = `${SHOTS}?${params}`;
  });
  // Only now: until the page changes, followSpotlight still sizes the frame to the old one.
  await wait(100);
  frameWrap.style.height = `${height}px`;
  await wait(900);
  if (params.startsWith("view=spotlight")) followSpotlight();
  await setCaption(...text);
  brand.classList.remove("is-hidden");
  frameWrap.classList.remove("is-hidden");
  await wait(700);
}

/** Spotlight's window is as tall as its content, so the stage frame is too. */
function followSpotlight() {
  const panel = frame.contentDocument?.querySelector(".spotlight");
  if (!panel) return;
  frameWrap.style.height = `${Math.ceil(panel.getBoundingClientRect().height)}px`;
  requestAnimationFrame(followSpotlight);
}

/** Change the caption and start a new search from an empty box. */
async function nextSearch(text: Caption, query: string, perChar?: number) {
  await setCaption(...text);
  await clear();
  await wait(500);
  await type(query, perChar);
}

const app = () => frame.contentWindow as Window & typeof globalThis;
const appDoc = () => frame.contentDocument!;

/** Type into the app's search box like a person: a character at a time. */
async function type(text: string, perChar = 60) {
  const input = appDoc().querySelector<HTMLInputElement>("input[type=search], .spotlight-input-wrap input")!;
  input.focus();
  const setter = Object.getOwnPropertyDescriptor(app().HTMLInputElement.prototype, "value")!.set!;
  for (let i = 1; i <= text.length; i++) {
    setter.call(input, text.slice(0, i));
    input.dispatchEvent(new (app().Event)("input", { bubbles: true }));
    await wait(perChar + (text[i - 1] === " " ? 40 : Math.random() * 40));
  }
}

async function clear() {
  const input = appDoc().querySelector<HTMLInputElement>("input[type=search], .spotlight-input-wrap input")!;
  const setter = Object.getOwnPropertyDescriptor(app().HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, "");
  input.dispatchEvent(new (app().Event)("input", { bubbles: true }));
  await wait(250);
}

async function press(key: string, times = 1, gap = 700) {
  for (let i = 0; i < times; i++) {
    appDoc().querySelector("input[type=search]")!.dispatchEvent(new (app().KeyboardEvent)("keydown", { key, bubbles: true }));
    await wait(gap);
  }
}

function click(text: string, within = "body") {
  [...appDoc().querySelectorAll(`${within} button`)].find((b) => b.textContent?.trim().startsWith(text))?.click();
}

async function scrollIn(selector: string, to: number, ms: number) {
  const element = appDoc().querySelector<HTMLElement>(selector);
  if (!element) return;
  const from = element.scrollTop;
  const start = performance.now();
  while (performance.now() - start < ms) {
    const t = (performance.now() - start) / ms;
    element.scrollTop = from + (to - from) * (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    await wait(16);
  }
  element.scrollTop = to;
}

async function pressKeys(ms: number) {
  const keys = [...card.querySelectorAll("kbd")];
  await wait(900);
  for (const key of keys) {
    key.classList.add("is-down");
    await wait(160);
  }
  await wait(700);
  keys.forEach((key) => key.classList.remove("is-down"));
  await wait(ms);
}

async function play() {
  await document.fonts.ready;
  card.classList.add("is-hidden");
  brand.classList.add("is-hidden");
  hideCaption();
  await wait(200);

  await showCard(`<div><img class="mark" src="/hunch.svg" alt="" /><h2>Hunch</h2><p>File search for Windows that understands descriptions</p></div>`, 3400);

  // The search bar.
  await loadApp("view=spotlight", 640, 430, 1.9, 250, [
    "Describe the file",
    "No file says “leaking sink”. The first result says “replace the worn washer”.",
  ]);
  await type("how do I fix a leaking sink");
  await wait(2800);
  await press("ArrowDown", 2, 1000);
  await press("ArrowUp", 2, 450);
  await wait(600);

  await nextSearch(["Or type exact words", "Invoice numbers, error codes and names match character for character."], "INV-2291", 90);
  await wait(3400);

  // The main window, with its preview.
  await loadApp("view=dashboard&progress=0", 1100, 700, 1.16, 220, [
    "Spreadsheets",
    "Results name the sheet and rows, and the preview shows them.",
  ]);
  await type("unpaid invoices from brightline");
  await wait(3800);

  await nextSearch(["Photos, screenshots and scans", "The words in them are read with the OCR built into Windows."], "photo of a receipt");
  await wait(3800);
  await press("ArrowDown", 1, 1800);

  await nextSearch(["Recordings and videos", "Matched by what is in them, not only their names."], "voice note about the deposit");
  await wait(3600);

  frameWrap.classList.add("is-hidden");
  hideCaption();
  brand.classList.add("is-hidden");
  card.innerHTML = `<div><h2>Open it from any app</h2><div class="keys"><kbd>Ctrl</kbd><span class="plus">+</span><kbd>Win</kbd><span class="plus">+</span><kbd>Space</kbd></div></div>`;
  card.classList.remove("is-hidden");
  await pressKeys(2000);
  card.classList.add("is-hidden");
  await wait(600);

  // Folders and the watcher.
  await loadApp("view=dashboard&settings=1&progress=0&ai=ready", 1100, 700, 1.16, 220, [
    "Choose the folders it reads",
    "New and changed files are searchable within seconds.",
  ]);
  await wait(2400);
  await scrollIn(".settings-card", 700, 2800);
  await wait(2400);

  // Turning on AI search.
  await loadApp("view=dashboard&ai=animate&progress=0", 1100, 700, 1.16, 220, [
    "Turn on AI search once",
    "The model is a single download of about 1 GB. After that it works offline.",
  ]);
  await wait(2000);
  click("Turn on AI search", ".ai-card");
  await wait(8200);

  await showCard(
    `<div><img class="mark" src="/hunch.svg" alt="" /><h2>Hunch</h2><p>Free and open source, for Windows 10 and 11.<br />Your files stay on your PC.</p><p class="url">hunch.ayushhh.me</p></div>`,
    5000,
  );
  (window as unknown as { __videoDone: boolean }).__videoDone = true;
}

void play();
