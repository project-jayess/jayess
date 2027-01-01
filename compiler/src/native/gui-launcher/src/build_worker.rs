use std::{
    cell::RefCell,
    io::{self, Read, Write},
    process::{Command, Output, Stdio},
    sync::{Arc, Mutex},
    thread::{self, JoinHandle},
};

const LOG_LIMIT: usize = 16 * 1024;

struct Build {
    worker: JoinHandle<io::Result<Output>>,
    log: Arc<Mutex<Vec<u8>>>,
}

thread_local! {
    static BUILD: RefCell<Option<Build>> = const { RefCell::new(None) };
}

pub fn gui_build_start(request: &str) -> String {
    BUILD.with(|build| {
        let mut build = build.borrow_mut();
        if build.is_some() { return "A compiler build is already active".into(); }
        let request = request.to_owned();
        let log = Arc::new(Mutex::new(Vec::new()));
        let progress = Arc::clone(&log);
        match thread::Builder::new().spawn(move || run(&request, progress)) {
            Ok(worker) => { *build = Some(Build { worker, log }); String::new() }
            Err(error) => error.to_string(),
        }
    })
}

fn run(request: &str, log: Arc<Mutex<Vec<u8>>>) -> io::Result<Output> {
    let mut command = Command::new(std::env::current_exe()?);
    command.arg("--gui-build-worker")
        .env("JAYESS_GUI_BUILD_PROGRESS", "1")
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    let mut worker = command.spawn()?;
    let stderr = worker.stderr.take().unwrap();
    let sent = worker.stdin.take().unwrap().write_all(request.as_bytes());
    thread::scope(|scope| {
        let reader = scope.spawn(move || read_log(stderr, &log));
        let output = worker.wait_with_output();
        reader.join().map_err(|_| io::Error::other("Build output reader stopped"))??;
        sent?;
        output
    })
}

fn read_log(mut stderr: impl Read, log: &Mutex<Vec<u8>>) -> io::Result<()> {
    let mut chunk = [0; 4096];
    loop {
        let count = stderr.read(&mut chunk)?;
        if count == 0 { return Ok(()); }
        let mut log = log.lock().unwrap();
        let excess = (log.len() + count).saturating_sub(LOG_LIMIT);
        log.drain(..excess);
        log.extend_from_slice(&chunk[..count]);
    }
}

pub fn gui_build_status() -> String {
    BUILD.with(|build| {
        let mut build = build.borrow_mut();
        let Some(active) = build.as_ref() else { return reply("idle", ""); };
        if !active.worker.is_finished() {
            return reply("running", String::from_utf8_lossy(&active.log.lock().unwrap()).trim_end());
        }
        let active = build.take().unwrap();
        match active.worker.join() {
            Ok(Ok(output)) if output.status.success() => reply("finished", String::from_utf8_lossy(&output.stdout).trim_end()),
            Ok(Ok(output)) => {
                let log = active.log.lock().unwrap();
                let error = String::from_utf8_lossy(&log);
                if error.trim().is_empty() { reply("failed", &format!("Compiler worker exited with {}", output.status)) }
                else { reply("failed", error.trim_end()) }
            }
            Ok(Err(error)) => reply("failed", &error.to_string()),
            Err(_) => reply("failed", "Compiler worker stopped unexpectedly"),
        }
    })
}

fn reply(state: &str, text: &str) -> String {
    serde_json::json!({ "state": state, "text": text }).to_string()
}
