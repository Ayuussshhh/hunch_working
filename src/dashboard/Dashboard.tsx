import { useCallback, useEffect, useState } from "react";
import { useAiSetup } from "../ai/useAiSetup";
import { useSemanticStatus } from "../ai/useSemanticStatus";
import { openPath, openSpotlight } from "../api/commands";
import { onEvent } from "../api/events";
import { Icon } from "../components/Icon";
import Onboarding from "../onboarding/Onboarding";
import { onboarding } from "../onboarding/onboarded";
import { SettingsPage, type SettingsTab } from "../settings/SettingsPage";
import { useAppInfo } from "../settings/useAppInfo";
import { useSettings } from "../settings/useSettings";
import "../styles/app.css";
import "../styles/onboarding.css";
import { ActivityPage } from "./ActivityPage";
import { LibraryPage } from "./LibraryPage";
import { SearchPage } from "./SearchPage";
import { Sidebar, type View } from "./Sidebar";
import { SystemPage } from "./SystemPage";
import { useActivity } from "./useActivity";
import { useDashboardSearch } from "./useDashboardSearch";
import { useIndex } from "./useIndex";
import { useSystemMetrics } from "./useSystemMetrics";

/** The main window. State lives in the hooks below, so it survives moving
 *  between pages; the pages only show it. */
export default function Dashboard() {
  const [view, setView] = useState<View>("search");
  const index = useIndex();
  const search = useDashboardSearch(index.revision);
  const activity = useActivity();
  const metrics = useSystemMetrics(view === "system");
  const semantic = useSemanticStatus();
  const setup = useAiSetup(semantic.refresh);
  const { info, setAutostart, changeShortcut } = useAppInfo();
  const settings = useSettings();
  const [libraryFilter, setLibraryFilter] = useState("");
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("shortcuts");
  const [onboardingStep, setOnboardingStep] = useState<number | null>(() => (onboarding.done() ? null : 0));

  const notify = useCallback((text: string, isError = false) => setNotice({ text, isError }), []);
  // Good news goes away on its own; a problem stays until dismissed.
  useEffect(() => {
    if (!notice || notice.isError) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function closeOnboarding() {
    onboarding.finish();
    setOnboardingStep(null);
  }

  async function openFile(path: string, pageNumber?: number | null) {
    setNotice(null);
    try {
      await openPath(path, pageNumber);
    } catch (error) {
      console.error("Open failed", error);
      notify(`Could not open ${path.split(/[\\/]/).pop()}. It may have been moved or deleted.`, true);
    }
  }

  // The tray menu's Settings item.
  useEffect(() => {
    const unlisten = onEvent("open-settings", () => setView("settings"));
    return () => { void unlisten.then(stop => stop()); };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isMod = event.ctrlKey || event.metaKey;
      if (isMod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        void openSpotlight();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="app">
      <Sidebar view={view} onNavigate={setView} index={index} settings={settings} semantic={semantic}
        onAiSettings={() => { setSettingsTab("ai"); setView("settings"); }} onGettingStarted={() => setOnboardingStep(0)} />

      <main className="main">
        {notice ? (
          <div className={notice.isError ? "toast is-error" : "toast"} role={notice.isError ? "alert" : "status"}>
            {notice.text}
            <button type="button" className="icon-button" aria-label="Dismiss" onClick={() => setNotice(null)}><Icon name="close" /></button>
          </div>
        ) : null}

        {view === "search" ? (
          <SearchPage search={search} index={index} roots={settings.settings?.roots ?? []} semantic={semantic} setup={setup}
            shortcut={info?.shortcut ?? null} onOpen={(path, page) => void openFile(path, page)} notify={notify} />
        ) : view === "library" ? (
          <LibraryPage documents={index.documents} total={index.total} hasMore={index.hasMore} showMore={index.showMore}
            filter={libraryFilter} setFilter={setLibraryFilter} onOpen={path => void openFile(path)} notify={notify} />
        ) : view === "activity" ? (
          <ActivityPage {...activity} />
        ) : view === "system" ? (
          <SystemPage {...metrics} />
        ) : (
          <SettingsPage tab={settingsTab} setTab={setSettingsTab} api={settings} status={semantic} setup={setup} info={info}
            setAutostart={setAutostart} changeShortcut={changeShortcut} onIndex={index.start} />
        )}
      </main>
      {onboardingStep !== null ? (
        <Onboarding
          settings={settings}
          initialStep={onboardingStep}
          documents={index.total}
          indexing={index.indexing}
          indexMessage={index.message}
          indexFraction={index.fraction}
          onIndex={index.start}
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
