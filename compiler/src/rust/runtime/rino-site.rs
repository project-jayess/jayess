use super::{
    rino_bundle::bundle, rino_config::Config, rino_exports::InlineAssets,
    rino_files::{files, insert, invalid, relative_key, Snapshot, SOURCES},
    rino_i18n, rino_json::Value, rino_metadata, rino_styles, rino_template,
};
use std::{collections::BTreeSet, fs, io::{self, Write}, path::{Path, PathBuf}};

pub(super) struct Site {
    pub assets: Snapshot,
    pub dependencies: Vec<PathBuf>,
}

pub(super) fn collect(root: &Path) -> io::Result<Site> {
    collect_configured(root, &Config::load(root)?)
}

fn collect_configured(root: &Path, config: &Config) -> io::Result<Site> {
    let (default, locales) = config.locales()?;
    let mut output = Snapshot::new();
    let mut modules = BTreeSet::new();
    let mut exports = InlineAssets::default();
    let pages = root.join("pages");
    for page in files(&pages)? {
        if page.extension().is_some_and(|extension| extension.eq_ignore_ascii_case("html")) {
            let key = relative_key(&pages, &page)?;
            let html = rino_template::page(root, &page, &key, &mut exports, &mut modules)?;
            let fallback = rino_i18n::translations(root, default, &key)?;
            for locale in &locales {
                let (name, translations) = if *locale == default {
                    (key.clone(), Value::Null)
                } else {
                    (format!("{locale}/{key}"), rino_i18n::translations(root, locale, &key)?)
                };
                let localized = rino_i18n::render(&html, &fallback, &translations);
                insert(&mut output, name, localized.into_bytes())?;
            }
        }
    }
    let public = root.join("public");
    for file in files(&public)? {
        insert(&mut output, relative_key(&public, &file)?, fs::read(&file)?)?;
    }
    let (scripts, styles) = exports.into_sources().into_iter().partition(|(name, _)| name.starts_with("scripts/"));
    rino_styles::build(root, styles, &mut output)?;
    let dependencies = bundle(root, &modules, scripts, &mut output)?;
    if let Some(url) = config.url() {
        let mut documents = Snapshot::new();
        rino_metadata::write_sitemap(&mut documents, url, config, &output)?;
        for (name, bytes) in documents { insert(&mut output, name, bytes)?; }
    }
    for key in output.keys() {
        for parent in Path::new(key).ancestors().skip(1) {
            if parent.as_os_str().is_empty() { break; }
            if output.contains_key(&relative_key(Path::new(""), parent)?) {
                return Err(invalid(format!("site file conflicts with a directory: {key}")));
            }
        }
    }
    if cfg!(windows) {
        let mut names = std::collections::BTreeSet::new();
        for key in output.keys() {
            if !names.insert(key.to_lowercase()) { return Err(invalid(format!("case-insensitive output conflict: {key}"))); }
        }
    }
    Ok(Site { assets: output, dependencies })
}

pub(crate) fn build(project: &str, directory: Option<&str>) -> io::Result<String> {
    let root = fs::canonicalize(project)?;
    let config = Config::load(&root)?;
    let directory = config.destination(&root, directory);
    let output = absolute_destination(&directory)?;
    if root.starts_with(&output) || SOURCES.iter().any(|name| output.starts_with(root.join(name))) {
        return Err(invalid("the output directory would overlap site sources"));
    }
    if output.exists() && fs::read_dir(&output)?.next().is_some() {
        return Err(invalid("the output directory must be empty"));
    }
    let snapshot = collect_configured(&root, &config)?;
    write(&output, snapshot.assets)?;
    Ok(output.to_string_lossy().into_owned())
}

fn write(output: &Path, assets: Snapshot) -> io::Result<()> {
    fs::create_dir_all(output)?;
    for (name, bytes) in assets {
        let path = output.join(name);
        fs::create_dir_all(path.parent().unwrap())?;
        fs::OpenOptions::new().write(true).create_new(true).open(path)?.write_all(&bytes)?;
    }
    Ok(())
}

fn absolute_destination(path: &Path) -> io::Result<PathBuf> {
    if path.as_os_str().is_empty() { return Err(invalid("an output directory is required")); }
    let absolute = std::path::absolute(path)?;
    if absolute.exists() { return absolute.canonicalize(); }
    let mut parent = absolute.as_path();
    let mut parts = Vec::new();
    while !parent.exists() {
        parts.push(parent.file_name().ok_or_else(|| invalid("invalid output directory"))?);
        parent = parent.parent().ok_or_else(|| invalid("invalid output directory"))?;
    }
    let mut destination = parent.canonicalize()?;
    for part in parts.into_iter().rev() {
        relative_key(Path::new(""), Path::new(part))?;
        destination.push(part);
    }
    Ok(destination)
}
