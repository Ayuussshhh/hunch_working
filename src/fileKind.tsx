// What kind of file a result is: its icon, colour and filter group.
import type { ReactNode } from "react";

export type Kind = "document" | "pdf" | "sheet" | "slides" | "image" | "audio" | "video" | "code" | "text";

const KINDS: Record<string, Kind> = {};
const add = (kind: Kind, types: string) => types.split(" ").forEach(type => { KINDS[type] = kind; });
add("document", "docx doc");
add("pdf", "pdf");
add("sheet", "xlsx xls ods csv");
add("slides", "pptx ppt");
add("image", "jpg jpeg png webp bmp gif tif tiff");
add("audio", "mp3 wav flac ogg m4a");
add("video", "mp4 mov webm mkv");
add("text", "txt md markdown log tex");

export function fileKind(type: string): Kind {
  return KINDS[type.toLowerCase()] ?? (type ? "code" : "text");
}

export type Group = "all" | "documents" | "sheets" | "images" | "media" | "code";

export const GROUPS: { id: Group; label: string; kinds: Kind[] }[] = [
  { id: "all", label: "All", kinds: [] },
  { id: "documents", label: "Documents", kinds: ["document", "pdf", "slides", "text"] },
  { id: "sheets", label: "Spreadsheets", kinds: ["sheet"] },
  { id: "images", label: "Images", kinds: ["image"] },
  { id: "media", label: "Audio and video", kinds: ["audio", "video"] },
  { id: "code", label: "Code", kinds: ["code"] },
];

export function inGroup(type: string, group: Group) {
  return group === "all" || GROUPS.find(g => g.id === group)!.kinds.includes(fileKind(type));
}

const PAGE = <path d="M6 3.5h8l4 4v13H6zM14 3.5v4h4" />;
const GLYPHS: Record<Kind, ReactNode> = {
  document: <>{PAGE}<path d="M9 12h6M9 15.5h6" /></>,
  text: <>{PAGE}<path d="M9 12h6M9 15.5h3.5" /></>,
  pdf: <>{PAGE}<path d="M9 16.5v-5h1.8a1.6 1.6 0 0 1 0 3.2H9M14.2 16.5v-5" /></>,
  sheet: <><rect x="4" y="4.5" width="16" height="15" rx="2" /><path d="M4 9.5h16M4 14.5h16M10 9.5v10" /></>,
  slides: <><rect x="3.5" y="5" width="17" height="11" rx="2" /><path d="M12 16v4M8.5 20h7M8 12.5v-2M12 12.5v-4M16 12.5V11" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="8.8" cy="9.6" r="1.5" /><path d="m4 17 4.6-4.2 3.2 2.9 3.6-3.7 5.1 4.7" /></>,
  audio: <path d="M4.5 10.5v3M8.3 7.5v9M12 4.5v15M15.8 8v8M19.5 10.5v3" />,
  video: <><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m10.3 9.2 4.6 2.8-4.6 2.8z" /></>,
  code: <path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5 20 12l-4.5 4.5M13.4 5.5l-2.8 13" />,
};

export function FileIcon({ type, size = "md" }: { type: string; size?: "sm" | "md" | "lg" }) {
  const kind = fileKind(type);
  return (
    <span className={`file-icon is-${kind} size-${size}`} aria-hidden>
      <svg viewBox="0 0 24 24">{GLYPHS[kind]}</svg>
    </span>
  );
}

/** "C:\Users\Sam\Documents\House\a.docx" → "Documents › House" */
export function folderTrail(path: string) {
  const parts = path.split(/[\\/]+/).filter(Boolean).slice(0, -1);
  if (/^[a-z]:$/i.test(parts[0] ?? "") && parts[1]?.toLowerCase() === "users" && parts.length > 3) parts.splice(0, 3);
  return parts.length > 4 ? [parts[0], "…", ...parts.slice(-2)].join(" › ") : parts.join(" › ");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}
