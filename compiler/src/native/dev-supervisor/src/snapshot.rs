use std::{
    collections::hash_map::DefaultHasher,
    fs, hash::{Hash, Hasher}, io,
    path::{Component, Path, PathBuf},
};

const IGNORED: [&str; 9] = [".git", "node_modules", "target", "temp", "out", "dist", "rust", "build", ".jayess"];

pub fn dev_snapshot(root: &str, options: &str, scratch: &str) -> String {
    match snapshot(root, options, scratch) {
        Ok(value) => value,
        Err(error) => format!("\0{error}"),
    }
}

fn snapshot(root: &str, options: &str, scratch: &str) -> io::Result<String> {
    let root = fs::canonicalize(root)?;
    let scratch = fs::canonicalize(scratch)?;
    let settings: serde_json::Value = serde_json::from_str(options)?;
    let include = paths(&root, &settings["include"])?;
    let exclude = paths(&root, &settings["exclude"])?;
    let mut pending = vec![root];
    let mut files = Vec::new();
    while let Some(directory) = pending.pop() {
        if directory.starts_with(&scratch) || exclude.iter().any(|path| directory.starts_with(path)) { continue; }
        let included = include.is_empty() || include.iter().any(|path| directory.starts_with(path));
        if !included && !include.iter().any(|path| path.starts_with(&directory)) { continue; }
        for entry in fs::read_dir(directory)? {
            let entry = entry?;
            let kind = entry.file_type()?;
            if kind.is_dir() && !IGNORED.contains(&entry.file_name().to_string_lossy().as_ref()) {
                pending.push(entry.path());
            }
            if included && kind.is_file() {
                match entry.metadata() {
                    Ok(metadata) => files.push((entry.path(), metadata.len(), metadata.modified()?)),
                    Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                    Err(error) => return Err(error),
                }
            }
        }
    }
    files.sort();
    let mut hash = DefaultHasher::new();
    files.hash(&mut hash);
    Ok(hash.finish().to_string())
}

fn paths(root: &Path, values: &serde_json::Value) -> io::Result<Vec<PathBuf>> {
    let values = values.as_array().ok_or_else(|| io::Error::other("watch paths must be an array"))?;
    let mut result = Vec::new();
    for value in values {
        let name = value.as_str().filter(|name| !name.trim().is_empty())
            .ok_or_else(|| io::Error::other("watch paths must be nonempty strings"))?;
        let mut joined = root.to_owned();
        for part in Path::new(name).components() {
            match part {
                Component::Normal(name) => joined.push(name),
                Component::CurDir => {}
                Component::ParentDir if joined != root => { joined.pop(); }
                _ => return Err(io::Error::other(format!("watch path must be inside the project: {name}"))),
            }
        }
        result.push(joined);
    }
    Ok(result)
}
