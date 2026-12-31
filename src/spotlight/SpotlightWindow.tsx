import { useEffect, useRef, useState } from "react";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { useSemanticStatus } from "../ai/useSemanticStatus";
import * as api from "../api/commands";
import { onEvent } from "../api/events";
import type { SearchHit, SpotlightMode } from "../api/types";
import { Icon } from "../components/Icon";
import { fileKind } from "../lib/fileKind";
import { ResultRow } from "../search/ResultRow";
import { useFileSearch } from "../search/useFileSearch";
import "../styles/app.css";

/** A result pastes as its passage's text, unless it is a whole file: a filename
 * match, or a picture, recording or video, whose "passage" is only its name. */
function pastesAsText(hit: SearchHit) {
  const kind = fileKind(hit.file_type);
  return hit.chunk_id != null && kind !== "image" && kind !== "audio" && kind !== "video";
}

/** Whether two results are the same passage of the same file. */
function samePassage(a: SearchHit, b: SearchHit) {
  return a.path === b.path && a.chunk_id === b.chunk_id;
}

/** The search bar: only an input until there is something to show, then a short list under it. */
export default function SpotlightWindow() {
  const [query, setQuery] = useState("");
  /** The app Spotlight opened over, which paste mode pastes into; null over Hunch. */
  const [target, setTarget] = useState<string | null>(null);
  /** "paste" when opened with the paste shortcut: Enter pastes instead of opening. */
  const [mode, setMode] = useState<SpotlightMode>("search");
  /** Results picked with Tab, kept across searches, to paste together. */
  const [picked, setPicked] = useState<SearchHit[]>([]);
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
      await api.hideSpotlight();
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
      await api.openPath(hit.path, hit.page_number);
      await hide();
    } catch (error) {
      console.error(error);
      setOpenError(`Could not open ${hit.name}. It may have been moved or deleted.`);
    }
  }

  async function paste(hits: SearchHit[], kind: "text" | "file") {
    setOpenError(null);
    try {
      await api.pasteHits(hits, kind);
      setPicked([]);
    } catch (error) {
      console.error(error);
      setOpenError(String(error));
    }
  }

  async function copyFiles(hits: SearchHit[]) {
    setOpenError(null);
    try {
      await api.copyFiles(hits.map(hit => hit.path));
      await hide();
    } catch (error) {
      setOpenError(String(error));
    }
  }

  function togglePick(hit: SearchHit) {
    setPicked(now => (now.some(p => samePassage(p, hit)) ? now.filter(p => !samePassage(p, hit)) : [...now, hit]));
  }

  useEffect(() => {
    document.documentElement.classList.add("spotlight-root");
    document.body.classList.add("spotlight-root");
    window.setTimeout(() => inputRef.current?.focus(), 40);

    const unlisten = onEvent("spotlight-shown", (shown) => {
      setTarget(shown?.target ?? null);
      setMode(shown?.mode ?? "search");
      setActive(0);
      setPicked([]);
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
      void api.resizeSpotlight(Math.ceil(element.getBoundingClientRect().height));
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
      const hit = stale ? undefined : hits[active];
      if (event.key === "Tab" && mode === "paste") {
        event.preventDefault();
        if (hit) togglePick(hit);
        return;
      }
      const chosen = picked.length > 0 ? picked : hit ? [hit] : [];
      const input = inputRef.current;
      if (event.ctrlKey && event.key.toLowerCase() === "c" && chosen.length > 0 && input?.selectionStart === input?.selectionEnd) {
        event.preventDefault();
        void copyFiles(chosen);
        return;
      }
      if (event.key === "Enter" && !event.isComposing && chosen.length > 0) {
        event.preventDefault();
        if (event.ctrlKey) { if (hit) void revealHit(hit); }
        else if (event.altKey || mode === "search") { if (hit) void openHit(hit); }
        // Shift+Enter: the whole file, attached where the app takes files.
        else void paste(chosen, event.shiftKey || !chosen.every(pastesAsText) ? "file" : "text");
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [hits, active, stale, mode, picked]);

  const chosen = picked.length > 0 ? picked : hits[active] ? [hits[active]] : [];
  const asText = chosen.every(pastesAsText);
  const what = chosen.length > 1
    ? `${chosen.length} ${asText ? "passages" : "files"}`
    : asText ? "this passage" : "the file";

  const searched = query.trim() !== "";
  const footer = (
    <footer className="spotlight-foot">
      {openError
        ? <span className="preview-error" role="alert">{openError}</span>
        : mode === "paste"
          ? <span title={`Alt+Enter opens the file. Ctrl+Enter shows it in its folder.${semantic.state === "ready" ? "" : " Keyword search only for now."}`}>
              Enter to {target ? "paste" : "copy"} {what}{target ? ` into ${target}` : ""}
            </span>
          : <span>Enter to open{semantic.state === "ready" ? "" : " (keyword search only for now)"}</span>}
      <span>{mode === "search" ? "Ctrl+Enter to show in folder" : `Tab to pick ${picked.length > 0 ? "more" : "several"}, Shift+Enter for ${chosen.length > 1 ? "whole files" : "the whole file"}`}</span>
    </footer>
  );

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
        {picked.length > 0 ? <span className="spotlight-count">{picked.length} picked</span> : null}
        {searching ? <span className="spinner" role="status" aria-label="Searching" /> : null}
      </div>

      {searched && hits.length > 0 ? (
        <>
          <ul ref={resultList} className={stale ? "hit-list is-stale" : "hit-list"} aria-busy={searching}
            onMouseDown={event => event.preventDefault() /* keep the keyboard in the search box */}>
            {hits.map((hit, index) => (
              <ResultRow key={`${hit.path}-${hit.chunk_id}-${index}`} hit={hit} active={index === active}
                picked={picked.some(p => samePassage(p, hit))}
                onHover={() => setActive(index)}
                onSelect={event => {
                  if (mode === "search") void openHit(hit);
                  else if (event.ctrlKey || picked.length > 0) togglePick(hit);
                  else void paste([hit], pastesAsText(hit) ? "text" : "file");
                }} />
            ))}
          </ul>
          {footer}
        </>
      ) : (
        <>
          {searched && !searching ? <p className="spotlight-note">{error || "No files match. Try describing it another way."}</p> : null}
          {picked.length > 0 ? footer : null}
        </>
      )}
    </div>
  );
}
