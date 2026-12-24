use crate::toolchain_archive::Payload;
use std::{
    env, fs, io,
    path::{Path, PathBuf},
    process::Command,
};

fn executable(root: &Path, name: &str) -> PathBuf {
    root.join("bin")
        .join(format!("{name}{}", env::consts::EXE_SUFFIX))
}

fn validate(root: &Path) -> io::Result<()> {
    if !executable(root, "rustc").is_file() || !executable(root, "cargo").is_file() {
        return Err(io::Error::other(format!(
            "Rust toolchain at '{}' needs bin/cargo and bin/rustc",
            root.display()
        )));
    }
    Ok(())
}

fn cache_root() -> io::Result<PathBuf> {
    if let Some(path) = env::var_os("JAYESS_TOOLCHAIN_CACHE").filter(|path| !path.is_empty()) {
        return Ok(PathBuf::from(path));
    }
    let location = if cfg!(windows) {
        env::var_os("LOCALAPPDATA").map(PathBuf::from)
    } else {
        env::var_os("XDG_CACHE_HOME")
            .map(PathBuf::from)
            .or_else(|| {
                env::var_os("HOME").map(|home| {
                    PathBuf::from(home).join(if cfg!(target_os = "macos") {
                        "Library/Caches"
                    } else {
                        ".cache"
                    })
                })
            })
    };
    location
        .map(|path| path.join("jayess").join("toolchains"))
        .ok_or_else(|| io::Error::other("Set JAYESS_TOOLCHAIN_CACHE to a writable directory"))
}

pub(crate) fn select(requested: &str) -> io::Result<PathBuf> {
    if requested == "system" {
        return Ok(PathBuf::new());
    }
    if !requested.is_empty() && requested != "embedded" {
        let path = PathBuf::from(requested);
        validate(&path)?;
        return Ok(path);
    }
    let Some(payload) = Payload::open(&env::current_exe()?)? else {
        if requested == "embedded" {
            return Err(io::Error::other(
                "This development executable has no embedded Rust toolchain",
            ));
        }
        return Ok(PathBuf::new());
    };
    let cache = cache_root()?;
    fs::create_dir_all(&cache)?;
    let cache = cache.canonicalize()?;
    let installed = cache.join(&payload.key);
    if !installed.join(".complete").is_file() {
        let temporary = tempfile::tempdir_in(cache)?;
        payload.extract(temporary.path())?;
        validate(temporary.path())?;
        fs::write(temporary.path().join(".complete"), [])?;
        if let Err(error) = fs::rename(temporary.path(), &installed) {
            if !installed.join(".complete").is_file() {
                return Err(error);
            }
        }
    }
    validate(&installed)?;
    Ok(installed)
}

pub(crate) fn cargo(root: &str) -> Command {
    if root.is_empty() {
        return Command::new("cargo");
    }
    let root = Path::new(root);
    let mut command = Command::new(executable(root, "cargo"));
    command.env("RUSTC", executable(root, "rustc"));
    command
}
