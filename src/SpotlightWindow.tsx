import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import "./App.css";

import { useFileSearch, type SearchHit } from "./useFileSearch";
import { Icon } from "./icons";
import { ResultRow } from "./Preview";
import { fileKind } from "./fileKind";
import { useSemanticStatus } from "./useSemanticStatus";

/** The search bar: only an input until there is something to show, then a short list under it. */
/** A result pastes as its passage's text, unless it is a whole file: a filename
 * match, or a picture, recording or video, whose "passage" is only its name. */
function pastesAsText(hit: SearchHit) {
  const kind = fileKind(hit.file_type);
  return hit.chunk_id != null && kind !== "image" && kind !== "audio" && kind !== "video";
}

export default function SpotlightWindow() {
  const [query, setQuery] = useState("");
  /** The app Spotlight opened over, which paste mode pastes into; null over Hunch. */
  const [target, setTarget] = useState<string | null>(null);
  /** "paste" when opened with the paste shortcut: Enter pastes instead of opening. */
  const [mode, setMode] = useState<"search" | "paste">("search");
  const [revision, setRevision] = useState(0);
  const { hits, searching, stale, error } = useFileSearch(query, revision);
  const [active, setActive] = useState(0);
  const semantic = useSemanticStatus();
  const [openError, setOpenError] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultList = useRef<HTMLUListElement>(null);
  async function hide() {
    try {
      await invoke("hide_spotlight");
    } catch (error) {
      console.error(error);
    }
  }

  async function revealHit(hit: SearchHit) {
    try {
      await revealItemInDir(hit.path);
      await hide();
    } catch {
      setOpenError(`Could not find ${hit.name}. It may have been moved or deleted.`);
    }
  }

  async function openHit(hit: SearchHit) {
    setOpenError(null);
    try {
      await invoke("open_path", {
        path: hit.path,
        pageNumber: hit.page_number,
      });
      await hide();
    } catch (error) {
      console.error(error);
      setOpenError(`Could not open ${hit.name}. It may have been moved or deleted.`);
    }
  }

  async function pasteHit(hit: SearchHit, kind: "text" | "file") {
    setOpenError(null);
    try {
      await invoke("paste_hit", { kind, chunkId: hit.chunk_id, path: hit.path });
    } catch (error) {
      console.error(error);
      setOpenError(String(error));
    }
  }

  useEffect(() => {
    document.documentElement.classList.add("spotlight-root");
    document.body.classList.add("spotlight-root");
    window.setTimeout(() => inputRef.current?.focus(), 40);

    const unlisten = listen<{ target: string | null; mode: "search" | "paste" }>("spotlight-shown", (event) => {
      setTarget(event.payload?.target ?? null);
      setMode(event.payload?.mode ?? "search");
      setActive(0);
      setRevision(r => r + 1);
      setOpenError(null);
      // Keep the last search, selected, so typing starts a new one.
      window.setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 40);
    });

    return () => {
      document.documentElement.classList.remove("spotlight-root");
      document.body.classList.remove("spotlight-root");
      unlisten.then((fn) => fn());
    };
  }, []);

  // The window is always exactly as tall as what it shows.
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      void invoke("resize_spotlight", { height: Math.ceil(element.getBoundingClientRect().height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    resultList.current?.querySelector(".hit.is-active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        void hide();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((i) => (hits.length ? Math.min(i + 1, hits.length - 1) : 0));
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        return;
      }
      if (event.key === "Enter" && !event.isComposing && hits[active] && !stale) {
        event.preventDefault();
        const hit = hits[active];
        if (event.ctrlKey) void revealHit(hit);
        else if (event.altKey || mode === "search") void openHit(hit);
        // Shift+Enter: the whole file, attached where the app takes files.
        else if (event.shiftKey) void pasteHit(hit, "file");
        else void pasteHit(hit, pastesAsText(hit) ? "text" : "file");
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [hits, active, stale, mode]);

  const selected = hits[active];

  const searched = query.trim() !== "";
  return (
    <div ref={panel} className="spotlight" role="dialog" aria-modal="true" aria-label="Search your files">
      <div className="spotlight-input-wrap">
        <Icon name="search" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={e => { setActive(0); setOpenError(null); setQuery(e.target.value); }}
          placeholder={mode === "paste" ? "Find something to paste" : "Search your files"}
          aria-label="Search your files"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
        {searching ? <span className="spinner" role="status" aria-label="Searching" /> : null}
      </div>

      {searched && hits.length > 0 ? (
        <>
          <ul ref={resultList} className={stale ? "hit-list is-stale" : "hit-list"} aria-busy={searching}>
            {hits.map((hit, index) => (
              <ResultRow key={`${hit.path}-${hit.chunk_id}-${index}`} hit={hit} active={index === active}
                onHover={() => setActive(index)}
                onSelect={() => void (mode === "paste" ? pasteHit(hit, pastesAsText(hit) ? "text" : "file") : openHit(hit))} />
            ))}
          </ul>
          <footer className="spotlight-foot">
            {openError
              ? <span className="preview-error" role="alert">{openError}</span>
              : mode === "paste"
                ? <span title={`Alt+Enter opens the file. Ctrl+Enter shows it in its folder.${semantic.state === "ready" ? "" : " Keyword search only for now."}`}>
                    Enter to {target ? "paste" : "copy"} {selected && !pastesAsText(selected) ? "the file" : "this passage"}{target ? ` into ${target}` : ""}
                  </span>
                : <span>Enter to open{semantic.state === "ready" ? "" : " (keyword search only for now)"}</span>}
            <span>{mode === "paste" ? "Shift+Enter for the whole file" : "Ctrl+Enter to show in folder"}</span>
          </footer>
        </>
      ) : searched && !searching ? (
        <p className="spotlight-note">{error || "No files match. Try describing it another way."}</p>
      ) : null}
    </div>
  );
}
