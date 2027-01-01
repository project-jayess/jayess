import { dirname, resolve } from "jayess:path";
import { realPathSync } from "jayess:fs";
import { parse } from "jayess:json";
import { fileGraph } from "./file-graph.js";
import { emit } from "./emitter.js";
import { writeProject } from "./project-output.js";
import { buildArtifact } from "./cargo-build.js";
import { loadProjectSettings, requestedPath } from "./project-settings.js";
import { createBuildWorkspace } from "./build-workspace.js";
import { stageNative } from "./stage-native.js";
import { nativeImports } from "./native-crates.js";
import { projectIcon, selectedIcon } from "./project-icon.js";
import { projectDirectory, selectedOutputDirectory } from "./output-settings.js";
import { validateProjectAssets } from "./project-assets.js";
import { partialSourceCatalog } from "./partial-source-catalog.js";
import { hasCef } from "./webgui-members.js";
import { selectToolchain } from "./toolchain.js";
import { stringField } from "./json-fields.js";
import { trim } from "jayess:string";
import { length } from "jayess:array";

function windowsIdentity(program, settings, cef) {
  if (!program.executable) { return { name: "", version: "" }; }
  const manifest = settings.projectPackage.manifest;
  const name = trim(stringField(manifest, "productName") ?? "");
  const fallback = settings.appName !== "" ? settings.appName : settings.outputName;
  return { name: name !== "" ? name : fallback !== "" ? fallback : cef ? "jayess_program" : "",
    version: stringField(manifest, "version") ?? "" };
}

function projectToolchain(pkg, options) {
  const override = requestedPath(options, "toolchain");
  if (override !== "") { return selectToolchain(override); }
  const configured = requestedPath(pkg.settings, "toolchain");
  if (configured === "" || configured === "embedded" || configured === "system") { return selectToolchain(configured); }
  return selectToolchain(resolve(dirname(pkg.filename), configured));
}

function generateProject(entryFilename, directory, options, requireBuildTarget, step, workspace) {
  const entry = realPathSync(entryFilename);
  const settings = loadProjectSettings(entry, options, step);
  const pkg = settings.projectPackage;
  const output = selectedOutputDirectory(directory, pkg.filename, pkg.settings, requireBuildTarget ? "dist" : "build");
  const resultDirectory = projectDirectory(output, settings.versionedOutputDir, settings.directoryVersion);
  const destination = requireBuildTarget ? workspace === "" ? createBuildWorkspace(output) : workspace : resultDirectory;
  const graph = fileGraph(entry, settings.filename, partialSourceCatalog(entry, settings.dirs));
  const toolchain = requireBuildTarget ? projectToolchain(pkg, options) : "";
  const native = nativeImports(graph, entry, settings, requireBuildTarget ? resolve(destination) : "", toolchain);
  native.buildAssetDirectory = requestedPath(options, "buildAssetDirectory");
  native.buildAssetProject = requestedPath(options, "buildAssetProject");
  const program = emit(graph, native, settings.library, settings.consoleEnabled);
  validateProjectAssets(native.assets);
  if (length(native.libraries) !== 0 && (!program.executable || settings.library.enabled)) {
    throw "lib: imports require a Jayess executable";
  }
  if (requireBuildTarget && !program.executable && !settings.library.enabled) {
    throw "A top-level function main() is required";
  }
  const overrideIcon = requestedPath(options, "icon");
  var icon = { filename: "", extension: "" };
  if (program.executable) {
    icon = overrideIcon === "" ? projectIcon(pkg.manifest, pkg.settings, pkg.filename) : selectedIcon(overrideIcon);
  }
  const cef = hasCef(native);
  const project = writeProject(program, destination, icon, native, settings.consoleEnabled, windowsIdentity(program, settings, cef));
  return { project, resultDirectory, version: settings.version, outputName: settings.outputName, toolchain,
    icon: icon.filename !== "", appName: settings.appName, cef };
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = parse("{}"), step = null) {
  return generateProject(entryFilename, targetDirectory, options, false, step, "").project;
}

export function compileFile(entryFilename = "", targetDirectory = "", options = parse("{}"), developmentCache = "", step = null, workspace = "") {
  const generated = generateProject(entryFilename, targetDirectory, options, true, step, workspace);
  const project = generated.project;
  const root = dirname(project.manifestPath);
  const library = project.headerPath !== null;
  if (developmentCache !== "" && library) { throw "Development mode requires an executable project"; }
  const built = buildArtifact(project, root, generated.version, generated.icon, library, generated.cef,
    generated.appName, generated.outputName, generated.toolchain, developmentCache);
  const artifact = stageNative(project, built, generated.resultDirectory, root, generated.cef, generated.appName);
  return { manifestPath: project.manifestPath, entryPath: project.entryPath, headerPath: artifact.headerPath,
    executablePath: artifact.executablePath, libraryPath: artifact.libraryPath, bundlePath: artifact.bundlePath,
    desktopPath: artifact.desktopPath, iconPath: artifact.iconPath };
}
