import { Icon } from "../components/Icon";
import { FileActions, type Notify } from "./FileActions";

interface Props {
  paths: string[];
  onOpen: (path: string) => void;
  onClear: () => void;
  notify: Notify;
}

/** The selected files, and what to do with them. */
export function SelectionBar({ paths, onOpen, onClear, notify }: Props) {
  if (paths.length === 0) return null;
  return (
    <div className="selection-bar" role="toolbar" aria-label="Selected files">
      <button type="button" className="icon-button" aria-label="Clear selection" title="Clear selection" onClick={onClear}><Icon name="close" /></button>
      <span className="selection-count">{paths.length === 1 ? paths[0].split(/[\\/]/).pop() : `${paths.length} files selected`}</span>
      <FileActions paths={paths} notify={notify} />
      {paths.length === 1 ? <button type="button" className="btn-primary" onClick={() => onOpen(paths[0])}>Open</button> : null}
    </div>
  );
}
