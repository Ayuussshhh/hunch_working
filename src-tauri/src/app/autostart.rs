//! Starting Hunch when the user signs in to Windows.

const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";

/// The Run key entry. Development builds use their own, so trying start at
/// sign-in in a dev build never replaces the installed app's entry.
const RUN_VALUE: &str = if cfg!(debug_assertions) {
    "Hunch Dev"
} else {
    "Hunch"
};

/// Whether Windows starts Hunch at sign-in, through the per-user Run key.
pub fn enabled() -> bool {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        return std::process::Command::new("reg")
            .args(["query", RUN_KEY, "/v", RUN_VALUE])
            .creation_flags(0x08000000)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false);
    }
    #[allow(unreachable_code)]
    false
}

/// Repair the sign-in entry when the program it starts is gone. An update can
/// rename it, as 1.1.7 did (files.exe became hunch.exe). An entry that still
/// works is left alone, so running another copy never takes it over.
pub fn repair() {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let Ok(output) = std::process::Command::new("reg")
            .args(["query", RUN_KEY, "/v", RUN_VALUE])
            .creation_flags(0x08000000)
            .output()
        else {
            return;
        };
        let entry = String::from_utf8_lossy(&output.stdout);
        if program_in(&entry).is_some_and(|path| !std::path::Path::new(path).exists()) {
            let _ = set(true);
        }
    }
}

/// The program in a Run entry written by [`set`]: the part in quotes.
fn program_in(entry: &str) -> Option<&str> {
    entry.split('"').nth(1).filter(|path| !path.is_empty())
}

/// Start Hunch minimized when the user signs in to Windows, or stop doing so.
pub fn set(on: bool) -> Result<bool, String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let mut command = std::process::Command::new("reg");
        if on {
            command
                .args(["add", RUN_KEY, "/v", RUN_VALUE, "/t", "REG_SZ", "/f", "/d"])
                .arg(format!("\"{}\" --minimized", exe.display()));
        } else {
            command.args(["delete", RUN_KEY, "/v", RUN_VALUE, "/f"]);
        }
        let output = command
            .creation_flags(0x08000000)
            .output()
            .map_err(|e| e.to_string())?;
        if !output.status.success() && on {
            return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
        }
    }
    let _ = on;
    Ok(enabled())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_program_from_a_run_entry() {
        let entry = "    Hunch    REG_SZ    \"C:\\Apps\\Hunch\\files.exe\" --minimized\r\n";
        assert_eq!(program_in(entry), Some(r"C:\Apps\Hunch\files.exe"));
        assert_eq!(program_in("ERROR: The system was unable to find it"), None);
    }
}
