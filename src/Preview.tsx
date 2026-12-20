// The file preview shared by the dashboard and the search window.
import { useEffect, useState, type ReactNode } from "react";
import { invoke } from "@tauri-apps/api/core";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { FileIcon, fileKind, folderTrail, formatBytes } from "./fileKind";
import { Icon } from "./icons";
import type { SearchHit } from "./useFileSearch";

interface FilePreview {
  path: string;
  name: string;
  file_type: string;
  size: number;
  location: string;
  content: string;
  query: string;
  /** A small JPEG of the picture, for image files. */
  image?: string | null;
}

/** The passage around a result, loaded shortly after it is selected. */
export function usePreview(hit: SearchHit | undefined, query: string) {
  const [loaded, setLoaded] = useState<{ hit: SearchHit; data?: FilePreview; error?: string } | null>(null);
  useEffect(() => {
    if (!hit) return;
    let current = true;
    const timer = window.setTimeout(() => {
      void invoke<FilePreview>("preview_file", {
        path: hit.path, chunkId: hit.chunk_id,
        lineStart: hit.line_start, lineEnd: hit.line_end,
        pageNumber: hit.page_number, slideNumber: hit.slide_number, query,
      }).then(data => {
        if (current) setLoaded({ hit, data });
      }).catch(error => {
        if (current) setLoaded({ hit, error: String(error) });
      });
    }, 80);
    return () => { current = false; window.clearTimeout(timer); };
  }, [hit, query]);
  return hit && loaded?.hit === hit ? loaded : null;
}

// Words too common to be worth marking.
const STOP_WORDS = new Set(
  "a about an and are as at be by do for from has have how i in is it its me my no not of on or our so that the this to was we what when where which who why with you your".split(" "),
);

/** The backend marks matched words as ⟦word⟧. */
export function highlightSnippet(snippet: string): ReactNode[] {
  return snippet.split(/⟦(.*?)⟧/s).map((part, i) =>
    i % 2 && !STOP_WORDS.has(part.toLowerCase())
      ? <mark key={i} className="hit-mark">{part}</mark>
      : <span key={i}>{part}</span>,
  );
}

function highlightPreview(content: string, query: string): ReactNode {
  // Whole words only, in any script, so "art" does not light up "start".
  const tokens = (query.match(/[\p{L}\p{N}_]+/gu) ?? [])
    .filter(token => token.length >= 2 && !STOP_WORDS.has(token.toLowerCase()));
  if (tokens.length === 0) return content;
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])(${tokens.join("|")})(?![\\p{L}\\p{N}_])`, "giu");
  return content.split(re).map((part, i) =>
    i % 2 ? <mark key={i} className="hit-mark">{part}</mark> : <span key={i}>{part}</span>,
  );
}

/**
 * A worksheet passage is the sheet name, then one line per row with tabs between
 * cells. Empty cells are not indexed, so columns only line up when every row has
 * the same number of cells; otherwise the rows are shown as text.
 */
function sheetRows(content: string): string[][] | null {
  const rows = content.split("\n").slice(1).map(line => line.split("\t"));
  return rows.length > 1 && rows[0].length > 1 && rows.every(row => row.length === rows[0].length) ? rows : null;
}

interface Props {
  hit: SearchHit | undefined;
  query: string;
  onOpen: (hit: SearchHit) => void;
}

export function PreviewPane({ hit, query, onOpen }: Props) {
  const loaded = usePreview(hit, query);
  const [revealError, setRevealError] = useState<string | null>(null);
  useEffect(() => setRevealError(null), [hit]);

  if (!hit) return <aside className="preview is-empty"><p>Select a result to preview it</p></aside>;
  const data = loaded?.data;
  const kind = fileKind(hit.file_type);
  const rows = data && /^(xlsx|xls|ods)$/i.test(hit.file_type) ? sheetRows(data.content) : null;
  // Tables, code and text read from pictures keep their columns.
  const mono = kind === "code" || kind === "sheet" || kind === "image" || (kind === "text" && !/^(md|markdown)$/i.test(hit.file_type));

  return (
    <aside className="preview" aria-label={`Preview of ${hit.name}`}>
      <header className="preview-head">
        <FileIcon type={hit.file_type} />
        <div>
          <h3 title={hit.name}>{hit.name}</h3>
          <p title={hit.path}>{folderTrail(hit.path)}</p>
        </div>
      </header>
      <div className="preview-body">
        {data?.image ? <img className="preview-image" src={data.image} alt={hit.name} /> : null}
        {data && (kind === "audio" || kind === "video") ? (
          <div className="preview-media"><FileIcon type={hit.file_type} size="lg" /><p>{data.content}</p></div>
        ) : rows && data ? (
          <table className="sheet">
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>{row.map((cell, j) => <td key={j}>{highlightPreview(cell, data.query || query)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        ) : data ? (
          <pre className={mono ? "preview-text is-mono" : "preview-text"}>
            {highlightPreview(data.content, data.query || query)}
          </pre>
        ) : loaded?.error ? (
          <p className="preview-note">{loaded.error}</p>
        ) : (
          <div className="skeleton-row" aria-label="Loading preview"><span /><span /><span /></div>
        )}
      </div>
      <footer className="preview-foot">
        <span className="preview-facts">
          {[data?.location ?? hit.location, hit.file_type.toUpperCase(), data && data.size > 0 ? formatBytes(data.size) : ""].filter(Boolean).join(" · ")}
        </span>
        {revealError ? <span className="preview-error" role="alert">{revealError}</span> : null}
        <button type="button" className="btn-ghost" onClick={() => {
          revealItemInDir(hit.path).catch(() => setRevealError("The file was moved or deleted."));
        }}>Show in folder</button>
        <button type="button" className="btn-primary" onClick={() => onOpen(hit)}>
          {hit.page_number ? `Open page ${hit.page_number}` : "Open"}<Icon name="open" />
        </button>
      </footer>
    </aside>
  );
}

/** One search result, used by both result lists. */
export function ResultRow({ hit, active, onSelect, onOpen, onHover }: {
  hit: SearchHit;
  active: boolean;
  onSelect: () => void;
  onOpen?: () => void;
  onHover?: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={active ? "hit is-active" : "hit"}
        aria-current={active || undefined}
        onMouseMove={onHover}
        onClick={onSelect}
        onDoubleClick={onOpen}
      >
        <FileIcon type={hit.file_type} />
        <span className="hit-main">
          <span className="hit-top">
            <strong title={hit.name}>{hit.name}</strong>
            <span className="hit-where">{hit.location}</span>
          </span>
          <span className="hit-snippet">{highlightSnippet(hit.snippet)}</span>
          <span className="hit-path" title={hit.path}>{folderTrail(hit.path)}</span>
        </span>
      </button>
    </li>
  );
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} className="skeleton-row" aria-hidden><span /><span /><span /></li>
  ));
}
