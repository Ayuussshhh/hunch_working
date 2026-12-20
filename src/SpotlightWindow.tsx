import { useEffect, useRef, useState } from "react";
import SemanticChip from "./SemanticChip";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "./App.css";

import { useFileSearch, type SearchHit } from "./useFileSearch";
import { Icon } from "./icons";
import { PreviewPane, ResultRow, SkeletonRows } from "./Preview";

/** Standalone overlay window — does not raise the main Hunch window. */
export default function SpotlightWindow() {
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const { hits, searching, stale, error } = useFileSearch(query, revision);
  const [active, setActive] = useState(0);
  const activeHit = hits[active];
  const [openError, setOpenError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultList = useRef<HTMLUListElement>(null);
  async function hide() {
    try {
      await invoke("hide_spotlight");
    } catch (error) {
      console.error(error);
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

  useEffect(() => {
    document.documentElement.classList.add("spotlight-root");
    document.body.classList.add("spotlight-root");
    window.setTimeout(() => inputRef.current?.focus(), 40);

    const unlisten = listen("spotlight-shown", () => {
      setActive(0);
      setRevision(r => r + 1);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    });

    return () => {
      document.documentElement.classList.remove("spotlight-root");
      document.body.classList.remove("spotlight-root");
      unlisten.then((fn) => fn());
    };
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
      // Enter on a focused button (Show in folder, Open) presses that button.
      if (event.key === "Enter" && !event.isComposing && hits[active] && !stale && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        void openHit(hits[active]);
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [hits, active, stale]);

  return (
    <div className="spotlight" role="dialog" aria-modal="true" aria-label="Search your files">
      <div className="spotlight-input-wrap">
        <Icon name="search" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={e => { setActive(0); setOpenError(null); setQuery(e.target.value); }}
          placeholder="Search inside your files"
          aria-label="Search inside your files"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
        {searching ? <span className="spinner" role="status" aria-label="Searching" /> : null}
        <SemanticChip />
      </div>

      {query.trim() === "" ? (
        <div className="empty">
          <h3>What do you remember about it?</h3>
          <p>Describe it in your own words, or type an exact name, number or phrase.</p>
        </div>
      ) : hits.length === 0 && searching ? (
        <ul className="hit-list"><SkeletonRows /></ul>
      ) : hits.length === 0 ? (
        <div className="empty">
          <h3>{error ? "Search is unavailable" : "Nothing found"}</h3>
          <p>{error || "Try describing it another way, or open Hunch to check which folders it reads."}</p>
        </div>
      ) : (
        <div className="results">
          <ul ref={resultList} className={stale ? "hit-list is-stale" : "hit-list"} aria-busy={searching}>
            {hits.map((hit, index) => (
              <ResultRow key={`${hit.path}-${hit.chunk_id}-${index}`} hit={hit} active={index === active}
                onHover={() => setActive(index)} onSelect={() => void openHit(hit)} />
            ))}
          </ul>
          <PreviewPane hit={activeHit} query={query} onOpen={hit => void openHit(hit)} />
        </div>
      )}

      <footer className="spotlight-foot">
        {openError ? <span className="preview-error" role="alert">{openError}</span> : <span>Searches files on this PC only</span>}
        <span className="spotlight-hints">
          <span><kbd>↑</kbd><kbd>↓</kbd> Move</span>
          <span><kbd>Enter</kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
        </span>
      </footer>
    </div>
  );
}
