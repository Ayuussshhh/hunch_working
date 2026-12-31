//! Pausing indexing, keeping two runs apart, and staying out of the user's way.

use std::panic::{catch_unwind, AssertUnwindSafe};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, MutexGuard};

/// Set from the tray or Settings: indexing waits between files until cleared.
pub static PAUSED: AtomicBool = AtomicBool::new(false);

/// Held while a full index or a batch of watcher changes runs, so the two never
/// write the same files at once.
static RUN_LOCK: Mutex<()> = Mutex::new(());

/// Wait for any other run to end, then hold the lock. A run that crashed leaves
/// nothing half done (each file is one transaction), so its lock is taken over.
pub fn lock_run() -> MutexGuard<'static, ()> {
    RUN_LOCK
        .lock()
        .unwrap_or_else(|crashed| crashed.into_inner())
}

/// Run `work`, turning a crash into an error. The libraries that read PDFs and
/// Office files can crash on a damaged one; that must only cost that file.
pub fn guarded<T>(work: impl FnOnce() -> Result<T, String>) -> Result<T, String> {
    catch_unwind(AssertUnwindSafe(work)).unwrap_or_else(|crash| {
        let reason = crash
            .downcast_ref::<String>()
            .map(String::as_str)
            .or_else(|| crash.downcast_ref::<&str>().copied())
            .unwrap_or("unknown reason");
        Err(format!("Reading stopped unexpectedly: {reason}"))
    })
}

/// Wait while indexing is paused, calling `on_pause` once if it was. Returns
/// whether it waited.
pub fn wait_if_paused(on_pause: impl FnOnce()) -> bool {
    if !PAUSED.load(Ordering::SeqCst) {
        return false;
    }
    on_pause();
    while PAUSED.load(Ordering::SeqCst) {
        std::thread::sleep(std::time::Duration::from_millis(300));
    }
    true
}

/// Run the calling thread at background priority: Windows then gives its CPU
/// time and disk reads to everything else first, so indexing never makes the PC
/// feel slow. Call it at the start of a thread that only does background work.
pub fn lower_thread_priority() {
    #[cfg(windows)]
    unsafe {
        use windows::Win32::System::Threading::{
            GetCurrentThread, SetThreadPriority, THREAD_MODE_BACKGROUND_BEGIN,
        };
        let _ = SetThreadPriority(GetCurrentThread(), THREAD_MODE_BACKGROUND_BEGIN);
    }
}
