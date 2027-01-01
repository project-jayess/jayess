use std::{
    cell::RefCell,
    io::{self, Write},
    process::{Command, Output, Stdio},
    thread::{self, JoinHandle},
};

thread_local! {
    static BUILD: RefCell<Option<JoinHandle<io::Result<Output>>>> = const { RefCell::new(None) };
}

pub fn gui_build_start(request: &str) -> String {
    BUILD.with(|build| {
        let mut build = build.borrow_mut();
        if build.is_some() { return "A compiler build is already active".into(); }
        let request = request.to_owned();
        match thread::Builder::new().spawn(move || run(&request)) {
            Ok(worker) => { *build = Some(worker); String::new() }
            Err(error) => error.to_string(),
        }
    })
}

fn run(request: &str) -> io::Result<Output> {
    let mut command = Command::new(std::env::current_exe()?);
    command.arg("--gui-build-worker")
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    super::gui_session::hide_console(&mut command);
    let mut worker = command.spawn()?;
    let sent = worker.stdin.take().unwrap().write_all(request.as_bytes());
    let output = worker.wait_with_output()?;
    sent?;
    Ok(output)
}

pub fn gui_build_status() -> String {
    BUILD.with(|build| {
        let mut build = build.borrow_mut();
        let Some(worker) = build.as_ref() else { return reply("idle", ""); };
        if !worker.is_finished() { return reply("running", ""); }
        match build.take().unwrap().join() {
            Ok(Ok(output)) if output.status.success() => reply("finished", String::from_utf8_lossy(&output.stdout).trim_end()),
            Ok(Ok(output)) => {
                let error = String::from_utf8_lossy(&output.stderr);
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
