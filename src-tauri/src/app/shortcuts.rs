//! The two global shortcuts: one opens search, the other opens it to paste.
//! The user can change either in Settings, or turn it off. Until they do, Hunch
//! takes the first of its defaults that no other app is using.

use super::spotlight::{self, SpotlightMode};
use crate::database::Db;
use crate::settings::{self, Shortcuts};
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_global_shortcut::{
    Builder, Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState,
};

const SEARCH_DEFAULTS: &[&str] = &["ctrl+super+space", "alt+space"];
/// Not Ctrl+Shift+Space first: code editors, Word and Excel use it themselves.
const PASTE_DEFAULTS: &[&str] = &["alt+shift+space", "ctrl+shift+space", "ctrl+alt+space"];

/// The shortcuts in use, such as "ctrl+super+space"; none when off, or when
/// another app has it.
#[derive(Clone)]
struct InUse {
    search: Option<String>,
    paste: Option<String>,
}

static IN_USE: Mutex<InUse> = Mutex::new(InUse {
    search: None,
    paste: None,
});

impl InUse {
    fn slot(&mut self, mode: SpotlightMode) -> &mut Option<String> {
        match mode {
            SpotlightMode::Search => &mut self.search,
            SpotlightMode::Paste => &mut self.paste,
        }
    }
}

fn in_use(mode: SpotlightMode) -> Option<String> {
    IN_USE.lock().ok()?.slot(mode).clone()
}

fn set_in_use(mode: SpotlightMode, shortcut: Option<String>) {
    if let Ok(mut slots) = IN_USE.lock() {
        *slots.slot(mode) = shortcut;
    }
}

/// Keys of the shortcut in use, such as ["Ctrl", "Win", "Space"].
pub fn keys(mode: SpotlightMode) -> Option<Vec<String>> {
    in_use(mode).map(|shortcut| shortcut.split('+').map(key_name).collect())
}

fn key_name(key: &str) -> String {
    match key {
        "ctrl" => "Ctrl",
        "super" => "Win",
        "shift" => "Shift",
        "alt" => "Alt",
        "comma" => ",",
        "period" => ".",
        "slash" => "/",
        "backslash" => "\\",
        "semicolon" => ";",
        "quote" => "'",
        "minus" => "-",
        "equal" => "=",
        "backquote" => "`",
        "bracketleft" => "[",
        "bracketright" => "]",
        "arrowup" => "Up",
        "arrowdown" => "Down",
        "arrowleft" => "Left",
        "arrowright" => "Right",
        other => {
            let mut letters = other.chars();
            return letters
                .next()
                .map(|first| first.to_uppercase().chain(letters).collect())
                .unwrap_or_default();
        }
    }
    .to_string()
}

fn label(shortcut: &str) -> String {
    shortcut
        .split('+')
        .map(key_name)
        .collect::<Vec<_>>()
        .join("+")
}

pub fn register(app: &tauri::AppHandle) -> tauri::Result<()> {
    // Build plugin without pre-registering shortcuts (avoids hard panic
    // when a hotkey is already taken by Windows / another app).
    app.plugin(
        Builder::new()
            .with_handler(|app, shortcut, event| {
                if event.state == ShortcutState::Pressed {
                    let paste = in_use(SpotlightMode::Paste)
                        .and_then(|s| s.parse::<Shortcut>().ok())
                        .is_some_and(|s| s.id() == shortcut.id());
                    spotlight::toggle(
                        app,
                        if paste {
                            SpotlightMode::Paste
                        } else {
                            SpotlightMode::Search
                        },
                    );
                }
            })
            .build(),
    )?;

    let chosen = app
        .state::<Db>()
        .lock()
        .map(|conn| settings::load_shortcuts(&conn))
        .unwrap_or_default();
    for mode in [SpotlightMode::Search, SpotlightMode::Paste] {
        let registered = match chosen.get(mode) {
            Some("") => None,
            // Kept even when another app has it now, so it works again next time.
            Some(shortcut) => register_first(app, &[shortcut]),
            None => register_first(app, defaults(mode)),
        };
        set_in_use(mode, registered);
    }
    Ok(())
}

fn defaults(mode: SpotlightMode) -> &'static [&'static str] {
    match mode {
        SpotlightMode::Search => SEARCH_DEFAULTS,
        SpotlightMode::Paste => PASTE_DEFAULTS,
    }
}

fn try_register(app: &tauri::AppHandle, shortcut: &str) -> bool {
    let Ok(parsed) = shortcut.parse::<Shortcut>() else {
        return false;
    };
    match app.global_shortcut().register(parsed) {
        Ok(()) => true,
        Err(err) => {
            eprintln!("Shortcut skipped ({shortcut}): {err}");
            false
        }
    }
}

/// Register the first of `candidates` that no other app has taken.
fn register_first(app: &tauri::AppHandle, candidates: &[&str]) -> Option<String> {
    candidates
        .iter()
        .find(|candidate| try_register(app, candidate))
        .map(|candidate| candidate.to_string())
}

fn unregister(app: &tauri::AppHandle, shortcut: &str) {
    if let Ok(parsed) = shortcut.parse::<Shortcut>() {
        let _ = app.global_shortcut().unregister(parsed);
    }
}

/// Let go of both shortcuts while the user presses new keys in Settings, so
/// pressing the current ones does not open the search bar. [`resume`] takes
/// them back.
pub fn suspend(app: &tauri::AppHandle) {
    for mode in [SpotlightMode::Search, SpotlightMode::Paste] {
        if let Some(shortcut) = in_use(mode) {
            unregister(app, &shortcut);
        }
    }
}

