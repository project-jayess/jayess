use serde_json::Value;
use std::{fs, path::Path};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let manifest_path = Path::new("../../../../package.json");
    println!("cargo:rerun-if-changed={}", manifest_path.display());
    let manifest: Value = serde_json::from_slice(&fs::read(manifest_path)?)?;
    let version = manifest["version"]
        .as_str()
        .filter(|version| {
            version.as_bytes().first().is_some_and(u8::is_ascii_digit)
                && version
                    .bytes()
                    .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'-' | b'+'))
        })
        .ok_or("Invalid compiler version in the root package.json")?;
    println!("cargo:rustc-env=JAYESS_COMPILER_VERSION={version}");
    Ok(())
}
