// List the searches whose right file leaves or enters the first five between two modes.
// node scripts/benchmark-changes.mjs meaning hybrid
// Reads benchmark/results.csv, or the file given third. docs/BENCHMARKS.md explains the modes.
import { readFileSync } from "node:fs";

const TOP = 5;
const [before, after, path = "benchmark/results.csv"] = process.argv.slice(2);
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!before || !after) fail("Usage: node scripts/benchmark-changes.mjs <mode> <mode> [results.csv]");

// A field may be quoted, and then hold commas, line breaks and doubled quotes.
const parseCsv = (text) => {
  const rows = [[]];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain);
    if (end !== ",") rows.push([]);
  }
  return rows.filter((row) => row.length > 1);
};

const [header = [], ...rows] = parseCsv(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
const column = (name) => {
  const i = header.indexOf(name);
  if (i < 0) fail(`${path} has no "${name}" column.`);
  return i;
};
const [kind, search, from, to] = ["kind", "search", `${before}_rank`, `${after}_rank`].map(column);
if (!rows.length) fail(`${path} has no searches.`);

const inTop = (rank, row) => {
  if (rank !== "not found" && !/^[1-9]\d*$/.test(rank)) fail(`${path}: "${rank}" is not a rank, in: ${row.join(",")}`);
  return rank !== "not found" && Number(rank) <= TOP;
};
const lost = rows.filter((row) => inTop(row[from], row) && !inTop(row[to], row));
const gained = rows.filter((row) => !inTop(row[from], row) && inTop(row[to], row));

console.log(`${before} to ${after}, first ${TOP}, ${rows.length} searches: ${lost.length} lost, ${gained.length} gained`);
for (const [label, list] of [["Lost", lost], ["Gained", gained]]) {
  if (!list.length) continue;
  console.log(`\n| ${label} | Kind | ${before} | ${after} |\n|---|---|---|---|`);
  for (const row of list) {
    console.log(`| ${[search, kind, from, to].map((i) => row[i].replaceAll("|", "\\|").replace(/\s+/g, " ")).join(" | ")} |`);
  }
}
