use super::{
    rino_files::{Snapshot, insert, invalid, relative_key, script_files},
    rino_inline_modules::{InlineModules, resolver_path},
    rino_rolldown::{Bundler, BundlerOptions, CodeSplittingMode, InputItem, OutputFormat, Platform, ResolveOptions, plugin::Plugin},
    rino_tokio,
};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs, io,
    path::{Path, PathBuf},
};

pub(super) fn bundle(
    root: &Path, modules: &BTreeSet<String>, inline: BTreeMap<String, (String, bool)>, output: &mut Snapshot,
) -> io::Result<Vec<PathBuf>> {
    let directory = root.join("scripts/export");
    let mut entries = BTreeMap::new();
    for file in script_files(&directory)? {
        let name = relative_key(&directory, &file)?;
        if name.ends_with(".d.ts") || name.ends_with(".d.mts") { continue; }
        let Some((stem, extension)) = name.rsplit_once('.') else { continue; };
        let output_name = match extension {
            "ts" => format!("scripts/{stem}.js"),
            "mts" => format!("scripts/{stem}.mjs"),
            "js" | "mjs" => format!("scripts/{name}"),
            _ => continue,
        };
        if entries.insert(output_name.clone(), format!("scripts/export/{name}")).is_some() {
            return Err(invalid(format!("duplicate frontend script output: {output_name}")));
        }
    }
    let mut virtual_sources = BTreeMap::new();
    for (name, (inline_code, typescript)) in inline {
        let file = name.strip_prefix("scripts/").unwrap();
        if let Some(entry) = entries.get(&name) {
            let original = fs::read_to_string(root.join(entry))?;
            let typescript = typescript || entry.ends_with(".ts") || entry.ends_with(".mts");
            virtual_sources.insert(entry.clone(), (format!("{original}\n;\n{inline_code}"), typescript));
        } else {
            let entry = format!("scripts/export/{file}");
            virtual_sources.insert(entry.clone(), (inline_code, typescript));
            entries.insert(name, entry);
        }
    }
    for name in modules {
        if !entries.contains_key(name) && !output.contains_key(name) {
            return Err(invalid(format!("cannot find the frontend module {name} in scripts/export or public")));
        }
    }
    if entries.is_empty() { return Ok(Vec::new()); }
    let inline = Plugin::new_shared(InlineModules::new(root, virtual_sources));
    let runtime = rino_tokio::runtime::Builder::new_current_thread().enable_all().build()?;
    let mut watched = BTreeSet::new();
    let mut esm = BTreeMap::new();
    for (name, entry) in entries {
        if modules.contains(&name) || name.ends_with(".mjs") {
            esm.insert(name, entry);
        } else {
            let stem = Path::new(&name).file_stem().unwrap().to_string_lossy();
            let mut global: String = stem.chars().map(|ch| {
                if ch.is_ascii_alphanumeric() || matches!(ch, '_' | '$') { ch } else { '_' }
            }).collect();
            if !global.starts_with(|ch: char| ch.is_ascii_alphabetic() || matches!(ch, '_' | '$')) {
                global.insert_str(0, "jsbundle_");
            }
            let classic = BTreeMap::from([(name, entry)]);
            watched.extend(runtime.block_on(generate(root, &classic, inline.clone(), Some(global), output))?);
        }
    }
    if !esm.is_empty() {
        watched.extend(runtime.block_on(generate(root, &esm, inline, None, output))?);
    }
    Ok(watched.into_iter().collect())
}

async fn generate(
    root: &Path,
    entries: &BTreeMap<String, String>,
    inline: std::sync::Arc<super::rino_rolldown::plugin::Pluginable>,
    global: Option<String>,
    output: &mut Snapshot,
) -> io::Result<Vec<PathBuf>> {
    let input = entries.iter().map(|(name, entry)| InputItem {
        name: Some(name.clone()), import: format!("./{entry}"),
    }).collect();
    let classic = global.is_some();
    let mut bundler = Bundler::with_plugins(BundlerOptions {
        cwd: Some(resolver_path(root)),
        input: Some(input),
        platform: Some(Platform::Browser),
        format: Some(if classic { OutputFormat::Iife } else { OutputFormat::Esm }),
        name: global,
        code_splitting: classic.then_some(CodeSplittingMode::Bool(false)),
        resolve: Some(ResolveOptions { yarn_pnp: Some(false), ..Default::default() }),
        entry_filenames: Some("[name]".to_owned().into()),
        chunk_filenames: Some("scripts/_rino/[name]-[hash].js".to_owned().into()),
        asset_filenames: Some("scripts/_rino/[name]-[hash][extname]".to_owned().into()),
        ..Default::default()
    }, vec![inline]).map_err(|error| invalid(error.to_string()))?;
    let result = bundler.generate().await.map_err(|error| invalid(error.to_string()))?;
    for warning in &result.warnings {
        if warning.kind().to_string() == "UNRESOLVED_IMPORT" {
            return Err(invalid(warning.to_string()));
        }
    }
    let generated: BTreeSet<_> = result.assets.iter().map(|asset| asset.filename()).collect();
    for entry in entries.keys() {
        if !generated.contains(entry.as_str()) {
            return Err(invalid(format!("frontend bundler did not emit {entry}")));
        }
    }
    for asset in &result.assets {
        let name = relative_key(Path::new(""), Path::new(asset.filename()))?;
        if name.ends_with(".css") {
            return Err(invalid("Link frontend stylesheets from HTML instead of importing CSS from JavaScript"));
        }
        if !entries.contains_key(&name) && !name.starts_with("scripts/_rino/") {
            return Err(invalid(format!("unexpected frontend bundle output: {name}")));
        }
        insert(output, name, asset.content_as_bytes().to_vec())?;
    }
    let watched = bundler.watch_files().files().iter()
        .map(|path| PathBuf::from(path.as_str()))
        .filter(|path| path.is_absolute())
        .collect::<Vec<_>>();
    Ok(watched)
}
