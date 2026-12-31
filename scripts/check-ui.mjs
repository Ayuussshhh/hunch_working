// Clicks and types through the real UI, with sample data in place of Rust, and
// checks what it shows and what it asks Rust to do:
//
//   npm run check:ui
//
// Needs Microsoft Edge, which Windows 10 and 11 have.
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({ server: { port: 1438, strictPort: true, watch: null }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "msedge" });
const url = "http://localhost:1438/scripts/screenshots/shots.html?";
const invoices = `q=${encodeURIComponent("unpaid invoices from brightline")}`;
let failed = 0;
const checks = [];
const check = (...args) => checks.push(args);

/** Open a screen, run `steps`, and report anything that went wrong. */
async function run([name, params, steps]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(url + params, { waitUntil: "commit" });
    await page.locator(".app, .spotlight").waitFor();
    const equal = async (what, get, wanted) => {
      let got;
      for (const end = Date.now() + 4000; Date.now() < end; await page.waitForTimeout(50)) {
        got = await get();
        if (JSON.stringify(got) === JSON.stringify(wanted)) return;
      }
      throw new Error(`${what}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(got)}`);
    };
    const calls = (command) => page.evaluate((c) => window.hunchCalls.filter(([cmd]) => cmd === c).map(([, args]) => args), command);
    await steps({ page, equal, calls, text: (selector) => page.locator(selector).allInnerTexts() });
    if (errors.length) throw new Error(errors.join("; "));
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}\n      ${error.message.split("\n")[0]}`);
  }
  await page.close();
}

const names = (items) => items.map((path) => path.split("\\").pop());
const copied = (calls) => async () => (await calls("copy_files")).map(({ paths }) => names(paths));
const pasted = (calls) => async () => (await calls("paste_hits")).map(({ kind, items }) => [kind, ...names(items.map((i) => i.path))]);

check("paste bar: Enter pastes the passage", `view=spotlight&paste=Claude&${invoices}`, async ({ page, equal, calls, text }) => {
  await equal("footer", async () => (await text(".spotlight-foot span"))[0], "Enter to paste this passage into Claude");
  await page.keyboard.press("Enter");
  await equal("pasted", pasted(calls), [["text", "Freelance budget 2026.xlsx"]]);
});

check("paste bar: Tab picks several, across searches", `view=spotlight&paste=Claude&${invoices}`, async ({ page, equal, calls, text }) => {
  await page.locator(".hit").first().waitFor();
  await equal("mode", async () => (await text(".spotlight-foot")).join().includes("Tab to pick several"), true);
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await equal("count", () => text(".spotlight-count"), ["2 picked"]);
  await page.locator("input").fill("nothing matches this");
  await equal("footer without results", async () => (await text(".spotlight-foot span"))[0], "Enter to paste 2 passages into Claude");
  await page.locator("input").fill("how do I fix a leaking sink");
  await page.locator(".hit", { hasText: "Home repairs" }).waitFor();
  await page.keyboard.press("Tab");
  await equal("count", () => text(".spotlight-count"), ["3 picked"]);
  await page.keyboard.press("Tab");
  await equal("Tab again takes it out", () => text(".spotlight-count"), ["2 picked"]);
  await page.keyboard.press("Shift+Enter");
  await equal("pasted", pasted(calls), [["file", "Freelance budget 2026.xlsx", "Re overdue payment.txt"]]);
  await equal("picks are cleared", () => text(".spotlight-count"), []);
});

check("search bar: Enter opens, Tab does not pick, Ctrl+C copies the file", `view=spotlight&${invoices}`, async ({ page, equal, calls, text }) => {
  await page.locator(".hit").first().waitFor();
  await page.keyboard.press("Tab");
  await equal("nothing picked", () => text(".spotlight-count"), []);
  await page.locator("input").focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Control+c");
  await equal("copied", copied(calls), [["Freelance budget 2026.xlsx"]]);
  await page.keyboard.press("Enter");
  await equal("opened", async () => names((await calls("open_path")).map((c) => c.path)), ["Freelance budget 2026.xlsx"]);
});

check("results: click keeps the keyboard, Ctrl+click adds, Esc clears", `view=dashboard&progress=0&${invoices}`, async ({ page, equal, calls, text }) => {
  const hit = page.locator(".hit");
  await hit.nth(1).click();
  await page.keyboard.press("Control+c");
  await equal("copied after a click", copied(calls), [["Re overdue payment.txt"]]);
  await equal("message", async () => (await text(".toast"))[0]?.startsWith("File copied"), true);
  await hit.nth(3).click({ modifiers: ["Control"] });
  await equal("selected", () => text(".selection-count"), ["2 files selected"]);
  await page.keyboard.press("Control+c");
  await equal("copied both", async () => (await copied(calls)()).at(-1), ["Re overdue payment.txt", "Client overview.pptx"]);
  await page.keyboard.press("Escape");
  await equal("selection cleared", () => text(".selection-count"), []);
  await equal("search kept", () => page.locator("input[type=search]").inputValue(), "unpaid invoices from brightline");
  await hit.nth(0).click();
  await hit.nth(2).click({ modifiers: ["Shift"] });
  await equal("range", () => text(".selection-count"), ["3 files selected"]);
  await page.keyboard.press("Enter");
  await equal("Enter opens", async () => (await calls("open_path")).length, 1);
});

check("results: the highlighted file joins the first Ctrl+click", `view=dashboard&progress=0&${invoices}`, async ({ page, equal, text }) => {
  await page.locator(".hit").nth(2).click({ modifiers: ["Control"] });
  await equal("selected", () => text(".selection-count"), ["2 files selected"]);
});

check("library: click selects, double-click opens, Ctrl+C copies", "view=dashboard&progress=0&tab=Library", async ({ page, equal, calls, text }) => {
  const row = page.locator("tr.is-clickable");
  await page.locator(".page-head", { hasText: "Library" }).waitFor();
  await row.nth(0).click();
  await equal("selected", () => text(".selection-count"), ["Home repairs.docx"]);
  await equal("not opened", async () => (await calls("open_path")).length, 0);
  await row.nth(2).click({ modifiers: ["Shift"] });
  await page.keyboard.press("Control+c");
  await equal("copied", async () => (await copied(calls)())[0]?.length, 3);
  await page.getByRole("button", { name: "Copy paths" }).click();
  await equal("paths copied", async () => (await calls("copy_text"))[0]?.text.split("\r\n").length, 3);
  await row.nth(1).dblclick();
  await equal("opened", async () => (await calls("open_path")).length, 1);
  await page.keyboard.press("Escape");
  await equal("cleared", () => text(".selection-count"), []);
});

check("settings: record, refuse, cancel, turn off and reset a shortcut", "view=dashboard&progress=0&settings=Shortcuts", async ({ page, equal, calls, text }) => {
  const field = page.locator(".shortcut").nth(1);
  const keys = async () => (await field.locator(".shortcut-keys").innerText()).replace(/\s+/g, "+");
  await field.locator(".shortcut-keys").click();
  await equal("listening", keys, "Press+the+new+keys");
  await page.keyboard.press("Control+Alt+h");
  await equal("new keys", keys, "Ctrl+Alt+H");
  await field.locator(".shortcut-keys").click();
  await page.keyboard.press("Control+c");
  await equal("refused", () => text(".shortcut-error"), ["Apps use Ctrl+C themselves. Add Alt, Shift or Win."]);
  await equal("old keys kept", keys, "Ctrl+Alt+H");
  await field.locator(".shortcut-keys").click();
  await page.keyboard.press("Escape");
  await equal("Esc cancels", keys, "Ctrl+Alt+H");
  await field.locator(".shortcut-keys").click();
  await page.locator(".shortcut-keys").first().click();
  await equal("only one listens", async () => page.locator(".shortcut-keys.is-recording").count(), 1);
  await page.keyboard.press("Escape");
  await field.getByRole("button", { name: "Turn off" }).click();
  await equal("off", keys, "Not+set");
  await field.getByRole("button", { name: "Use default" }).click();
  await equal("default", keys, "Alt+Shift+Space");
  await equal("sent to Rust", async () => (await calls("set_shortcut")).map((c) => c.keys), ["ctrl+alt+h", "ctrl+c", "", null]);
  await equal("shortcuts are taken back", async () => (await calls("record_shortcut")).at(-1), { recording: false });
});

check("settings: every section opens", "view=dashboard&progress=0&settings=1", async ({ page, equal, text }) => {
  for (const [tab, shows] of [["Folders", "Folders Hunch reads"], ["Indexing", "Keep the index up to date"], ["AI search", "AI search is on"], ["General", "Start Hunch when I sign in"]]) {
    await page.getByRole("tab", { name: tab }).click();
    await equal(tab, async () => (await text(".settings-body")).join().includes(shows), true);
  }
});

// Let Vite prepare the pages first, so no check has to wait for that.
for (const view of ["spotlight", "dashboard"]) {
  const page = await browser.newPage();
  await page.goto(`${url}view=${view}`, { waitUntil: "commit" });
  await page.locator(".app, .spotlight").waitFor({ timeout: 120_000 });
  await page.close();
}
const worker = async () => { while (checks.length) await run(checks.shift()); };
await Promise.all([worker(), worker()]);

await browser.close();
await server.close();
console.log(failed ? `\n${failed} failed` : "\nAll passed");
process.exit(failed ? 1 : 0);
