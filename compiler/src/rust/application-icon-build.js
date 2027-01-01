import { iconCodecSource } from "./application-icon-codec.js";
import { iconImageSource } from "./application-icon-image.js";
import { desktopIconSource } from "./application-icon-desktop.js";

function linkSource(cef) {
  return `
use super::jayess_windows_resources::{self as windows, resource};

#[path = "jayess_icon_codec.rs"]
mod codec;
#[path = "jayess_icon_image.rs"]
mod image;
#[path = "jayess_icon_desktop.rs"]
mod desktop;
${cef ? `pub fn embed_bootstrap(path: &str, launcher: &std::path::Path) {
    let icon = codec::load(path).unwrap_or_else(|error| panic!("Cannot load application icon {path}: {error}"));
    let icon = resource::parse(&icon).unwrap_or_else(|error| panic!("Cannot parse application icon {path}: {error}"));
    let entries = resource::icon_entries(&icon, 32512, resource::ENGLISH_US);
    windows::bootstrap::update(launcher, &entries).unwrap_or_else(|error| panic!("Cannot update CEF launcher icon: {error}"));
}` : ""}

pub fn embed(path: &str, version: &[u8]) {
    println!("cargo:rerun-if-changed={path}");
    let out_dir = std::env::var_os("OUT_DIR").expect("Cargo must set OUT_DIR");
    let directory = std::path::Path::new(&out_dir);
    match std::env::var("CARGO_CFG_TARGET_OS").as_deref() {
        Ok("windows") => link_windows(path, version),
        Ok(os @ ("linux" | "macos")) => desktop::stage(path, os, directory)
            .unwrap_or_else(|error| panic!("Cannot generate application icon {path}: {error}")),
        _ => {}
    }
}

fn link_windows(path: &str, version: &[u8]) {
    let icon = codec::load(path).unwrap_or_else(|error| panic!("Cannot load application icon {path}: {error}"));
    let icon = resource::parse(&icon)
        .unwrap_or_else(|error| panic!("Cannot parse application icon {path}: {error}"));
    let mut entries = resource::icon_entries(&icon, 1, 0);
    if !version.is_empty() { entries.push(resource::version_entry(version)); }
    windows::link(&entries);
}
`;
}

export function iconBuildSources(ico, cef = false) {
  return [
    { filename: "jayess_icon_build.rs", source: linkSource(cef) },
    { filename: "jayess_icon_codec.rs", source: iconCodecSource(ico) },
    { filename: "jayess_icon_image.rs", source: iconImageSource() },
    { filename: "jayess_icon_desktop.rs", source: desktopIconSource() },
  ];
}
