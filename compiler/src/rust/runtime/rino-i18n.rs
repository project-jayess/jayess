use super::{rino_files::invalid, rino_json::Value, rino_regex::Regex};
use std::{fs, io, path::Path, sync::LazyLock};

static TAG: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(?s)(\\)?<lang>([^<>]+?)(\\)?</lang>").unwrap());
static PART: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"([^.\[\]]+)|\[([0-9]+)\]").unwrap());

pub(super) fn translations(root: &Path, locale: &str, page: &str) -> io::Result<Value> {
    let file = root.join("i18n").join(locale).join(page).with_extension("json");
    let source = match fs::read_to_string(&file) {
        Ok(source) => source,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Value::Null),
        Err(error) => return Err(error),
    };
    super::rino_json::from_str(&source).map_err(|error| invalid(format!("{}: {error}", file.display())))
}

pub(super) fn value<'a>(values: &'a Value, key: &str) -> Option<&'a Value> {
    let mut value = values;
    for part in PART.captures_iter(key) {
        value = if let Some(name) = part.get(1) {
            if value.is_array() { value.get(name.as_str().parse::<usize>().ok()?)? }
            else { value.get(name.as_str())? }
        } else {
            value.get(part[2].parse::<usize>().ok()?)?
        };
    }
    if value.is_null() { None } else { Some(value) }
}

pub(super) fn render(html: &str, default: &Value, locale: &Value) -> String {
    TAG.replace_all(html, |tag: &super::rino_regex::Captures<'_>| {
        let key = tag[2].trim();
        if tag.get(1).is_some() || tag.get(3).is_some() {
            return format!("<lang>{key}</lang>");
        }
        match value(locale, key).or_else(|| value(default, key)) {
            Some(Value::String(text)) => text.clone(),
            Some(value @ (Value::Number(_) | Value::Bool(_))) => value.to_string(),
            _ => tag[0].to_owned(),
        }
    }).into_owned()
}
