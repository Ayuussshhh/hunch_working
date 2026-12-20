import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import "./App.css";

import { useFileSearch, type SearchHit } from "./useFileSearch";
import { Icon } from "./icons";
import { ResultRow } from "./Preview";
import { useSemanticStatus } from "./useSemanticStatus";

/** The search bar: only an input until there is something to show, then a short list under it. */
export default function SpotlightWindow() {
  const [query, setQuery] = useState("");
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

  useEffect(() => {
    document.documentElement.classList.add("spotlight-root");
    document.body.classList.add("spotlight-root");
    window.setTimeout(() => inputRef.current?.focus(), 40);

    const unlisten = listen("spotlight-shown", () => {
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
        void (event.ctrlKey ? revealHit(hits[active]) : openHit(hits[active]));
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [hits, active, stale]);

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
          placeholder="Search your files"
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
                onHover={() => setActive(index)} onSelect={() => void openHit(hit)} />
            ))}
          </ul>
          <footer className="spotlight-foot">
            {openError
              ? <span className="preview-error" role="alert">{openError}</span>
              : <span>Enter to open{semantic.state === "ready" ? "" : " (keyword search only for now)"}</span>}
            <span>Ctrl+Enter to show in folder</span>
          </footer>
        </>
      ) : searched && !searching ? (
        <p className="spotlight-note">{error || "No files match. Try describing it another way."}</p>
      ) : null}
    </div>
  );
}
