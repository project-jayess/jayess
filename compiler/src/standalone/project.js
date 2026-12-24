import { dirname, resolve } from "jayess:path";
import { realPathSync } from "jayess:fs";
import { parse } from "jayess:json";
import { fileGraph } from "./file-graph.js";
import { emit } from "./emitter.js";
import { writeProject } from "./project-output.js";
import { buildArtifact } from "./cargo-build.js";
import { loadProjectSettings, requestedPath } from "./project-settings.js";
import { desktopArtifact } from "./desktop-artifact.js";
import { nativeImports } from "./native-crates.js";
import { projectIcon, selectedIcon } from "./project-icon.js";
import { projectDirectory } from "./output-settings.js";
import { validateProjectAssets } from "./project-assets.js";
import { partialSourceCatalog } from "./partial-source-catalog.js";
import { hasCef } from "./webgui-members.js";
import { selectToolchain } from "./toolchain.js";

function generateProject(entryFilename, directory, options, requireBuildTarget) {
  const entry = realPathSync(entryFilename);
  const settings = loadProjectSettings(entry, options);
  const destination = projectDirectory(directory, settings.versionedOutputDir, settings.directoryVersion);
  const graph = fileGraph(entry, settings.filename, partialSourceCatalog(entry, settings.dirs));
  const toolchain = requireBuildTarget ? selectToolchain(requestedPath(options, "toolchain")) : "";
  const native = nativeImports(graph, entry, settings, requireBuildTarget ? resolve(destination) : "", toolchain);
  const program = emit(graph, native, settings.library, settings.consoleEnabled);
  validateProjectAssets(native.assets);
  if (requireBuildTarget && !program.executable && !settings.library.enabled) {
    throw "A top-level function main() is required";
  }
  const pkg = settings.projectPackage;
  const overrideIcon = requestedPath(options, "icon");
  var icon = { filename: "", extension: "" };
  if (program.executable) {
    icon = overrideIcon === "" ? projectIcon(pkg.manifest, pkg.settings, pkg.filename) : selectedIcon(overrideIcon);
  }
  const project = writeProject(program, destination, icon, native, settings.consoleEnabled);
  return { project, version: settings.version, outputName: settings.outputName, toolchain,
    icon: icon.filename !== "", appName: settings.appName, cef: hasCef(native) };
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = parse("{}")) {
  return generateProject(entryFilename, targetDirectory, options, false).project;
}

export function compileFile(entryFilename = "", targetDirectory = "", options = parse("{}")) {
  const generated = generateProject(entryFilename, targetDirectory, options, true);
  const project = generated.project;
  const root = dirname(project.manifestPath);
  const library = project.headerPath !== null;
  const built = buildArtifact(project, root, generated.version, generated.icon, library, generated.cef,
    generated.appName, generated.outputName, generated.toolchain);
  const desktop = library ? { bundlePath: null, desktopPath: null, iconPath: null }
    : desktopArtifact(root, built.path, built.iconDirectory, generated.appName);
  return { manifestPath: project.manifestPath, entryPath: project.entryPath, headerPath: project.headerPath,
    executablePath: library ? null : built.path, libraryPath: library ? built.path : null,
    bundlePath: built.bundlePath === "" ? desktop.bundlePath : built.bundlePath, desktopPath: desktop.desktopPath,
    iconPath: built.iconPath === "" ? desktop.iconPath : built.iconPath };
}
