import { createDirectoriesSync, listSync, lstatSync, realPathSync, writeNewTextSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { length } from "jayess:array";
import { desktop_sources } from "rust:jayess_desktop_sources";
import { projectManifest } from "./project-manifest.js";
import { writeProjectAssets } from "./project-assets.js";
import { hasCef } from "./webgui-members.js";
import { cefBundleSources } from "../rust/cef-build.js";
import { writeApplicationBuild } from "./application-build.js";
import { writeSharedLibraries } from "./shared-library-files.js";

export function prepareProjectDirectory(directory) {
  const requested = resolve(directory);
  const metadata = lstatSync(requested);
  if (metadata.exists && (!metadata.isDirectory || metadata.isSymbolicLink)) {
    throw "Compiler output must be a real directory";
  }
  createDirectoriesSync(requested);
  const root = realPathSync(requested);
  for (const existing of listSync(root)) { throw "Compiler output directory must be empty"; }
  return root;
}

export function writeProject(result, directory, icon, native, consoleEnabled, identity) {
  const root = prepareProjectDirectory(directory);
  const manifestPath = join(root, "Cargo.toml");
  const headerPath = result.header === "" ? null : join(root, "jayess.h");
  const sources = join(root, "src");
  const entryPath = join(sources, result.executable ? "main.rs" : "lib.rs");
  writeNewTextSync(manifestPath, projectManifest(icon.extension, native, headerPath !== null, identity.name !== ""));
  createDirectoriesSync(sources);
  if (lstatSync(sources).isSymbolicLink || dirname(realPathSync(sources)) !== root) {
    throw "Invalid generated source directory";
  }
  const cef = hasCef(native);
  if (cef) {
    for (const filename of cefBundleSources) {
      writeNewTextSync(join(sources, filename), desktop_sources(filename));
    }
  }
  writeApplicationBuild(sources, icon, cef, consoleEnabled, identity);
  writeProjectAssets(sources, native.assets);
  writeSharedLibraries(root, native.libraries);
  writeNewTextSync(entryPath, result.rust);
  if (headerPath !== null) { writeNewTextSync(headerPath, result.header); }
  return { manifestPath, entryPath, headerPath, sharedLibraries: length(native.libraries) !== 0 };
}
