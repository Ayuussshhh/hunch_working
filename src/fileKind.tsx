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

// Drawn in white on a page of the kind's colour.
const GLYPHS: Record<Kind, ReactNode> = {
  document: <path d="M8 11.5h8M8 14.5h8M8 17.5h5" />,
  text: <path d="M8 11.5h8M8 14.5h8M8 17.5h5" />,
  pdf: <><path className="solid" d="M7.800 10.500h8.400v4H7.800z" /><path d="M8 17.500h8" /></>,
  sheet: <path d="M8 11h8v7H8zM8 14.500h8M12 11v7" />,
  slides: <><path className="solid" d="M7.800 11h8.400v5H7.800z" /><path d="M10 18.500h4" /></>,
  image: <><circle className="solid" cx="9.500" cy="11.800" r="1.400" /><path className="solid" d="m7 18.500 3.200-3.800 1.900 2 2.400-3.200 3 5z" /></>,
  audio: <path d="M8.500 13.500v2.500M10.800 11.500v6.500M13.200 10.500v8.500M15.500 13v3.500" />,
  video: <path className="solid" d="m9.500 10.800 6.200 3.900-6.200 3.900z" />,
  code: <path d="m10 12-2.700 2.700L10 17.400M14 12l2.700 2.700-2.700 2.700" />,
};

export function FileIcon({ type, size = "md" }: { type: string; size?: "sm" | "md" | "lg" }) {
  const kind = fileKind(type);
  return (
    <span className={`file-icon is-${kind} size-${size}`} aria-hidden>
      <svg viewBox="0 0 24 24">
        <path className="page" d="M6 2h8.500L20 7.500v13a1.500 1.500 0 0 1-1.500 1.500H6a1.500 1.500 0 0 1-1.500-1.500v-17A1.500 1.500 0 0 1 6 2z" />
        <path className="fold" d="M14.500 2 20 7.500h-4A1.500 1.500 0 0 1 14.500 6z" />
        {GLYPHS[kind]}
      </svg>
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
