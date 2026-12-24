type Template = (&'static str, &'static [(&'static str, &'static str)]);
include!(concat!(env!("OUT_DIR"), "/templates.rs"));

fn files(template: &str) -> &'static [(&'static str, &'static str)] {
    TEMPLATES
        .iter()
        .find(|(name, _)| *name == template)
        .map_or(&[], |(_, files)| *files)
}

pub fn boilerplate_names() -> String {
    TEMPLATES
        .iter()
        .map(|(name, _)| *name)
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn boilerplate_paths(template: &str) -> String {
    files(template)
        .iter()
        .map(|(path, _)| *path)
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn boilerplate_text(template: &str, path: &str) -> String {
    files(template)
        .iter()
        .find(|(name, _)| *name == path)
        .map_or(String::new(), |(_, text)| (*text).to_owned())
}
