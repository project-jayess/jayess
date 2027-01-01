use super::rino_rolldown::{ModuleType, plugin::{
    HookLoadArgs, HookLoadOutput, HookLoadReturn, HookResolveIdArgs, HookResolveIdOutput,
    HookResolveIdReturn, HookUsage, Plugin, PluginContext, SharedLoadPluginContext,
}};
use std::{borrow::Cow, collections::BTreeMap, path::{Component, Path, PathBuf}};

#[derive(Debug)]
pub(super) struct InlineModules {
    root: PathBuf,
    scripts: BTreeMap<PathBuf, (String, bool)>,
}

impl InlineModules {
    pub(super) fn new(root: &Path, scripts: BTreeMap<String, (String, bool)>) -> Self {
        let root = resolver_path(root);
        Self {
            scripts: scripts.into_iter().map(|(name, source)| (root.join(name), source)).collect(),
            root,
        }
    }
}

pub(super) fn resolver_path(path: &Path) -> PathBuf {
    if cfg!(windows) {
        let path = path.to_string_lossy();
        if let Some(path) = path.strip_prefix(r"\\?\UNC\") {
            return PathBuf::from(format!(r"\\{path}"));
        }
        if let Some(path) = path.strip_prefix(r"\\?\") {
            return PathBuf::from(path);
        }
    }
    path.to_owned()
}

impl Plugin for InlineModules {
    fn name(&self) -> Cow<'static, str> { "rino-inline-modules".into() }

    fn register_hook_usage(&self) -> HookUsage { HookUsage::ResolveId | HookUsage::Load }

    async fn resolve_id(&self, _context: &PluginContext, args: &HookResolveIdArgs<'_>) -> HookResolveIdReturn {
        if !args.specifier.starts_with("./") && !args.specifier.starts_with("../") {
            return Ok(None);
        }
        let base = args.importer.and_then(|id| Path::new(id).parent()).unwrap_or(&self.root);
        let base = resolver_path(base);
        let path = normalize(&base.join(args.specifier));
        Ok(self.scripts.contains_key(&path)
            .then(|| HookResolveIdOutput::from_id(path.to_string_lossy().into_owned())))
    }

    async fn load(&self, _context: SharedLoadPluginContext, args: &HookLoadArgs<'_>) -> HookLoadReturn {
        Ok(self.scripts.get(&resolver_path(Path::new(args.id))).map(|(source, typescript)| HookLoadOutput {
            code: source.as_str().into(),
            module_type: Some(if *typescript { ModuleType::Ts } else { ModuleType::Js }),
            ..Default::default()
        }))
    }
}

pub(super) fn normalize(path: &Path) -> PathBuf {
    let mut normalized = PathBuf::new();
    for part in path.components() {
        match part {
            Component::ParentDir => { normalized.pop(); }
            Component::CurDir => {}
            _ => normalized.push(part),
        }
    }
    normalized
}
