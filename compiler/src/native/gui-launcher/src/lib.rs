mod build_worker;

pub use build_worker::{gui_build_start, gui_build_status};

#[cfg(windows)]
const SHELL_DIRECTORY: &str = "JAYESS_GUI_SHELL_DIRECTORY";

#[cfg(windows)]
fn launch() -> std::io::Result<i32> {
    use std::{env, process::Command};

    let executable = env::current_exe()?;
    let desktop = executable.with_file_name("runtime").join("jayess-desktop.exe");
    let mut command = Command::new(desktop);
    let arguments: Vec<_> = env::args_os().skip(1).collect();
    if !arguments.is_empty() {
        command.args(arguments).env(SHELL_DIRECTORY, env::current_dir()?);
    }
    Ok(command.status()?.code().unwrap_or(1))
}

#[cfg(windows)]
pub fn launch_windows_gui() -> i32 {
    launch().unwrap_or_else(|error| {
        eprintln!("jayess: could not launch the desktop compiler: {error}");
        1
    })
}

#[cfg(windows)]
pub fn restore_shell_directory() -> String {
    use std::env;

    // CEF sets the browser process's working directory to its executable directory.
    let Some(directory) = env::var_os(SHELL_DIRECTORY) else { return String::new() };
    env::remove_var(SHELL_DIRECTORY);
    env::set_current_dir(directory)
        .err()
        .map_or_else(String::new, |error| format!("could not restore the shell directory: {error}"))
}

#[cfg(not(windows))]
pub fn restore_shell_directory() -> String {
    String::new()
}
