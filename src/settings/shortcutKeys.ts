// Turning a key press into the text Rust registers, such as "ctrl+alt+h".

const MODIFIERS = new Set(["Control", "Shift", "Alt", "AltGraph", "Meta", "OS"]);

/** The modifier keys held down, as shown while the user is still pressing. */
export function heldKeys(event: KeyboardEvent): string[] {
  return [event.ctrlKey && "Ctrl", event.metaKey && "Win", event.altKey && "Alt", event.shiftKey && "Shift"]
    .filter((key): key is string => Boolean(key));
}

/** The combination pressed, or null while only modifiers are down. */
export function pressedShortcut(event: KeyboardEvent): string | null {
  if (MODIFIERS.has(event.key)) return null;
  // Letters by what is printed on the key, so it works on any keyboard layout;
  // everything else by its place on the keyboard.
  const key = /^[a-z]$/i.test(event.key) ? event.key : event.code.replace(/^(Key|Digit)/, "");
  if (!key) return null;
  return [event.ctrlKey && "ctrl", event.metaKey && "super", event.altKey && "alt", event.shiftKey && "shift", key.toLowerCase()]
    .filter(Boolean).join("+");
}
