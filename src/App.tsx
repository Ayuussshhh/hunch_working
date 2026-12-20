import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { SemanticPill } from "./SemanticChip";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "./App.css";
import "./Onboarding.css";
import { useFileSearch, type SearchHit } from "./useFileSearch";
import { FileIcon, folderTrail, formatBytes, GROUPS, inGroup, type Group } from "./fileKind";
import { Icon, type IconName } from "./icons";
import { PreviewPane, ResultRow, SkeletonRows } from "./Preview";
import { useSemanticStatus } from "./useSemanticStatus";
import { onboarding, useAiSetup, useAppInfo } from "./useAppInfo";
import Onboarding, { Keys } from "./Onboarding";
import AiSearchCard from "./AiSearchCard";
import SettingsPanel from "./Settings";
import { useSettings } from "./useSettings";

const EXAMPLES = [
  { text: "meeting notes about the budget", type: "docx" },
  { text: "spreadsheet with unpaid invoices", type: "xlsx" },
  { text: "photo of a receipt", type: "jpg" },
  { text: "slides from the kickoff", type: "pptx" },
];

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

interface SystemInfo {
  cpu_percent: number;
  used_memory: number;
  total_memory: number;
  used_disk: number;
  total_disk: number;
}

interface ProcessInfo {
  process_name: string;
  cpu_usage: number;
  memory_used: number;
  process_id: number;
}

interface ActivityEvent {
  started_at: string;
  ended_at: string;
  application: string;
  window_title: string;
  path: string;
  event_type: string;
}

interface DocumentRow {
  path: string;
  name: string;
  file_type: string;
  size: number;
  modified_at: string;
  indexed_at: string;
  hash: string;
}

interface IndexDoneEvent {
  ok: boolean;
  indexed: number;
  skipped: number;
  scanned: number;
  roots: string[];
  error: string | null;
}

function progressMessage(p: IndexProgress) {
  if (p.phase === "scanning") return "Looking through your folders…";
  if (p.phase === "loading_model") return "Starting the AI model…";
  if (p.phase === "paused") return "Resume to keep reading your files.";
  if (p.phase === "cleaning") return "Forgetting files that were moved or deleted…";
  return p.total ? `${p.scanned.toLocaleString()} of ${p.total.toLocaleString()} checked` : `${p.scanned.toLocaleString()} checked`;
}

interface IndexProgress {
  phase: "scanning" | "loading_model" | "indexing" | "paused" | "cleaning";
  total: number;
  indexed: number;
  skipped: number;
  scanned: number;
  current_path: string;
}

type View = "search" | "library" | "activity" | "system";

const VIEWS: { id: View; label: string; icon: IconName }[] = [
  { id: "search", label: "Search", icon: "search" },
  { id: "library", label: "Library", icon: "library" },
  { id: "activity", label: "Activity", icon: "activity" },
  { id: "system", label: "System", icon: "system" },
];

function formatGiB(bytes: number): string {
  const gib = bytes / (1024 * 1024 * 1024);
  if (gib >= 10) return gib.toFixed(1) + " GB";
  return gib.toFixed(2) + " GB";
}

function formatTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Today: the time. Earlier: the date. */
function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return iso || "—";
  if (d.toDateString() === new Date().toDateString()) return formatTime(iso);
  return d.toLocaleDateString([], {
    day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

const APP_NAMES: Record<string, string> = {
  winword: "Word", powerpnt: "PowerPoint", msedge: "Edge", explorer: "File Explorer", code: "VS Code", acrord32: "Acrobat Reader",
};

/** "WINWORD.EXE" → "Word", "chrome.exe" → "Chrome" */
function appName(exe: string) {
  const name = exe.replace(/\.exe$/i, "");
  const known = APP_NAMES[name.toLowerCase()];
  if (known) return known;
  return name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name.charAt(0).toUpperCase() + name.slice(1);
}

function percent(used: number, total: number): number {
  if (!total) return 0;
  return Math.min(100, (used / total) * 100);
}

function loadTone(value: number): "ok" | "warn" | "crit" {
  if (value >= 85) return "crit";
  if (value >= 60) return "warn";
  return "ok";
}

function Meter({
  label,
  valueLabel,
  value,
}: {
  label: string;
  valueLabel: string;
  value: number;
}) {
  const clamped = Math.min(Math.max(value, 0), 100);
  return (
    <div className="meter">
      <div className="meter-top">
        <span className="meter-label">{label}</span>
        <span className={`meter-value tone-${loadTone(clamped)}`}>{valueLabel}</span>
      </div>
      <div className="meter-track" aria-hidden>
        <div
          className={`meter-fill tone-${loadTone(clamped)}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

function App() {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [processInfo, setProcessInfo] = useState<ProcessInfo[]>([]);
  const [activity, setActivity] = useState<ActivityEvent | null>(null);
  const [history, setHistory] = useState<ActivityEvent[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState("");
  const { hits, searching, stale, error: searchError } = useFileSearch(query, revision);
  const [progress, setProgress] = useState<IndexProgress | null>(null);
  const [view, setView] = useState<View>("search");
  const [group, setGroup] = useState<Group>("all");
  const [active, setActive] = useState(0);
  const [openError, setOpenError] = useState<string | null>(null);
  const [libraryFilter, setLibraryFilter] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const resultList = useRef<HTMLUListElement>(null);
  const shownHits = hits.filter(hit => inGroup(hit.file_type, group));
  const selected: SearchHit | undefined = shownHits[Math.min(active, shownHits.length - 1)];
  const [indexing, setIndexing] = useState(false);
  const [indexMessage, setIndexMessage] = useState<string | null>(null);
  const [documentTotal, setDocumentTotal] = useState(0);
  const semantic = useSemanticStatus();
  const setup = useAiSetup(semantic.refresh);
  const { info, setAutostart } = useAppInfo();
  const settingsApi = useSettings();
  const indexRoots = settingsApi.settings?.roots ?? [];
  const [showSettings, setShowSettings] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<number | null>(() => (onboarding.done() ? null : 0));
  const shortcut = info?.shortcut ?? null;
  const indexFraction =
    progress && progress.phase === "indexing" && progress.total ? progress.scanned / progress.total : null;

  function closeOnboarding() {
    onboarding.finish();
    setOnboardingStep(null);
  }

  const documentRequest = useRef(0);
  const documentLimit = useRef(400);
  const [hasMore, setHasMore] = useState(false);
  async function loadDocuments() {
    const request = ++documentRequest.current;
    try {
      const limit = documentLimit.current;
      const rows = await invoke<DocumentRow[]>("list_documents", { limit: limit + 1 });
      if (request === documentRequest.current) {
        setHasMore(rows.length > limit);
        setDocuments(rows.slice(0, limit));
      }
      setDocumentTotal(await invoke<number>("document_count"));
    } catch (error) {
      if (request === documentRequest.current) setIndexMessage(String(error));
    }
  }

  async function handleIndex() {
    setIndexing(true);
    setIndexMessage(
      documents.length > 0
        ? "Checking for new or changed files…"
        : "You can keep using Hunch while it reads.",
    );
    try {
      await invoke("index_files");
    } catch (error) {
      console.error("Index failed", error);
      setIndexing(false);
      setIndexMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleOpen(path: string, pageNumber?: number | null) {
    setOpenError(null);
    try {
      await invoke("open_path", {
        path,
        pageNumber: pageNumber ?? null,
      });
    } catch (error) {
      console.error("Open failed", error);
      setOpenError(`Could not open ${path.split(/[\\/]/).pop()}. It may have been moved or deleted.`);
    }
  }

  function openSpotlightOverlay() {
    void invoke("open_spotlight_window");
  }

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      try {
        const rows = await invoke<ActivityEvent[]>("get_recent_activity");
        if (!cancelled) {
          setHistory(prev => {
            const known = new Set(prev.map(item => item.started_at));
            return [...prev, ...rows.filter(item => !known.has(item.started_at))].slice(0, 20);
          });
          setActivity((prev) => prev ?? rows[0] ?? null);
        }
      } catch (error) {
        console.error("Failed to load activity", error);
      }
    }

    const unlistenPromise = listen<ActivityEvent>("activity-changed", (event) => {
      if (cancelled) return;
      setActivity(event.payload);
      setHistory((prev) => [event.payload, ...prev].slice(0, 20));
    });

    let lastLibraryRead = 0;
    const unlistenProgress = listen<IndexProgress>("index-progress", (event) => {
      if (cancelled) return;
      if (Date.now() - lastLibraryRead > 3000) {
        lastLibraryRead = Date.now();
        void loadDocuments();
      }
      setIndexing(true);
      setProgress(event.payload);
      setIndexMessage(progressMessage(event.payload));
    });

    const unlistenDone = listen<IndexDoneEvent>("index-done", async (event) => {
      if (cancelled) return;
      setIndexing(false);
      setProgress(null);
      if (event.payload.ok) {
        const { indexed, skipped, scanned } = event.payload;
        if (event.payload.error) {
          setIndexMessage(`${indexed} indexed. ${event.payload.error}`);
        } else if (indexed === 0 && skipped > 0) {
          setIndexMessage(
            `Nothing new in ${scanned.toLocaleString()} files.`,
          );
        } else {
          setIndexMessage(
            `${indexed.toLocaleString()} new or changed, ${skipped.toLocaleString()} unchanged.`,
          );
        }
      } else {
        setIndexMessage(event.payload.error ?? "Index failed");
      }
      setRevision(r => r + 1);
      await loadDocuments();
    });

    // The folder watcher indexed or removed files: show them.
    const unlistenUpdated = listen("index-updated", () => {
      if (!cancelled) void loadDocuments();
    });
    // The tray menu's Settings item.
    const unlistenSettings = listen("open-settings", () => {
      if (!cancelled) setShowSettings(true);
    });

    // Subscribe first so completion between mount and the initial read cannot be missed.
    void unlistenDone.then(() => { if (!cancelled) void loadDocuments(); });
    void unlistenPromise.then(() => { if (!cancelled) void loadHistory(); });
    return () => {
      ++documentRequest.current;
      cancelled = true;
      unlistenPromise.then((unlisten) => unlisten());
      unlistenProgress.then((unlisten) => unlisten());
      unlistenDone.then((unlisten) => unlisten());
      unlistenUpdated.then((unlisten) => unlisten());
      unlistenSettings.then((unlisten) => unlisten());
    };
  }, []);

  // Sample the machine only while someone is looking at it.
  useEffect(() => {
    if (view !== "system") return;
    let cancelled = false;
    let sampling = false;
    async function refreshMetrics() {
      if (sampling || document.hidden) return;
      sampling = true;
      try {
        const [sys, procs] = await Promise.all([
          invoke<SystemInfo>("get_system_info"),
          invoke<ProcessInfo[]>("get_processes_info"),
        ]);
        if (!cancelled) {
          setSystemInfo(sys);
          setProcessInfo(procs);
        }
      } catch (error) {
        console.error("Failed to refresh metrics", error);
      } finally {
        sampling = false;
      }
    }

    void refreshMetrics();
    const timer = window.setInterval(refreshMetrics, 2000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [view]);

  useEffect(() => setActive(0), [query, group]);
  // A filter chosen for one search should not hide the results of the next.
  useEffect(() => { if (!query.trim()) setGroup("all"); }, [query]);
  useEffect(() => { if (view === "search") searchInput.current?.focus(); }, [view]);
  useEffect(() => {
    resultList.current?.querySelector(".hit.is-active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onSearchKey(event: ReactKeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(i => Math.max(0, Math.min(shownHits.length - 1, i + step)));
    } else if (event.key === "Enter" && selected && !stale) {
      event.preventDefault();
      void handleOpen(selected.path, selected.page_number);
    } else if (event.key === "Escape" && query) {
      event.preventDefault();
      setQuery("");
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isMod = event.ctrlKey || event.metaKey;
      const kCombo = isMod && event.key.toLowerCase() === "k";
      const shiftSpace =
        isMod && event.shiftKey && event.code === "Space";
      if (kCombo || shiftSpace) {
        event.preventDefault();
        openSpotlightOverlay();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const cpu = systemInfo?.cpu_percent ?? 0;
  const ramPct = systemInfo
    ? percent(systemInfo.used_memory, systemInfo.total_memory)
    : 0;
  const diskPct = systemInfo
    ? percent(systemInfo.used_disk, systemInfo.total_disk)
    : 0;

  const paused = settingsApi.state.paused;
  const indexStatus = paused
    ? "Paused"
    : indexing
      ? indexFraction != null ? `Reading files · ${Math.round(indexFraction * 100)}%` : "Reading files…"
      : settingsApi.state.watching ? "Up to date" : "Ready";
  const libraryRows = documents.filter(doc =>
    doc.path.toLowerCase().includes(libraryFilter.trim().toLowerCase()));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <img src="/hunch.svg" alt="" width={30} height={30} />
          <h1>Hunch</h1>
        </div>
        <nav className="nav" aria-label="Main">
          {VIEWS.map(({ id, label, icon }) => (
            <button key={id} type="button" aria-current={view === id ? "page" : undefined}
              className={view === id ? "nav-item is-active" : "nav-item"} onClick={() => setView(id)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </nav>

        <section className="index-card" aria-label="Index">
          <div className="index-card-top">
            <span className={paused ? "status-dot is-paused" : indexing ? "status-dot is-busy" : "status-dot"} aria-hidden />
            <strong>{indexStatus}</strong>
            <button type="button" className="icon-button"
              title={paused ? "Resume indexing" : indexing ? "Pause indexing" : "Check for new and changed files"}
              aria-label={paused ? "Resume indexing" : indexing ? "Pause indexing" : "Update index"}
              onClick={() => { if (paused || indexing) void settingsApi.setPaused(!paused); else void handleIndex(); }}>
              <Icon name={paused ? "play" : indexing ? "pause" : "refresh"} />
            </button>
          </div>
          {indexing ? (
            <div className={indexFraction != null ? "progress" : "progress is-indeterminate"} role="progressbar"
              aria-label="Indexing" aria-valuemin={0} aria-valuemax={100}
              aria-valuenow={indexFraction != null ? Math.round(indexFraction * 100) : undefined}>
              <span style={indexFraction != null ? { width: `${indexFraction * 100}%` } : undefined} />
            </div>
          ) : null}
          <p>{documentTotal.toLocaleString()} {documentTotal === 1 ? "file" : "files"} in {indexRoots.length} {indexRoots.length === 1 ? "folder" : "folders"}</p>
          {indexMessage ? <p className="index-message" title={progress?.current_path || indexMessage}>{indexMessage}</p> : null}
          <button type="button" className="link-button" onClick={() => setShowSettings(true)}>Choose folders</button>
        </section>

        <div className="sidebar-foot">
          <SemanticPill status={semantic} onClick={() => setShowSettings(true)} />
          <button type="button" className="nav-item" onClick={() => setOnboardingStep(0)}><Icon name="help" />Getting started</button>
          <button type="button" className="nav-item" onClick={() => setShowSettings(true)}><Icon name="settings" />Settings</button>
        </div>
      </aside>

      <main className="main">
        {openError ? (
          <div className="toast" role="alert">
            {openError}
            <button type="button" className="icon-button" aria-label="Dismiss" onClick={() => setOpenError(null)}><Icon name="close" /></button>
          </div>
        ) : null}

        {view === "search" ? (
          <section className={query.trim() ? "find has-query" : "find"} aria-label="Search">
            {query.trim() ? null : (
              <header className="hero">
                <h2>{greeting(new Date())}. What are you looking for?</h2>
                <p>
                  {documentTotal > 0
                    ? "Describe it in your own words, or type an exact name or number."
                    : "Index your files once, then describe what you are looking for."}
                </p>
              </header>
            )}
            <div className="search-box" key="search-box">
              <Icon name="search" />
              <input ref={searchInput} type="search" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={onSearchKey}
                placeholder="Search inside your files" aria-label="Search inside your files" autoComplete="off" spellCheck={false} autoFocus />
              {searching ? <span className="spinner" role="status" aria-label="Searching" /> : null}
              {query ? (
                <button type="button" className="icon-button" aria-label="Clear search" onClick={() => { setQuery(""); searchInput.current?.focus(); }}><Icon name="close" /></button>
              ) : shortcut ? <span title="Search from any app"><Keys keys={shortcut} /></span> : null}
            </div>

            {query.trim() ? (
              <>
                <div className="filters" role="group" aria-label="File type">
                  {GROUPS.map(({ id, label }) => {
                    const count = hits.filter(hit => inGroup(hit.file_type, id)).length;
                    return id === "all" || count > 0 || group === id ? (
                      <button key={id} type="button" aria-pressed={group === id} className={group === id ? "chip is-active" : "chip"} onClick={() => setGroup(id)}>
                        {label} <span>{count}</span>
                      </button>
                    ) : null;
                  })}
                </div>
                {hits.length === 0 && searching ? (
                  <ul className="hit-list"><SkeletonRows /></ul>
                ) : shownHits.length === 0 ? (
                  <div className="empty">
                    <h3>{searchError ? "Search is unavailable" : hits.length ? "None of this type" : "Nothing found"}</h3>
                    <p>
                      {searchError
                        || (hits.length
                          ? "Other kinds of file match. Choose All to see them."
                          : semantic.state === "ready"
                            ? "Try describing it another way, or check that its folder is indexed."
                            : "Only exact words are searched while AI search is off. Try another word from the file.")}
                    </p>
                  </div>
                ) : (
                  <div className="results">
                    <ul ref={resultList} className={stale ? "hit-list is-stale" : "hit-list"} aria-busy={searching}>
                      {shownHits.map((hit, index) => (
                        <ResultRow key={`${hit.path}-${hit.chunk_id}-${index}`} hit={hit} active={hit === selected}
                          onSelect={() => setActive(index)} onOpen={() => void handleOpen(hit.path, hit.page_number)} />
                      ))}
                    </ul>
                    <PreviewPane hit={selected} query={query} onOpen={hit => void handleOpen(hit.path, hit.page_number)} />
                  </div>
                )}
              </>
            ) : (
              <div className="home">
                {documentTotal === 0 && !indexing ? (
                  <div className="home-cta">
                    <div>
                      <h3>Start with your own files</h3>
                      <p>Hunch reads {indexRoots.length > 0 ? `${indexRoots.length} folders` : "your Documents, Desktop, Downloads and media folders"} to build a private index. Your files stay where they are.</p>
                    </div>
                    <button type="button" className="btn-primary btn-large" onClick={handleIndex}>Index this PC</button>
                  </div>
                ) : null}
                {semantic.state !== "ready" ? <AiSearchCard status={semantic} setup={setup} /> : null}
                {documentTotal > 0 ? (
                  <div className="examples">
                    {EXAMPLES.map(({ text, type }) => (
                      <button key={text} type="button" onClick={() => { setQuery(text); searchInput.current?.focus(); }}>
                        <FileIcon type={type} size="sm" />{text}
                      </button>
                    ))}
                  </div>
                ) : null}
                {documents.length > 0 ? (
                  <div className="recent">
                    <div className="recent-head">
                      <h3>Recently indexed</h3>
                      <button type="button" className="link-button" onClick={() => setView("library")}>See all</button>
                    </div>
                    <ul>
                      {documents.slice(0, 5).map(doc => (
                        <li key={doc.path}>
                          <button type="button" onClick={() => void handleOpen(doc.path)}>
                            <FileIcon type={doc.file_type} size="sm" />
                            <strong>{doc.name}</strong>
                            <span title={doc.path}>{folderTrail(doc.path)}</span>
                            <time>{formatWhen(doc.indexed_at)}</time>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="private-note"><Icon name="shield" />Everything stays on this PC.</p>
              </div>
            )}
          </section>
        ) : view === "library" ? (
          <section className="page">
            <header className="page-head">
              <div><h2>Library</h2><p>{documentTotal.toLocaleString()} files Hunch can search. Click one to open it.</p></div>
              <input type="text" className="field" value={libraryFilter} onChange={e => setLibraryFilter(e.target.value)} placeholder="Filter this list by name or folder" aria-label="Filter the library" />
            </header>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th className="col-folder">Folder</th><th className="col-size">Size</th><th className="col-date">Indexed</th></tr></thead>
                <tbody>
                  {libraryRows.length === 0 ? (
                    <tr><td colSpan={4} className="table-empty">{documents.length ? "No file in this list matches." : "Nothing here yet. Update the index to fill the library."}</td></tr>
                  ) : libraryRows.map(doc => (
                    <tr key={doc.path} className="is-clickable" onClick={() => void handleOpen(doc.path)}>
                      <td><button type="button" className="cell-file" title={doc.path}><FileIcon type={doc.file_type} size="sm" /><span>{doc.name}</span></button></td>
                      <td className="col-folder" title={doc.path}>{folderTrail(doc.path)}</td>
                      <td className="col-size">{formatBytes(doc.size)}</td>
                      <td className="col-date">{formatWhen(doc.indexed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {hasMore ? (
                <button type="button" className="btn-ghost show-more" onClick={() => {
                  documentLimit.current += 400;
                  void loadDocuments();
                }}>Show more files</button>
              ) : null}
            </div>
          </section>
        ) : view === "activity" ? (
          <section className="page">
            <header className="page-head"><div><h2>Activity</h2><p>The apps and windows you used recently. Kept on this PC only.</p></div></header>
            <div className="page-scroll">
              <ol className="timeline">
                {history.length === 0 ? <li className="timeline-empty">Switch to another app and it shows up here.</li> : history.map((item, index) => {
                  const current = index === 0 && activity?.started_at === item.started_at;
                  return (
                    <li key={`${item.started_at}-${index}`} className={current ? "is-current" : undefined}>
                      <time dateTime={item.started_at} title={new Date(item.started_at).toLocaleString()}>{formatWhen(item.started_at)}</time>
                      <span className="app-badge" aria-hidden>{appName(item.application).charAt(0)}</span>
                      <div>
                        <strong title={item.path || item.application}>{appName(item.application)}{current ? <em>Now</em> : null}</strong>
                        <span title={item.window_title}>{item.window_title || "Untitled window"}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        ) : (
          <section className="page">
            <header className="page-head"><div><h2>System</h2><p>How busy this PC is, updated every two seconds.</p></div></header>
            <div className="meters">
              <Meter label="CPU" valueLabel={systemInfo ? `${cpu.toFixed(0)}%` : "—"} value={cpu} />
              <Meter label="Memory" valueLabel={systemInfo ? `${formatGiB(systemInfo.used_memory)} of ${formatGiB(systemInfo.total_memory)}` : "—"} value={ramPct} />
              <Meter label="Disk C:" valueLabel={systemInfo ? `${formatGiB(systemInfo.used_disk)} of ${formatGiB(systemInfo.total_disk)}` : "—"} value={diskPct} />
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Process</th><th className="col-num">PID</th><th className="col-num">Memory</th><th className="col-num">CPU</th><th className="col-bar" aria-label="CPU share" /></tr></thead>
                <tbody>
                  {processInfo.length === 0 ? <tr><td colSpan={5} className="table-empty">Collecting samples…</td></tr> : processInfo.map(item => {
                    const share = Math.min(item.cpu_usage, 100);
                    return (
                      <tr key={item.process_id}>
                        <td className="cell-name" title={item.process_name}>{item.process_name}</td>
                        <td className="col-num">{item.process_id}</td>
                        <td className="col-num">{formatBytes(item.memory_used)}</td>
                        <td className={`col-num tone-${loadTone(share)}`}>{item.cpu_usage.toFixed(1)}%</td>
                        <td className="col-bar"><div className="meter-track"><div className={`meter-fill tone-${loadTone(share)}`} style={{ width: `${share}%` }} /></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
      {showSettings ? (
        <SettingsPanel
          api={settingsApi}
          status={semantic}
          setup={setup}
          info={info}
          setAutostart={setAutostart}
          onIndex={handleIndex}
          onClose={() => setShowSettings(false)}
        />
      ) : null}
      {onboardingStep !== null ? (
        <Onboarding
          settings={settingsApi}
          initialStep={onboardingStep}
          documents={documentTotal}
          indexing={indexing}
          indexMessage={indexMessage}
          indexFraction={indexFraction}
          onIndex={handleIndex}
          status={semantic}
          setup={setup}
          info={info}
          setAutostart={setAutostart}
          onClose={closeOnboarding}
        />
      ) : null}
    </div>
  );
}

export default App;
