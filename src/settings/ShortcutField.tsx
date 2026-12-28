import { useEffect, useRef, useState } from "react";
import { recordShortcut } from "../api/commands";
import type { SpotlightMode } from "../api/types";
import { Keys } from "../components/Keys";
import { heldKeys, pressedShortcut } from "./shortcutKeys";
import type { ChangeShortcut } from "./useAppInfo";

interface Props {
  mode: SpotlightMode;
  title: string;
  detail: string;
  /** The keys in use, or null when turned off or taken by another app. */
  keys: string[] | null;
  /** Whether the user changed it from the default. */
  custom: boolean;
  change: ChangeShortcut;
}

/** One global shortcut: shows its keys, and listens for new ones. */
export function ShortcutField({ mode, title, detail, keys, custom, change }: Props) {
  const [recording, setRecording] = useState(false);
  const [held, setHeld] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLDivElement>(null);

  async function save(next: string | null) {
    setRecording(false);
    setError(await change(mode, next));
  }

  useEffect(() => {
    if (!recording) return;
    setHeld([]);
    void recordShortcut(true);
    function onKeyDown(event: KeyboardEvent) {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (event.key === "Escape" && heldKeys(event).length === 0) return setRecording(false);
      setHeld(heldKeys(event));
      const pressed = pressedShortcut(event);
      if (pressed) void save(pressed);
    }
    const onKeyUp = (event: KeyboardEvent) => { event.preventDefault(); setHeld(heldKeys(event)); };
    const stop = () => setRecording(false);
    const onPointerDown = (event: PointerEvent) => { if (!field.current?.contains(event.target as Node)) stop(); };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", stop);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pointerdown", onPointerDown, true);
      void recordShortcut(false);
    };
  }, [recording]);

  return (
    <div ref={field} className="shortcut">
      <div className="shortcut-text">
        <strong>{title}</strong>
        <span>{detail}</span>
        {error ? <span className="shortcut-error" role="alert">{error}</span> : null}
      </div>
      <div className="shortcut-controls">
        <button type="button" className={recording ? "shortcut-keys is-recording" : "shortcut-keys"}
          aria-label={recording ? `Press the new keys for ${title}` : `${title}: ${keys?.join("+") ?? "not set"}. Change it`}
          onClick={() => { setError(null); setRecording(on => !on); }}>
          {recording
            ? held.length > 0 ? <><Keys keys={held} size="sm" /> …</> : "Press the new keys"
            : keys ? <Keys keys={keys} size="sm" /> : "Not set"}
        </button>
        <div className="shortcut-links">
          {recording ? (
            <button type="button" className="link" onClick={() => setRecording(false)}>Cancel</button>
          ) : (
            <>
              {custom ? <button type="button" className="link" onClick={() => void save(null)}>Use default</button> : null}
              {keys ? <button type="button" className="link" onClick={() => void save("")}>Turn off</button> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
