use super::rino_files::{invalid, relative_key};
use std::{collections::BTreeMap, io, path::Path};

#[derive(Debug, Default)]
pub(super) struct InlineAssets(BTreeMap<String, InlineAsset>);

#[derive(Debug, Default)]
struct InlineAsset {
    typescript: bool,
    blocks: Vec<String>,
}

impl InlineAssets {
    pub(super) fn record(&mut self, kind: &str, name: &str, language: Option<&str>, body: &str) -> io::Result<()> {
        let name = name.trim_start_matches('/').trim_start_matches("./");
        let key = relative_key(Path::new(""), Path::new(name))?;
        let typescript = matches!(language, Some("ts" | "text/typescript")) || kind == "script" && key.ends_with(".ts");
        let output = match kind {
            "style" if key.ends_with(".css") => format!("styles/{key}"),
            "script" if key.ends_with(".ts") => format!("scripts/{}.js", key.strip_suffix(".ts").unwrap()),
            "script" if key.ends_with(".js") || key.ends_with(".mjs") => format!("scripts/{key}"),
            "style" => return Err(invalid("inline style export requires a .css filename")),
            "script" => return Err(invalid("inline script export requires a .js, .mjs, or .ts filename")),
            _ => return Err(invalid("rino-export is supported on style and script tags")),
        };
        let asset = self.0.entry(output).or_default();
        asset.typescript |= kind == "script" && typescript;
        if !asset.blocks.iter().any(|block| block == body) {
            asset.blocks.push(body.to_owned());
        }
        Ok(())
    }

    pub(super) fn into_sources(self) -> BTreeMap<String, (String, bool)> {
        self.0.into_iter().map(|(name, asset)| {
            let separator = if name.starts_with("scripts/") { "\n;\n" } else { "\n" };
            (name, (asset.blocks.join(separator), asset.typescript))
        }).collect()
    }
}
