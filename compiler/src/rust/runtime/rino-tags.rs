use super::rino_regex::Regex;
use std::{collections::BTreeMap, sync::LazyLock};

static TAG: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r#"(?is)<!--.*?-->|<(component|script|style)((?:\s+(?:"[^"]*"|'[^']*'|[^'">])*)?/?)>"#).unwrap()
});
static ATTRIBUTE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r#"(?is)([a-z][a-z0-9_:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?"#).unwrap()
});
static CLOSE: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(?i)</(component|script|style)\s*>").unwrap());

pub(super) struct Tag<'a> {
    pub start: usize,
    pub end: usize,
    pub kind: String,
    pub attributes: BTreeMap<String, Option<&'a str>>,
    pub body: &'a str,
}

pub(super) fn next(source: &str, cursor: usize) -> Result<Option<Tag<'_>>, String> {
    let Some(tag) = TAG.captures_at(source, cursor) else { return Ok(None); };
    let start = tag.get(0).unwrap();
    let Some(kind) = tag.get(1) else {
        return Ok(Some(Tag { start: start.start(), end: start.end(), kind: String::new(), attributes: BTreeMap::new(), body: "" }));
    };
    let kind = kind.as_str().to_ascii_lowercase();
    let raw = tag.get(2).unwrap().as_str();
    let self_closing = kind == "component" && raw.trim_end().ends_with('/');
    let raw = if self_closing { raw.trim_end().trim_end_matches('/') } else { raw };
    let attributes = ATTRIBUTE.captures_iter(raw).map(|attribute| {
        let value = (2..=4).find_map(|index| attribute.get(index)).map(|value| value.as_str());
        (attribute.get(1).unwrap().as_str().to_ascii_lowercase(), value)
    }).collect();
    let (end, body) = if self_closing {
        (start.end(), "")
    } else {
        let tail = &source[start.end()..];
        let close = CLOSE.captures_iter(tail).find(|tag| tag[1].eq_ignore_ascii_case(&kind))
            .and_then(|tag| tag.get(0)).ok_or_else(|| format!("missing </{kind}>"))?;
        (start.end() + close.end(), &tail[..close.start()])
    };
    Ok(Some(Tag { start: start.start(), end, kind, attributes, body }))
}

