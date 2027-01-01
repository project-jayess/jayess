mod snapshot;
mod gui_session;
mod gui_build;

use std::{
    fs, io,
    process::{Child, Command, Stdio},
    sync::atomic::{AtomicBool, Ordering},
    sync::Mutex,
    thread,
    time::Duration,
};

pub use snapshot::dev_snapshot;
pub use gui_session::{dev_session_start, dev_session_status, dev_session_stop, dev_worker_request};
pub use gui_build::{gui_build_start, gui_build_status};

static CHILDREN: Mutex<Vec<Child>> = Mutex::new(Vec::new());
static INTERRUPTED: AtomicBool = AtomicBool::new(false);
static GUI_WORKER: AtomicBool = AtomicBool::new(false);

pub fn dev_prepare(output: &str) -> String {
    let prepare = || -> io::Result<String> {
        if !GUI_WORKER.load(Ordering::Relaxed) {
            ctrlc::set_handler(interrupt).map_err(io::Error::other)?;
        }
        fs::create_dir_all(output)?;
        let root = fs::canonicalize(output)?;
        let scratch = tempfile::Builder::new().prefix("dev-").tempdir_in(root)?.keep();
        Ok(scratch.to_string_lossy().into_owned())
    };
    match prepare() {
        Ok(path) => path,
        Err(error) => format!("\0{error}"),
    }
}

pub fn dev_start(executables: &str, directory: &str) -> String {
    let executables: Vec<String> = match serde_json::from_str(executables) {
        Ok(paths) => paths,
        Err(error) => return error.to_string(),
    };
    let mut children = CHILDREN.lock().unwrap();
    if INTERRUPTED.load(Ordering::Relaxed) { return String::new(); }
    stop_children(&mut children);
    for executable in executables {
        let mut command = Command::new(&executable);
        command.current_dir(directory);
        if GUI_WORKER.load(Ordering::Relaxed) {
            command.stdin(Stdio::null());
            gui_session::hide_console(&mut command);
        }
        match command.spawn() {
            Ok(process) => children.push(process),
            Err(error) => {
                stop_children(&mut children);
                return format!("{executable}: {error}");
            }
        }
    }
    String::new()
}

pub fn dev_stop() -> i32 {
    stop_children(&mut CHILDREN.lock().unwrap());
    0
}

fn stop_children(children: &mut Vec<Child>) {
    for mut child in children.drain(..) {
        if !matches!(child.try_wait(), Ok(Some(_))) {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

fn interrupt() {
    INTERRUPTED.store(true, Ordering::Relaxed);
    dev_stop();
}

pub fn dev_wait() -> bool {
    thread::sleep(Duration::from_millis(350));
    dev_active()
}

pub fn dev_active() -> bool {
    !INTERRUPTED.load(Ordering::Relaxed)
}
