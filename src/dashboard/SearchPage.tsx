import { useEffect, useRef, type KeyboardEvent } from "react";
import AiSearchCard from "../ai/AiSearchCard";
import type { AiSetup } from "../ai/useAiSetup";
import type { SemanticStatus } from "../api/types";
import { Icon } from "../components/Icon";
import { Keys } from "../components/Keys";
import { copyFilesWithNotice, showInFolder, type Notify } from "../files/FileActions";
import { SelectionBar } from "../files/SelectionBar";
import { useSelection } from "../files/useSelection";
import { GROUPS, inGroup } from "../lib/fileKind";
import { PreviewPane } from "../search/PreviewPane";
import { ResultRow, SkeletonRows } from "../search/ResultRow";
import { FileTable } from "./FileTable";
import type { DashboardSearch } from "./useDashboardSearch";
import type { IndexApi } from "./useIndex";

interface Props {
  search: DashboardSearch;
  index: IndexApi;
  /** The folders Hunch reads. */
  roots: string[];
  semantic: SemanticStatus & { refresh: () => void };
  setup: AiSetup;
  /** Keys of the global search shortcut, shown in the empty search box. */
  shortcut: string[] | null;
  onOpen: (path: string, pageNumber?: number | null) => void;
  notify: Notify;
}

/** The search box with its results, or recent files before a search. */
export function SearchPage({ search, index, roots, semantic, setup, shortcut, onOpen, notify }: Props) {
  const { query, setQuery, group, setGroup, active, setActive, hits, shownHits, selected, searching, stale, error } = search;
  const picks = useSelection(shownHits.map(hit => hit.path));
  const several = picks.selected.length > 1;
  const searchInput = useRef<HTMLInputElement>(null);
  const resultList = useRef<HTMLUListElement>(null);

  useEffect(() => searchInput.current?.focus(), []);
  useEffect(() => {
    resultList.current?.querySelector(".hit.is-active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onSearchKey(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    const input = event.currentTarget as HTMLInputElement;
    if (event.ctrlKey && event.key.toLowerCase() === "c" && selected && input.selectionStart === input.selectionEnd) {
      event.preventDefault();
      void copyFilesWithNotice(several ? picks.selected : [selected.path], notify);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(i => Math.max(0, Math.min(shownHits.length - 1, i + step)));
      picks.clear();
    } else if (event.key === "Enter" && selected && !stale) {
      event.preventDefault();
      if (event.ctrlKey) void showInFolder([selected.path], notify);
      else onOpen(selected.path, selected.page_number);
    } else if (event.key === "Escape" && query) {
      event.preventDefault();
      if (several) picks.clear();
      else setQuery("");
    }
  }

  return (
    <section className="find" aria-label="Search">
      <div className="search-box">
        <Icon name="search" />
        <input ref={searchInput} type="search" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={onSearchKey}
          placeholder="Describe a file, or type words that are in it" aria-label="Search inside your files" autoComplete="off" spellCheck={false} autoFocus />
        {searching ? <span className="spinner" role="status" aria-label="Searching" /> : null}
        {query ? (
          <button type="button" className="icon-button" aria-label="Clear search" onClick={() => { setQuery(""); searchInput.current?.focus(); }}><Icon name="close" /></button>
        ) : shortcut ? <span className="search-shortcut" title="Opens search from any app"><Keys keys={shortcut} size="sm" /></span> : null}
      </div>

      {query.trim() ? (
        <>
          <div className="filters" role="group" aria-label="File type">
            {GROUPS.map(({ id, label }) => {
              const count = hits.filter(hit => inGroup(hit.file_type, id)).length;
              return id === "all" || count > 0 || group === id ? (
                <button key={id} type="button" aria-pressed={group === id} className={group === id ? "tab is-active" : "tab"} onClick={() => setGroup(id)}>
                  {label} <span>{count || null}</span>
                </button>
              ) : null;
            })}
          </div>
          {hits.length === 0 && searching ? (
            <ul className="hit-list"><SkeletonRows /></ul>
          ) : shownHits.length === 0 ? (
            <div className="empty">
              <h3>{error ? "Search is unavailable" : hits.length ? "None of this type" : "Nothing found"}</h3>
              <p>
                {error
                  || (hits.length
                    ? "Other kinds of file match. Choose All to see them."
                    : semantic.state === "ready"
                      ? "Try describing it another way, or check that its folder is indexed."
                      : "Only exact words are searched while AI search is off. Try another word from the file.")}
              </p>
            </div>
          ) : (
            <div className="results">
              <ul ref={resultList} className={stale ? "hit-list is-stale" : "hit-list"} aria-busy={searching}
                onMouseDown={event => event.preventDefault() /* keep the keyboard in the search box */}>
                {shownHits.map((hit, i) => (
                  <ResultRow key={`${hit.path}-${hit.chunk_id}-${i}`} hit={hit} active={hit === selected} picked={several && picks.selected.includes(hit.path)}
                    onSelect={event => { setActive(i); picks.click(hit.path, event, selected?.path); }} onOpen={() => onOpen(hit.path, hit.page_number)} />
                ))}
              </ul>
              <PreviewPane hit={selected} query={query} onOpen={hit => onOpen(hit.path, hit.page_number)} notify={notify} />
              {several ? <SelectionBar paths={picks.selected} onOpen={onOpen} onClear={picks.clear} notify={notify} /> : null}
            </div>
          )}
        </>
      ) : (
        <div className="home">
          {index.total === 0 && !index.indexing ? (
            <div className="home-cta">
              <div>
                <h3>Start with your own files</h3>
                <p>Hunch reads {roots.length > 0 ? `${roots.length} folders` : "your Documents, Desktop, Downloads and media folders"} to build a private index. Your files stay where they are.</p>
              </div>
              <button type="button" className="btn-primary btn-large" onClick={index.start}>Index this PC</button>
            </div>
          ) : null}
          {semantic.state !== "ready" ? <AiSearchCard status={semantic} setup={setup} /> : null}
          {index.documents.length > 0 ? (
            <>
              <h2 className="list-title">Recently indexed</h2>
              <FileTable rows={index.documents.slice(0, 20)} empty="" onOpen={onOpen} notify={notify} />
            </>
          ) : null}
        </div>
      )}
    </section>
  );
}
