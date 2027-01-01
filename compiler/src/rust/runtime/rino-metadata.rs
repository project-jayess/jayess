use super::{
    rino_config::Config,
    rino_files::{Snapshot, insert},
};
use std::{collections::BTreeSet, io};

pub(super) fn write_sitemap(output: &mut Snapshot, base: &str, config: &Config, site: &Snapshot) -> io::Result<()> {
    let mut urls = BTreeSet::new();
    for key in site.keys().filter(|key| key.ends_with(".html")) {
        let route = if key == "index.html" { "" } else { key.strip_suffix("/index.html").unwrap_or(key) };
        urls.insert(format!("{base}/{}", encode(route)));
    }
    urls.extend(config.extra_urls().map(|url| {
        if url.starts_with('/') { format!("{base}{url}") } else { url.to_owned() }
    }));
    let mut xml = String::from("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
    for url in urls {
        xml.push_str(&format!("<url><loc>{}</loc></url>\n", escape(&url)));
    }
    xml.push_str("</urlset>\n");
    insert(output, "sitemap.xml".to_owned(), xml.into_bytes())
}

fn escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
        .replace('"', "&quot;").replace('\'', "&apos;")
}

fn encode(path: &str) -> String {
    let mut encoded = String::new();
    for byte in path.bytes() {
        if byte.is_ascii_alphanumeric() || matches!(byte, b'/' | b'-' | b'.' | b'_' | b'~') {
            encoded.push(char::from(byte));
        } else {
            encoded.push_str(&format!("%{byte:02X}"));
        }
    }
    encoded
}
