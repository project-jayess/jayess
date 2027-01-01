import { dirname, resolve } from "jayess:path";
import { get, asString, kind, parse } from "jayess:json";
import { join } from "jayess:array";
import { artifactVersion } from "./artifact-version.js";
import { stringField } from "./json-fields.js";
import { libraryOptions } from "./library-options.js";
import { optionBoolean, optionText, optionValue } from "./compiler-options.js";
import { readProjectPackage } from "./project-package.js";
import { partialSourceRoots } from "./partial-source-roots.js";
import { checkedOutputName } from "./output-settings.js";
import { settingsForEntry } from "./project-step-settings.js";

function fail(filename, message) {
  throw join([filename, ": ", message], "");
}

function selectCargoManifest(settings, filename, requested) {
  if (requested !== "") { return resolve(requested); }
  const field = get(settings, "cargoManifest");
  if (field === null) { return ""; }
  const name = asString(field) ?? "";
  if (name === "") { fail(filename, "jayess.cargoManifest must be a path string"); }
  return resolve(dirname(filename), name);
}

export function requestedPath(options, name) {
  const field = get(options, name);
  if (field === null) { return ""; }
  const value = asString(field);
  if (value === null) { throw join([name, " must be a path string"], ""); }
  return value ?? "";
}

export function loadProjectSettings(entry, options, step = null) {
  const pkg = readProjectPackage(entry, requestedPath(options, "packageJson"));
  const settings = settingsForEntry(pkg, entry, step);
  const projectPackage = { filename: pkg.filename, manifest: pkg.manifest, settings };
  const packagePath = projectPackage.filename;
  const location = packagePath === "" ? entry : packagePath;
  const filename = optionText(optionValue(options, settings, "filename"), "filename", entry);
  const consoleEnabled = optionBoolean(optionValue(options, settings, "console"), "console", true);
  const library = libraryOptions(settings, options, location);
  const version = artifactVersion(projectPackage.manifest, optionValue(options, settings, "versionedArtifacts"), location);
  const versionedOutputDir = optionBoolean(optionValue(options, settings, "versionedOutputDir"), "versionedOutputDir", false);
  const directoryVersion = versionedOutputDir ? artifactVersion(projectPackage.manifest, null, location) : "";
  if (versionedOutputDir && directoryVersion === "") { fail(location, "Versioned output directories require a package version"); }
  const outputName = checkedOutputName(optionText(optionValue(options, settings, "outputName"), "outputName", ""));
  const directCrates = get(options, "rustCrates");
  const rustCrates = directCrates ?? get(settings, "rustCrates") ?? parse("{}");
  if (kind(rustCrates) !== "object") {
    fail(location, directCrates === null ? "jayess.rustCrates requires a settings object" : "rustCrates requires a settings object");
  }
  const crateDirectory = directCrates === null ? dirname(location) : resolve(".");
  return { projectPackage, filename, version, outputName, versionedOutputDir, directoryVersion,
    appName: stringField(projectPackage.manifest, "name") ?? "",
    rustCrates, crateDirectory, library, consoleEnabled, dirs: partialSourceRoots(options, projectPackage),
    cargoManifest: selectCargoManifest(settings, packagePath, requestedPath(options, "cargoManifest")) };
}
