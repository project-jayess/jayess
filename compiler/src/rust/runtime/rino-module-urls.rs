use super::rino_files::invalid;
use std::{collections::BTreeSet, io};

pub(super) fn record(page: &str, url: &str, entries: &mut BTreeSet<String>) -> io::Result<()> {
    if let Some(path) = script_path(page, url)? {
        entries.insert(path);
    }
    Ok(())
}

fn script_path(page: &str, url: &str) -> io::Result<Option<String>> {
    let path = url.trim().split(['#', '?']).next().unwrap_or("");
    if path.is_empty() || path.starts_with("//") || path.contains(':') {
        return Ok(None);
    }

    let base = page.rsplit_once('/').map_or("", |(base, _)| base);
    let mut parts = if path.starts_with('/') || base.is_empty() {
        Vec::new()
    } else {
        base.split('/').map(str::to_owned).collect::<Vec<_>>()
    };
    for part in path.split('/').filter(|part| !part.is_empty()) {
        let part = decode(part)?;
        match part.as_str() {
            "." => {}
            ".." => { parts.pop(); }
            _ => parts.push(part),
        }
    }
    if parts.first().is_none_or(|part| part != "scripts") { return Ok(None); }
    if parts.iter().any(|part| part.eq_ignore_ascii_case("node_modules")) {
        return Err(invalid("Load installed packages from a module under scripts/, using JavaScript import"));
    }
    let path = parts.join("/");
    if !path.ends_with(".js") && !path.ends_with(".mjs") {
        return Err(invalid(format!("frontend module entry must be a .js or .mjs file: {path}")));
    }
    Ok(Some(path))
}

fn decode(part: &str) -> io::Result<String> {
    let mut bytes = part.bytes();
    let mut decoded = Vec::new();
    while let Some(byte) = bytes.next() {
        if byte != b'%' { decoded.push(byte); continue; }
        let mut digit = || bytes.next().and_then(|value| char::from(value).to_digit(16)).map(|value| value as u8);
        let (Some(high), Some(low)) = (digit(), digit()) else { return Err(invalid("invalid module URL escape")); };
        decoded.push(high * 16 + low);
    }
    let part = String::from_utf8(decoded).map_err(|_| invalid("module URLs must be UTF-8"))?;
    if part.contains(['/', '\\', ':']) || part.chars().any(char::is_control) {
        return Err(invalid("invalid frontend module URL"));
    }
    Ok(part)
}
