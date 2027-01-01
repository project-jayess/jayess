use super::{rino_exports::InlineAssets, rino_files::{import_path, invalid}, rino_markdown, rino_module_urls, rino_regex::Regex, rino_tags};
use std::{collections::{BTreeMap, BTreeSet}, fs, io, path::Path, sync::LazyLock};

static ELEMENT: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^[a-zA-Z][a-zA-Z0-9-]*$").unwrap());

pub(super) fn page(root: &Path, filename: &Path, key: &str, exports: &mut InlineAssets, modules: &mut BTreeSet<String>) -> io::Result<String> {
    render(root, &fs::read_to_string(filename)?, &mut Vec::new(), exports, key, modules)
        .map_err(|error| invalid(format!("{}: {error}", filename.display())))
}

fn render(
    root: &Path, source: &str, stack: &mut Vec<std::path::PathBuf>, exports: &mut InlineAssets,
    page: &str, modules: &mut BTreeSet<String>,
) -> io::Result<String> {
    let mut result = String::new();
    let mut cursor = 0;
    while let Some(tag) = rino_tags::next(source, cursor).map_err(invalid)? {
        result.push_str(&source[cursor..tag.start]);
        cursor = tag.end;
        let kind = tag.kind;
        let attributes = tag.attributes;
        let body = tag.body;
        let get = |name: &str| attributes.get(name).copied().flatten();
        if let Some(name) = get("rino-export") {
            exports.record(&kind, name, get("rino-type").or_else(|| get("type")), body)?;
        } else if kind == "component" {
            let path = import_path(&root.join("components"), get("rino-import").ok_or_else(|| invalid("component requires rino-import"))?, "html")?;
            if stack.len() >= 64 || stack.contains(&path) {
                return Err(invalid(format!("recursive component import: {}", path.display())));
            }
            stack.push(path.clone());
            let contents = render(root, &fs::read_to_string(path)?, stack, exports, page, modules)?;
            stack.pop();
            wrap(&mut result, &attributes, &contents, None)?;
        } else if let Some(language) = get("rino-type") {
            if kind == "script" && matches!(language.trim().to_ascii_lowercase().as_str(),
                "js" | "jayess" | "javascript" | "ts" | "typescript") {
                continue;
            }
            if kind != "script" || !matches!(language.to_ascii_lowercase().as_str(), "md" | "markdown") {
                return Err(invalid(format!("unsupported Rino template language: {language}")));
            }
            let markdown = match get("rino-import") {
                Some(path) => fs::read_to_string(import_path(&root.join("mds"), path, "md")?)?,
                None => body.to_owned(),
            };
            let mut contents = String::new();
            rino_markdown::html::push_html(&mut contents, rino_markdown::Parser::new_ext(&markdown, rino_markdown::Options::ENABLE_TABLES));
            wrap(&mut result, &attributes, &contents, Some("div"))?;
        } else {
            if kind == "script" && get("type").is_some_and(|value| value.trim().eq_ignore_ascii_case("module")) {
                if let Some(url) = get("src") { rino_module_urls::record(page, url, modules)?; }
            }
            result.push_str(&source[tag.start..cursor]);
        }
    }
    result.push_str(&source[cursor..]);
    Ok(result)
}

fn wrap(output: &mut String, attributes: &BTreeMap<String, Option<&str>>, body: &str, default: Option<&str>) -> io::Result<()> {
    let Some(tag) = attributes.get("rino-tag").copied().flatten().or(default) else {
        output.push_str(body);
        return Ok(());
    };
    if !ELEMENT.is_match(tag) { return Err(invalid(format!("invalid rino-tag: {tag}"))); }
    output.push('<');
    output.push_str(tag);
    for (key, value) in attributes {
        if key.starts_with("rino-") { continue; }
        output.push(' ');
        output.push_str(key);
        if let Some(value) = value {
            output.push_str("=\"");
            output.push_str(&value.replace('"', "&quot;").replace('<', "&lt;").replace('>', "&gt;"));
            output.push('"');
        }
    }
    output.push('>');
    output.push_str(body);
    output.push_str("</");
    output.push_str(tag);
    output.push('>');
    Ok(())
}
