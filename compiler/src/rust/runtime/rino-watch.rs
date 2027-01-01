use super::{rino_config::CONFIG, rino_files::{files, script_files, PACKAGE_FILES, SOURCES}};
use std::{collections::BTreeSet, fs, io, path::{Path, PathBuf}, time::SystemTime};

pub(super) type Stamp = Vec<(PathBuf, u64, SystemTime)>;

pub(super) fn stamp(root: &Path, dependencies: &[PathBuf]) -> io::Result<Stamp> {
    let mut paths = dependencies.iter().cloned().collect::<BTreeSet<_>>();
    paths.insert(root.join(CONFIG));
    for name in SOURCES {
        let directory = root.join(name);
        paths.extend(if name == "scripts" { script_files(&directory)? } else { files(&directory)? });
    }
    for parent in root.join("scripts").ancestors() {
        paths.extend(PACKAGE_FILES.iter().map(|name| parent.join(name)));
    }
    let mut result = Vec::new();
    for path in paths {
        match fs::metadata(&path) {
            Ok(metadata) => result.push((path, metadata.len(), metadata.modified()?)),
            Err(error) if error.kind() == io::ErrorKind::NotFound => {}
            Err(error) if error.kind() == io::ErrorKind::NotADirectory => {}
            Err(error) => return Err(error),
        }
    }
    Ok(result)
}
