use super::{
    rino_css::{bundler::{Bundler, ResolveResult, SourceProvider}, stylesheet::MinifyOptions, printer::PrinterOptions},
    rino_files::{Snapshot, files, insert, invalid, relative_key},
    rino_inline_modules::normalize,
};
use std::{collections::{BTreeMap, BTreeSet}, fs, io, path::{Path, PathBuf}};

struct Styles {
    root: PathBuf,
    sources: BTreeMap<PathBuf, String>,
}

impl SourceProvider for Styles {
    type Error = io::Error;

    fn read<'a>(&'a self, file: &Path) -> io::Result<&'a str> {
        self.sources.get(file).map(String::as_str)
            .ok_or_else(|| invalid(format!("cannot find CSS source {}", file.display())))
    }

    fn resolve(&self, specifier: &str, source: &Path) -> io::Result<ResolveResult> {
        if specifier.starts_with("//") || specifier.contains(':') {
            return Ok(ResolveResult::External(specifier.to_owned()));
        }
        let directory = source.parent().unwrap_or(&self.root);
        let file = normalize(&directory.join(specifier));
        if !file.starts_with(&self.root) {
            return Err(invalid(format!("CSS import escapes styles/: {specifier}")));
        }
        Ok(ResolveResult::File(file))
    }
}

pub(super) fn build(root: &Path, inline: BTreeMap<String, (String, bool)>, output: &mut Snapshot) -> io::Result<()> {
    let directory = root.join("styles");
    let exports = directory.join("export");
    let mut styles = Styles { root: directory.clone(), sources: BTreeMap::new() };
    let mut entries = BTreeSet::new();
    for file in files(&directory)? {
        if !file.extension().is_some_and(|extension| extension == "css") { continue; }
        if file.starts_with(&exports) { entries.insert(file.clone()); }
        styles.sources.insert(file.clone(), fs::read_to_string(file)?);
    }
    for (name, (code, _)) in inline {
        let file = exports.join(name.strip_prefix("styles/").unwrap());
        let source = styles.sources.entry(file.clone()).or_default();
        source.push('\n');
        source.push_str(&code);
        entries.insert(file);
    }
    for file in entries {
        let mut bundler = Bundler::new(&styles, None, Default::default());
        let mut stylesheet = bundler.bundle(&file).map_err(|error| invalid(error.to_string()))?;
        stylesheet.minify(MinifyOptions::default()).map_err(|error| invalid(error.to_string()))?;
        let result = stylesheet.to_css(PrinterOptions { minify: true, ..Default::default() })
            .map_err(|error| invalid(error.to_string()))?;
        let key = format!("styles/{}", relative_key(&exports, &file)?);
        insert(output, key, result.code.into_bytes())?;
    }
    Ok(())
}
