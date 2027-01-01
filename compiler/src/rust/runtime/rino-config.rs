use super::{rino_files::invalid, rino_json::Value};
use std::{collections::BTreeSet, fs, io, path::{Path, PathBuf}};

pub(super) const CONFIG: &str = "rino-config.js";

#[derive(Default)]
pub(super) struct Config(Value);

impl Config {
    pub(super) fn load(root: &Path) -> io::Result<Self> {
        let source = match fs::read_to_string(root.join(CONFIG)) {
            Ok(source) => source,
            Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Self::default()),
            Err(error) => return Err(error),
        };
        let source = source.trim().trim_start_matches('\u{feff}');
        let source = source.strip_prefix("export default")
            .ok_or_else(|| invalid("rino-config.js must export a static object as its default"))?;
        let value: Value = super::rino_json5::from_str(source.trim().trim_end_matches(';'))
            .map_err(|error| invalid(format!("{CONFIG}: {error}")))?;
        if !value.is_object() { return Err(invalid("rino-config.js must export an object")); }
        Ok(Self(value))
    }

    pub(super) fn destination(&self, root: &Path, directory: Option<&str>) -> PathBuf {
        directory.map(PathBuf::from).unwrap_or_else(||
            root.join(self.0["dist"].as_str().unwrap_or("dist")))
    }

    pub(super) fn port(&self) -> io::Result<u16> {
        let value = &self.0["port"];
        if value.is_null() { return Ok(3000); }
        value.as_u64().and_then(|port| u16::try_from(port).ok())
            .ok_or_else(|| invalid("rino-config.js port must be an integer from 0 to 65535"))
    }

    pub(super) fn locales(&self) -> io::Result<(&str, BTreeSet<&str>)> {
        let settings = &self.0["i18n"];
        let default = settings["defaultLocale"].as_str().unwrap_or("en");
        let locales = match settings["locales"].as_array() {
            Some(list) => list.iter().map(|locale| locale.as_str()
                .ok_or_else(|| invalid("i18n.locales must contain strings"))).collect::<io::Result<BTreeSet<_>>>()?,
            None => BTreeSet::from([default]),
        };
        if !locales.contains(default) { return Err(invalid("i18n.locales must include i18n.defaultLocale")); }
        if locales.iter().any(|locale| locale.is_empty() || !locale.chars().all(|ch| ch.is_ascii_alphanumeric() || ch == '-')) {
            return Err(invalid("Rino locale names may contain letters, digits, and hyphens"));
        }
        Ok((default, locales))
    }

    pub(super) fn url(&self) -> Option<&str> {
        self.0["site"]["url"].as_str().map(|url| url.trim_end_matches('/'))
    }

    pub(super) fn extra_urls(&self) -> impl Iterator<Item = &str> {
        self.0["sitemap"].as_array().into_iter().flatten().filter_map(Value::as_str)
    }
}
