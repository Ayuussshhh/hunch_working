import { useEffect, type KeyboardEvent } from "react";
import type { DocumentRow } from "../api/types";
import { FileIcon } from "../components/FileIcon";
import { copyFilesWithNotice, type Notify } from "../files/FileActions";
import { SelectionBar } from "../files/SelectionBar";
import { useSelection } from "../files/useSelection";
import { folderTrail, formatBytes, formatWhen } from "../lib/format";

interface Props {
  rows: DocumentRow[];
  empty: string;
  onOpen: (path: string) => void;
  notify: Notify;
}

/** Files as rows. Click selects, double-click or Enter opens, as in File Explorer. */
export function FileTable({ rows, empty, onOpen, notify }: Props) {
  const { selected, click, clear } = useSelection(rows.map(doc => doc.path));

  useEffect(() => {
    if (selected.length === 0) return;
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") clear();
      const typing = event.target instanceof HTMLInputElement;
      if (event.ctrlKey && event.key.toLowerCase() === "c" && !typing && !String(window.getSelection())) {
        event.preventDefault();
        void copyFilesWithNotice(selected, notify);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, clear, notify]);

  function onRowKey(event: KeyboardEvent, path: string) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    onOpen(path);
  }

  return (
    <>
      <table>
        <thead><tr><th>Name</th><th className="col-folder">Folder</th><th className="col-size">Size</th><th className="col-date">Indexed</th></tr></thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={4} className="table-empty">{empty}</td></tr>
          ) : rows.map(doc => (
            <tr key={doc.path} className={selected.includes(doc.path) ? "is-clickable is-selected" : "is-clickable"}
              onClick={event => click(doc.path, event)} onDoubleClick={() => onOpen(doc.path)}>
              <td><button type="button" className="cell-file" title={doc.path} aria-pressed={selected.includes(doc.path)} onKeyDown={event => onRowKey(event, doc.path)}>
                <FileIcon type={doc.file_type} size="sm" /><span>{doc.name}</span>
              </button></td>
              <td className="col-folder" title={doc.path}>{folderTrail(doc.path)}</td>
              <td className="col-size">{formatBytes(doc.size)}</td>
              <td className="col-date">{formatWhen(doc.indexed_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <SelectionBar paths={selected} onOpen={onOpen} onClear={clear} notify={notify} />
    </>
  );
}
