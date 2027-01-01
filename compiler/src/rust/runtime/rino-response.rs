use super::{mime_lookup_path, rino_files::{invalid, Snapshot}, rino_json};
use std::{io, path::Path};

const RELOAD: &str = "_jayess_rino_reload";

pub(crate) struct SiteResponse {
    pub status: u16,
    pub mime: &'static str,
    pub body: Vec<u8>,
}

impl SiteResponse {
    pub(crate) fn text(status: u16, message: &str) -> Self {
        Self { status, mime: "text/plain; charset=utf-8", body: message.as_bytes().to_vec() }
    }
}

pub(super) fn lookup(target: &str, assets: &Snapshot, live: Option<(&str, u64)>) -> io::Result<Option<SiteResponse>> {
    let path = decode_path(target.split('?').next().unwrap_or(""))?;
    if let Some((_, revision)) = live {
        if path == RELOAD { return Ok(Some(SiteResponse::text(200, &revision.to_string()))); }
    }
    let clean = path.trim_end_matches('/');
    let candidates = if clean.is_empty() {
        vec!["index.html".to_owned()]
    } else if path.ends_with('/') {
        vec![format!("{clean}/index.html")]
    } else if Path::new(clean).extension().is_some() {
        vec![clean.to_owned()]
    } else {
        vec![clean.to_owned(), format!("{clean}.html"), format!("{clean}/index.html")]
    };
    for name in candidates {
        if let Some(bytes) = assets.get(&name) {
            let mime = match mime_lookup_path(&name) {
                "text/html" => "text/html; charset=utf-8",
                _ if name.ends_with(".xml") => "application/xml; charset=utf-8",
                mime => mime,
            };
            let body = match live {
                Some((base, revision)) if mime.starts_with("text/html") => live_html(bytes, base, revision),
                _ => bytes.clone(),
            };
            return Ok(Some(SiteResponse { status: 200, mime, body }));
        }
    }
    Ok(None)
}

fn live_html(bytes: &[u8], base: &str, revision: u64) -> Vec<u8> {
    let html = String::from_utf8_lossy(bytes);
    let path = format!("{}/{RELOAD}", base.trim_end_matches('/'));
    let route = rino_json::Value::String(path).to_string().replace('<', "\\u003c");
    let script = format!(
        "<script>(()=>{{let n={revision};setInterval(async()=>{{try{{const r=await fetch(location.origin+{route},{{cache:'no-store'}});if(r.ok&&Number(await r.text())!==n)location.reload()}}catch{{}}}},700)}})()</script>"
    );
    let at = html.rfind("</body>").unwrap_or(html.len());
    format!("{}{script}{}", &html[..at], &html[at..]).into_bytes()
}

fn decode_path(url: &str) -> io::Result<String> {
    let mut input = url.strip_prefix('/').ok_or_else(|| invalid("expected an absolute URL path"))?.bytes();
    let mut decoded = Vec::new();
    while let Some(byte) = input.next() {
        if byte != b'%' { decoded.push(byte); continue; }
        let mut digit = || input.next().and_then(|b| char::from(b).to_digit(16)).map(|n| n as u8);
        let (Some(high), Some(low)) = (digit(), digit()) else { return Err(invalid("invalid URL escape")); };
        decoded.push(high * 16 + low);
    }
    let path = String::from_utf8(decoded).map_err(|_| invalid("path must be UTF-8"))?;
    if path.contains('\\') || path.chars().any(char::is_control) || path.split('/').any(|part| matches!(part, "." | "..")) {
        return Err(invalid("invalid URL path"));
    }
    Ok(path)
}
