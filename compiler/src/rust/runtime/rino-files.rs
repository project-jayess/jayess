use std::{
    collections::BTreeMap,
    fs, io,
    path::{Component, Path, PathBuf},
};

pub(super) type Snapshot = BTreeMap<String, Vec<u8>>;
pub(super) const SOURCES: [&str; 7] = ["pages", "components", "mds", "public", "scripts", "styles", "i18n"];

pub(super) fn invalid(message: impl Into<String>) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, message.into())
}

pub(super) fn files(root: &Path) -> io::Result<Vec<PathBuf>> {
    walk(root, false)
}

pub(super) fn script_files(root: &Path) -> io::Result<Vec<PathBuf>> {
    walk(root, true)
}

fn walk(root: &Path, scripts: bool) -> io::Result<Vec<PathBuf>> {
    if !root.exists() { return Ok(Vec::new()); }
    let mut paths = Vec::new();
    let mut pending = vec![root.to_owned()];
    while let Some(directory) = pending.pop() {
        if !fs::symlink_metadata(&directory)?.file_type().is_dir() {
            return Err(invalid(format!("expected a real directory: {}", directory.display())));
        }
        for entry in fs::read_dir(directory)? {
            let entry = entry?;
            if scripts && entry.file_name().to_str().is_some_and(package_manager_file) { continue; }
            let kind = entry.file_type()?;
            if kind.is_dir() { pending.push(entry.path()); }
            if kind.is_file() { paths.push(entry.path()); }
        }
    }
    paths.sort();
    Ok(paths)
}

pub(super) const PACKAGE_FILES: [&str; 11] = ["node_modules", ".yarn", "package.json", "package-lock.json",
    "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb", ".pnp.cjs", ".pnp.data.json"];

fn package_manager_file(name: &str) -> bool {
    PACKAGE_FILES.contains(&name) || matches!(name, ".pnp.loader.mjs" | ".npmrc" | ".yarnrc.yml")
}

pub(super) fn relative_key(root: &Path, path: &Path) -> io::Result<String> {
    let mut parts = Vec::new();
    for part in path.strip_prefix(root).map_err(|_| invalid("file escapes the site root"))?.components() {
        let Component::Normal(name) = part else { return Err(invalid("invalid site path")); };
        let name = name.to_str().ok_or_else(|| invalid("site paths must be UTF-8"))?;
        if name.contains(['/', '\\', ':']) || name.chars().any(char::is_control) {
            return Err(invalid(format!("invalid site path: {name}")));
        }
        if cfg!(windows) && (name.ends_with(['.', ' ']) || reserved_windows_name(name)) {
            return Err(invalid(format!("invalid Windows site path: {name}")));
        }
        parts.push(name);
    }
    Ok(parts.join("/"))
}

fn reserved_windows_name(name: &str) -> bool {
    let name = name.split('.').next().unwrap_or("").trim_end().to_ascii_uppercase();
    matches!(name.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || name.strip_prefix("COM").or_else(|| name.strip_prefix("LPT"))
            .is_some_and(|suffix| matches!(suffix, "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "¹" | "²" | "³"))
}

pub(super) fn import_path(root: &Path, name: &str, extension: &str) -> io::Result<PathBuf> {
    let mut file = root.to_owned();
    for part in name.trim_start_matches('/').split('/') {
        if part.is_empty() || part == "." || part == ".." || part.contains(['\\', ':']) {
            return Err(invalid(format!("invalid template path: {name}")));
        }
        file.push(part);
    }
    if file.extension().and_then(|ext| ext.to_str()) != Some(extension) {
        let mut filename = file.into_os_string();
        filename.push(format!(".{extension}"));
        file = filename.into();
    }
    let actual = file.canonicalize().map_err(|error| invalid(format!("{}: {error}", file.display())))?;
    let base = root.canonicalize()?;
    if !base.starts_with(root) || !actual.starts_with(base) || !actual.is_file() {
        return Err(invalid(format!("template escapes its source directory: {name}")));
    }
    Ok(actual)
}

pub(super) fn insert(output: &mut Snapshot, key: String, data: Vec<u8>) -> io::Result<()> {
    if key == "_jayess_rino_reload" { return Err(invalid("reserved Rino preview route")); }
    if let Some(previous) = output.get(&key) {
        if previous == &data { return Ok(()); }
        return Err(invalid(format!("conflicting generated output: {key}")));
    }
    output.insert(key, data);
    Ok(())
}

