// Every request the UI makes to Rust, in the same groups as
// src-tauri/src/commands. Nothing else in src/ calls `invoke`.
import { invoke } from "@tauri-apps/api/core";
import type {
  ActivityEvent, AppInfo, DocumentRow, FilePreview, IndexState, ProcessInfo, SearchHit, SemanticStatus, Settings, SpotlightMode, SystemInfo,
} from "./types";

// search.rs
export const searchFiles = (query: string) => invoke<SearchHit[]>("search_files", { query });
export const previewFile = (hit: SearchHit, query: string) =>
  invoke<FilePreview>("preview_file", {
    path: hit.path, chunkId: hit.chunk_id,
    lineStart: hit.line_start, lineEnd: hit.line_end,
    pageNumber: hit.page_number, slideNumber: hit.slide_number, query,
  });
export const openPath = (path: string, pageNumber: number | null = null) => invoke<void>("open_path", { path, pageNumber });

// library.rs
export const listDocuments = (limit: number) => invoke<DocumentRow[]>("list_documents", { limit });
export const documentCount = () => invoke<number>("document_count");

// indexing.rs
/** Returns at once. Follow the run through the index-progress and index-done events. */
export const indexFiles = () => invoke<void>("index_files");
export const getIndexState = () => invoke<IndexState>("index_state");
export const setIndexPaused = (paused: boolean) => invoke<IndexState>("set_paused", { paused });

// settings.rs
export const getSettings = () => invoke<Settings>("get_settings");
export const saveSettings = (settings: Settings) => invoke<Settings>("save_settings", { settings });
export const pickFolder = () => invoke<string | null>("pick_folder");

// ai.rs
export const getSemanticStatus = () => invoke<SemanticStatus>("semantic_status");
export const startSemantic = () => invoke<void>("start_semantic");
export const setupAi = () => invoke<void>("setup_ai");
export const cancelAiSetup = () => invoke<void>("cancel_ai_setup");

// spotlight.rs
export const openSpotlight = () => invoke<void>("open_spotlight_window");
export const hideSpotlight = () => invoke<void>("hide_spotlight");
export const resizeSpotlight = (height: number) => invoke<void>("resize_spotlight", { height });
/** Paste results into the app Spotlight opened over: their passages, or the files themselves. */
export const pasteHits = (hits: SearchHit[], kind: "text" | "file") =>
  invoke<void>("paste_hits", { kind, items: hits.map(hit => ({ chunk_id: hit.chunk_id, path: hit.path })) });
/** Copy files as File Explorer does, to paste into a folder, an email or a chat. */
export const copyFiles = (paths: string[]) => invoke<void>("copy_files", { paths });
export const copyText = (text: string) => invoke<void>("copy_text", { text });

// activity.rs, system.rs
export const getRecentActivity = () => invoke<ActivityEvent[]>("get_recent_activity");
export const getSystemInfo = () => invoke<SystemInfo>("get_system_info");
export const getProcessesInfo = () => invoke<ProcessInfo[]>("get_processes_info");

// app.rs
export const getAppInfo = () => invoke<AppInfo>("app_info");
export const setAutostart = (enabled: boolean) => invoke<boolean>("set_autostart", { enabled });
/** Keys such as "ctrl+alt+h", "" to turn the shortcut off, or null for the default. */
export const setShortcut = (mode: SpotlightMode, keys: string | null) => invoke<AppInfo>("set_shortcut", { mode, keys });
/** While true, the global shortcuts are let go, so Settings can listen for new keys. */
export const recordShortcut = (recording: boolean) => invoke<void>("record_shortcut", { recording });
