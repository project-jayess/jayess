import { iconResourceSource } from "./application-icon-resource.js";
import { iconDirectorySource } from "./application-icon-directory.js";
import { iconCoffSource } from "./application-icon-coff.js";
import { iconBootstrapSource } from "./application-icon-bootstrap.js";

function linker(cef) {
  return `
#[path = "jayess_icon_resource.rs"]
pub mod resource;
#[path = "jayess_icon_directory.rs"]
mod directory;
#[path = "jayess_icon_coff.rs"]
mod coff;
${cef ? `#[path = "jayess_icon_bootstrap.rs"]
pub mod bootstrap;` : ""}

pub fn link(entries: &[resource::Entry<'_>]) {
    let out_dir = std::env::var_os("OUT_DIR").expect("Cargo must set OUT_DIR");
    let stem = if entries.iter().any(|entry| entry.kind == resource::RT_ICON) { "jayess_app_icon" } else { "jayess_windows" };
    let (extension, bytes) = match std::env::var("CARGO_CFG_TARGET_ENV").as_deref() {
        Ok("msvc") => ("res", resource::encode(entries)),
        Ok("gnu") => {
            let arch = std::env::var("CARGO_CFG_TARGET_ARCH").expect("Cargo must set the target architecture");
            let object = coff::encode(entries, &arch)
                .unwrap_or_else(|error| panic!("Cannot encode Windows resources: {error}"));
            ("o", object)
        }
        _ => panic!("Unsupported Windows toolchain for executable resources"),
    };
    let output = std::path::Path::new(&out_dir).join(format!("{stem}.{extension}"));
    std::fs::write(&output, bytes).expect("Cannot write Windows executable resources");
    println!("cargo:rustc-link-arg-bins={}", output.display());
}
`;
}

export function windowsResourceBuildSources(cef) {
  return [
    { filename: "jayess_windows_resources.rs", source: linker(cef) },
    { filename: "jayess_icon_resource.rs", source: iconResourceSource() },
    { filename: "jayess_icon_directory.rs", source: iconDirectorySource() },
    { filename: "jayess_icon_coff.rs", source: iconCoffSource() },
  ];
}

export const windowsBootstrapBuildSource = { filename: "jayess_icon_bootstrap.rs", source: iconBootstrapSource };
