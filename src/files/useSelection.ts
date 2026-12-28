import { useCallback, useEffect, useState, type MouseEvent } from "react";

/** Which files of a list are selected, with the clicks File Explorer uses:
 *  click for one, Ctrl+click to add or remove, Shift+click for a range. */
export function useSelection(paths: string[]) {
  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<string | null>(null);

  // Files that left the list are no longer selected.
  const key = paths.join("\n");
  useEffect(() => {
    setSelected(now => (now.every(path => paths.includes(path)) ? now : now.filter(path => paths.includes(path))));
  }, [key]);

  const clear = useCallback(() => setSelected([]), []);

  /** `current` is the file already highlighted, if any: adding to it, or
   *  extending from it, includes it. */
  function click(path: string, event: MouseEvent, current?: string) {
    const start = selected.length > 0 ? anchor : current ?? anchor;
    const from = start ? paths.indexOf(start) : -1;
    if (event.shiftKey && from >= 0) {
      const to = paths.indexOf(path);
      setSelected([...new Set(paths.slice(Math.min(from, to), Math.max(from, to) + 1))]);
      return;
    }
    setAnchor(path);
    if (event.ctrlKey || event.metaKey) {
      setSelected(now => {
        const chosen = now.length > 0 || !current ? now : [current];
        return chosen.includes(path) ? chosen.filter(p => p !== path) : [...chosen, path];
      });
    } else {
      setSelected([path]);
    }
  }

  return { selected, click, clear };
}
