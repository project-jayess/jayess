use std::{
    env, fs, io,
    path::{Path, PathBuf},
};

fn entries(dir: &Path) -> io::Result<Vec<PathBuf>> {
    let mut paths = fs::read_dir(dir)?
        .map(|entry| entry.map(|entry| entry.path()))
        .collect::<io::Result<Vec<_>>>()?;
    paths.sort();
    Ok(paths)
}

fn embed_files(root: &Path, dir: &Path, output: &mut String) -> io::Result<()> {
    for path in entries(dir)? {
        let kind = fs::symlink_metadata(&path)?.file_type();
        let relative = path
            .strip_prefix(root)
            .unwrap()
            .to_str()
            .unwrap()
            .replace('\\', "/");
        if kind.is_dir() {
            if matches!(relative.as_str(), "www" | "rino/www") && root.join("rino/rino-config.js").is_file() {
                continue;
            }
            if !matches!(
                path.file_name().and_then(|name| name.to_str()),
                Some(".git" | "node_modules" | "build" | "build-rust" | "dist" | "out" | "target" | "temp")
            ) {
                embed_files(root, &path, output)?;
            }
        } else if kind.is_file() {
            let source = fs::read_to_string(&path)?;
            output.push_str(&format!("({relative:?}, {source:?}),\n"));
        } else {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                format!("Unsupported boilerplate file {}", path.display()),
            ));
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let root = Path::new("../../../boilerplates");
    println!("cargo:rerun-if-changed={}", root.display());
    let mut output = String::from("const TEMPLATES: &[Template] = &[\n");
    for path in entries(root)? {
        if !fs::symlink_metadata(&path)?.is_dir() || !path.join("package.json").is_file() {
            continue;
        }
        let name = path.file_name().unwrap().to_str().unwrap();
        output.push_str(&format!("({name:?}, &[\n"));
        embed_files(&path, &path, &mut output)?;
        output.push_str("]),\n");
    }
    output.push_str("];\n");
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("templates.rs"),
        output,
    )
}
