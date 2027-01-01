use std::{
    cell::RefCell,
    io::{self, BufRead, Read, Write},
    process::{Child, ChildStdin, Command, Stdio},
    sync::{Arc, Mutex},
    thread,
};

const LOG_LIMIT: usize = 24 * 1024;
const REQUEST_LIMIT: u64 = 64 * 1024;

struct Session {
    child: Child,
    control: Option<ChildStdin>,
    log: Arc<Mutex<Vec<u8>>>,
}

thread_local! { static SESSION: RefCell<Option<Session>> = const { RefCell::new(None) }; }

pub fn dev_session_start(payload: &str) -> String {
    SESSION.with(|session| {
        let mut session = session.borrow_mut();
        if let Some(previous) = &mut *session {
            match previous.child.try_wait() {
                Ok(Some(_)) => {}
                Ok(None) => return "A development session is already active".into(),
                Err(error) => return error.to_string(),
            }
        }
        match launch(payload) {
            Ok(started) => { *session = Some(started); String::new() }
            Err(error) => error.to_string(),
        }
    })
}

fn launch(payload: &str) -> io::Result<Session> {
    if payload.len() as u64 + 1 > REQUEST_LIMIT || payload.contains('\n') {
        return Err(io::Error::other("Invalid development request"));
    }
    let mut command = Command::new(std::env::current_exe()?);
    command.arg("--gui-development-worker")
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    hide_console(&mut command);
    let mut child = command.spawn()?;
    let mut control = child.stdin.take().unwrap();
    let log = Arc::new(Mutex::new(Vec::new()));
    capture(child.stdout.take().unwrap(), Arc::clone(&log));
    capture(child.stderr.take().unwrap(), Arc::clone(&log));
    if let Err(error) = writeln!(control, "{payload}") {
        drop(control);
        let _ = child.wait();
        return Err(error);
    }
    Ok(Session { child, control: Some(control), log })
}

pub(super) fn hide_console(_command: &mut Command) {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        _command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
}

fn capture(mut stream: impl Read + Send + 'static, log: Arc<Mutex<Vec<u8>>>) {
    thread::spawn(move || {
        let mut bytes = [0; 4096];
        while let Ok(count @ 1..) = stream.read(&mut bytes) {
            let mut log = log.lock().unwrap();
            let trim = (log.len() + count).saturating_sub(LOG_LIMIT);
            log.drain(..trim);
            log.extend_from_slice(&bytes[..count]);
        }
    });
}

pub fn dev_session_status() -> String {
    SESSION.with(|session| {
        let mut session = session.borrow_mut();
        let Some(session) = &mut *session else {
            return serde_json::json!({"state": "idle", "log": ""}).to_string();
        };
        let state = match session.child.try_wait() {
            Ok(Some(status)) if status.success() => "stopped",
            Ok(Some(_)) | Err(_) => "failed",
            Ok(None) if session.control.is_none() => "stopping",
            Ok(None) => "running",
        };
        let log = session.log.lock().unwrap();
        serde_json::json!({"state": state, "log": String::from_utf8_lossy(&log)}).to_string()
    })
}

pub fn dev_session_stop() -> i32 {
    SESSION.with(|session| {
        if let Some(session) = &mut *session.borrow_mut() { session.control.take(); }
    });
    0
}

pub fn dev_worker_request() -> String {
    let stdin = io::stdin();
    let mut payload = String::new();
    let read = stdin.lock().take(REQUEST_LIMIT).read_line(&mut payload);
    if !matches!(read, Ok(1..)) || !payload.ends_with('\n') { return String::new(); }
    super::GUI_WORKER.store(true, std::sync::atomic::Ordering::Relaxed);
    thread::spawn(move || {
        let _ = io::copy(&mut stdin.lock(), &mut io::sink());
        super::interrupt();
    });
    payload
}
