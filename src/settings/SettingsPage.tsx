import AiSearchCard from "../ai/AiSearchCard";
import type { AiSetup } from "../ai/useAiSetup";
import type { AppInfo, SemanticStatus } from "../api/types";
import { FolderEditor } from "./FolderEditor";
import { ShortcutField } from "./ShortcutField";
import { SkipEditor } from "./SkipEditor";
import type { ChangeShortcut } from "./useAppInfo";
import type { SettingsApi } from "./useSettings";

export type SettingsTab = "shortcuts" | "folders" | "indexing" | "ai" | "general";

const TABS: { id: SettingsTab; label: string }[] = [
  { id: "shortcuts", label: "Shortcuts" },
  { id: "folders", label: "Folders" },
  { id: "indexing", label: "Indexing" },
  { id: "ai", label: "AI search" },
  { id: "general", label: "General" },
];

function Toggle({ checked, onChange, title, detail }: { checked: boolean; onChange: (v: boolean) => void; title: string; detail: string }) {
  return (
    <label className="settings-toggle">
      <span>
        <strong>{title}</strong>
        <span>{detail}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} />
    </label>
  );
}

interface Props {
  tab: SettingsTab;
  setTab: (tab: SettingsTab) => void;
  api: SettingsApi;
  status: SemanticStatus & { refresh: () => void };
  setup: AiSetup;
  info: AppInfo | null;
  setAutostart: (enabled: boolean) => Promise<void>;
  changeShortcut: ChangeShortcut;
  onIndex: () => void;
}

export function SettingsPage({ tab, setTab, api, status, setup, info, setAutostart, changeShortcut, onIndex }: Props) {
  const { settings, save, state, setPaused } = api;

  return (
    <section className="page">
      <header className="page-head"><div><h2>Settings</h2></div></header>
      <div className="filters" role="tablist" aria-label="Settings">
        {TABS.map(({ id, label }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "tab is-active" : "tab"} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      <div className="settings-body" role="tabpanel">
        {tab === "shortcuts" ? (
          <>
            <p className="settings-lead">These work in every app while Hunch is running. Click the keys, then press the ones you want.</p>
            <ShortcutField mode="search" title="Search your files" detail="Opens the search bar over whatever you are doing. Enter opens the file."
              keys={info?.shortcut ?? null} custom={info?.shortcut_custom ?? false} change={changeShortcut} />
            <ShortcutField mode="paste" title="Find and paste" detail="Opens at the text box you are typing in. Enter pastes what you found there."
              keys={info?.paste_shortcut ?? null} custom={info?.paste_shortcut_custom ?? false} change={changeShortcut} />
            <h3 className="settings-subhead">In the search bar</h3>
            <dl className="key-list">
              <div><dt>Open, or paste the passage</dt><dd>Enter</dd></div>
              <div><dt>Paste the whole file</dt><dd>Shift+Enter</dd></div>
              <div><dt>Pick several to paste together</dt><dd>Tab</dd></div>
              <div><dt>Copy the file</dt><dd>Ctrl+C</dd></div>
              <div><dt>Show in its folder</dt><dd>Ctrl+Enter</dd></div>
              <div><dt>Close</dt><dd>Esc</dd></div>
            </dl>
          </>
        ) : null}

        {tab === "folders" ? (
          <>
            <h3>Folders Hunch reads</h3>
            <p className="settings-muted">Everything inside these folders is searchable. Removing one also removes its files from the index; the files themselves are never touched.</p>
            <FolderEditor api={api} />
            {settings ? (
              <section className="settings-section">
                <h3>Skip these folders</h3>
                <p className="settings-muted">Folders with these names are skipped wherever they are, so build caches and app data do not crowd out your documents.</p>
                <SkipEditor settings={settings} save={save} />
              </section>
            ) : null}
          </>
        ) : null}

        {tab === "indexing" && settings ? (
          <>
            <Toggle
              checked={settings.watch}
              onChange={watch => void save({ ...settings, watch })}
              title="Keep the index up to date"
              detail={state.watching ? "Watching your folders. New and changed files are searchable within seconds." : "Files are read when you choose Update index."}
            />
            <Toggle
              checked={settings.ocr}
              onChange={ocr => void save({ ...settings, ocr })}
              title="Read text in pictures and scanned PDFs"
              detail="Uses the OCR built into Windows, on this PC. Screenshots, photos of receipts and scans become searchable by their words."
            />
            <div className="settings-row">
              <button type="button" className="btn-ghost" onClick={onIndex} disabled={state.running}>
                {state.running ? "Updating…" : "Update index now"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => void setPaused(!state.paused)}>
                {state.paused ? "Resume indexing" : "Pause indexing"}
              </button>
              {state.paused ? <span className="settings-badge">Paused</span> : null}
            </div>
          </>
        ) : null}

        {tab === "ai" ? <AiSearchCard status={status} setup={setup} /> : null}

        {tab === "general" ? (
          <>
            <Toggle
              checked={info?.autostart ?? false}
              onChange={enabled => void setAutostart(enabled)}
              title="Start Hunch when I sign in"
              detail="It waits in the notification area, so search is ready the moment you need it."
            />
            {info ? <p className="settings-muted settings-version">Hunch {info.version}</p> : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