pub fn resume(app: &tauri::AppHandle) {
    for mode in [SpotlightMode::Search, SpotlightMode::Paste] {
        let Some(shortcut) = in_use(mode) else {
            continue;
        };
        let registered = shortcut
            .parse::<Shortcut>()
            .is_ok_and(|s| app.global_shortcut().is_registered(s));
        if !registered && !try_register(app, &shortcut) {
            set_in_use(mode, None);
        }
    }
}

/// Change a shortcut: new keys such as "ctrl+alt+h", "" to turn it off, or none
/// for the default. The old one stays when the new one cannot be used.
pub fn change(
    app: &tauri::AppHandle,
    mode: SpotlightMode,
    keys: Option<String>,
) -> Result<(), String> {
    resume(app);
    let keys = keys.map(|k| k.trim().to_lowercase());
    let old = in_use(mode);
    let other = in_use(match mode {
        SpotlightMode::Search => SpotlightMode::Paste,
        SpotlightMode::Paste => SpotlightMode::Search,
    });
    let new = match keys.as_deref() {
        Some("") => None,
        Some(keys) => {
            let parsed = check(keys)?;
            let same = |s: &Option<String>| {
                s.as_deref()
                    .and_then(|s| s.parse::<Shortcut>().ok())
                    .is_some_and(|s| s.id() == parsed.id())
            };
            if same(&other) {
                return Err(format!(
                    "{} is already Hunch's other shortcut.",
                    label(keys)
                ));
            }
            if !same(&old) && !try_register(app, keys) {
                return Err(format!(
                    "Windows or another app is using {}. Try different keys.",
                    label(keys)
                ));
            }
            Some(keys.to_string())
        }
        None => {
            // Free the old one first: it may be one of the defaults.
            if let Some(old) = &old {
                unregister(app, old);
            }
            register_first(app, defaults(mode))
        }
    };
    if let Some(old) = old.filter(|old| new.as_ref() != Some(old)) {
        unregister(app, &old);
    }
    set_in_use(mode, new);

    let db = app.state::<Db>();
    let conn = db.lock().map_err(|e| e.to_string())?;
    let mut chosen = settings::load_shortcuts(&conn);
    chosen.set(mode, keys);
    settings::save_shortcuts(&conn, &chosen)
}

/// Whether the user chose this shortcut, or turned it off.
pub fn is_custom(app: &tauri::AppHandle, mode: SpotlightMode) -> bool {
    app.state::<Db>()
        .lock()
        .is_ok_and(|conn| settings::load_shortcuts(&conn).get(mode).is_some())
}

/// Refuse keys that would break typing or other apps' own shortcuts.
fn check(keys: &str) -> Result<Shortcut, String> {
    let parsed: Shortcut = keys
        .parse()
        .map_err(|_| "Hunch can't use that key. Try a letter, a number or Space.".to_string())?;
    let mods = parsed.mods;
    let function_key = keys
        .rsplit('+')
        .next()
        .and_then(|key| key.strip_prefix('f'))
        .is_some_and(|n| n.parse::<u8>().is_ok());
    if mods == Modifiers::ALT && parsed.key == Code::F4 {
        return Err("Alt+F4 closes windows. Try different keys.".into());
    }
    if function_key {
        return Ok(parsed);
    }
    if (mods - Modifiers::SHIFT).is_empty() {
        return Err(
            "Add Ctrl, Alt or Win, so the shortcut doesn't get in the way of typing.".into(),
        );
    }
    if mods == Modifiers::CONTROL && parsed.key != Code::Space {
        return Err(format!(
            "Apps use {} themselves. Add Alt, Shift or Win.",
            label(keys)
        ));
    }
    Ok(parsed)
}

impl Shortcuts {
    fn get(&self, mode: SpotlightMode) -> Option<&str> {
        match mode {
            SpotlightMode::Search => self.search.as_deref(),
            SpotlightMode::Paste => self.paste.as_deref(),
        }
    }

    fn set(&mut self, mode: SpotlightMode, keys: Option<String>) {
        match mode {
            SpotlightMode::Search => self.search = keys,
            SpotlightMode::Paste => self.paste = keys,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_default_is_a_shortcut_the_user_could_choose() {
        for keys in SEARCH_DEFAULTS.iter().chain(PASTE_DEFAULTS) {
            assert!(check(keys).is_ok(), "{keys}");
        }
    }

    #[test]
    fn accepts_what_settings_records() {
        for keys in [
            "ctrl+alt+h",
            "ctrl+shift+1",
            "super+shift+comma",
            "ctrl+space",
            "alt+arrowup",
            "f9",
            "shift+f9",
        ] {
            assert!(check(keys).is_ok(), "{keys}");
        }
    }

    #[test]
    fn refuses_keys_that_would_get_in_the_way() {
        for keys in [
            "a", "shift+a", "space", "ctrl+c", "ctrl+1", "alt+f4", "ctrl+", "nonsense",
        ] {
            assert!(check(keys).is_err(), "{keys}");
        }
    }

    #[test]
    fn names_keys_as_they_are_printed() {
        assert_eq!(label("ctrl+super+space"), "Ctrl+Win+Space");
        assert_eq!(label("alt+shift+h"), "Alt+Shift+H");
        assert_eq!(label("ctrl+alt+comma"), "Ctrl+Alt+,");
        assert_eq!(label("shift+f12"), "Shift+F12");
    }
}
