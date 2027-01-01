export function windowsVersionSource(cef) {
  return `
use super::jayess_windows_resources as resources;

pub fn encode(name: &str, version: &str) -> Vec<u8> {
    let name = display_text(name);
    let version = display_text(if version.is_empty() { "0.0.0" } else { version });
    let mut parts = [0_u16; 4];
    let numbers = version.split(['-', '+']).next().unwrap_or("").split('.');
    for (part, text) in parts.iter_mut().zip(numbers) {
        *part = text.parse().unwrap_or_default();
    }
    let high = (u32::from(parts[0]) << 16) | u32::from(parts[1]);
    let low = (u32::from(parts[2]) << 16) | u32::from(parts[3]);
    let fixed: Vec<u8> = [0xFEEF04BD, 0x00010000, high, low, high, low, 0x3f, 0, 0x00040004, 1, 0, 0, 0]
        .into_iter().flat_map(u32::to_le_bytes).collect();

    let strings = [
        text_block("FileDescription", &name),
        text_block("ProductName", &name),
        text_block("FileVersion", &version),
        text_block("ProductVersion", &version),
    ].concat();
    let string_table = block("040904B0", 1, 0, &[], &strings);
    let string_info = block("StringFileInfo", 1, 0, &[], &string_table);
    let translation = block("Translation", 0, 4, &[0x09, 0x04, 0xb0, 0x04], &[]);
    let variable_info = block("VarFileInfo", 1, 0, &[], &translation);
    block("VS_VERSION_INFO", 0, fixed.len() as u16, &fixed, &[string_info, variable_info].concat())
}

fn display_text(value: &str) -> String {
    value.chars().filter(|character| !character.is_control()).take(512).collect()
}

fn wide(value: &str) -> Vec<u8> {
    value.encode_utf16().chain([0]).flat_map(u16::to_le_bytes).collect()
}

fn text_block(key: &str, value: &str) -> Vec<u8> {
    let bytes = wide(value);
    block(key, 1, (bytes.len() / 2) as u16, &bytes, &[])
}

fn block(key: &str, kind: u16, value_length: u16, value: &[u8], children: &[u8]) -> Vec<u8> {
    let mut bytes = Vec::new();
    for word in [0, value_length, kind] { bytes.extend_from_slice(&word.to_le_bytes()); }
    bytes.extend_from_slice(&wide(key));
    bytes.resize((bytes.len() + 3) & !3, 0);
    bytes.extend_from_slice(value);
    bytes.resize((bytes.len() + 3) & !3, 0);
    bytes.extend_from_slice(children);
    let length = bytes.len() as u16;
    bytes[..2].copy_from_slice(&length.to_le_bytes());
    bytes
}

pub fn link(version: &[u8]) {
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        resources::link(&[resources::resource::version_entry(version)]);
    }
}

${cef ? `pub fn update_bootstrap(launcher: &std::path::Path, version: &[u8]) {
    let resource = resources::resource::version_entry(version);
    resources::bootstrap::update(launcher, &[resource])
        .unwrap_or_else(|error| panic!("Cannot set CEF launcher version information: {error}"));
}` : ""}
`;
}
