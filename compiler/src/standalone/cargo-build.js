import { join as textJoin, mutable, push } from "jayess:array";
import { realPathSync, renameSync, statSync } from "jayess:fs";
import { asString, items, kind, parse, get } from "jayess:json";
import { join, parse as parsePath } from "jayess:path";
import { endsWith, split, startsWith } from "jayess:string";
import { runCargo } from "./toolchain.js";
import { copySync } from "jayess:stream";
import { platform } from "jayess:os";
import { stringField } from "./json-fields.js";
import { inside } from "./source-path.js";
import { externalPath } from "./external-path.js";
import { cefBundleBinary, cefLauncherFile } from "../rust/cef-build.js";
import { stageCefMacBundle } from "./cef-macos-artifact.js";

function libraryArtifact(message, target) {
  const types = get(target, "crate_types");
  if (types === null || kind(types) !== "array") { return null; }
  for (const type of items(types)) {
    if (asString(type) === "cdylib") {
      const files = get(message, "filenames");
      if (files === null || kind(files) !== "array") { return null; }
      for (const file of items(files)) {
        const path = asString(file) ?? "";
        if (endsWith(path, ".dll") || endsWith(path, ".so") || endsWith(path, ".dylib")) { return path; }
      }
    }
  }
  return null;
}

function artifactPath(messages, entryPath, library) {
  for (const line of split(messages, "\n")) {
    if (startsWith(line, "{")) {
      const message = parse(line);
      if (stringField(message, "reason") === "compiler-artifact") {
        const target = get(message, "target");
        if (target !== null) {
          const source = stringField(target, "src_path");
          const artifact = library ? libraryArtifact(message, target) : stringField(message, "executable");
          if (artifact !== null && source !== null && statSync(source).isFile && realPathSync(source) === entryPath) {
            return { artifact, packageId: stringField(message, "package_id") ?? "" };
          }
        }
      }
    }
  }
  throw library ? "Cargo completed without reporting a Jayess shared library" : "Cargo completed without reporting a Jayess executable";
}

function buildScriptOutput(messages, packageId) {
  if (packageId === "") { return ""; }
  for (const line of split(messages, "\n")) {
    if (startsWith(line, "{")) {
      const message = parse(line);
      if (stringField(message, "reason") === "build-script-executed" && stringField(message, "package_id") === packageId) {
        return stringField(message, "out_dir") ?? "";
      }
    }
  }
  return "";
}

function namedArtifact(built, root, name, version, move = false) {
  if (!statSync(built).isFile) { throw "Cargo reported a missing artifact"; }
  const filename = realPathSync(built);
  if (!inside(root, filename)) { throw "Cargo artifact is outside the output directory"; }
  const path = parsePath(filename);
  const stem = name === "" ? path.name : name;
  const suffix = version === "" ? "" : textJoin(["-", version], "");
  const artifact = join(path.dir, textJoin([stem, suffix, path.ext], ""));
  if (artifact === filename) { return filename; }
  if (move) { renameSync(filename, artifact); }
  else { copySync(filename, artifact, true); }
  return artifact;
}

function stageCefExecutable(client, root, scriptOutput) {
  if (scriptOutput === "") { throw "Cargo did not report the CEF bootstrap output directory"; }
  const launcher = realPathSync(join(scriptOutput, cefLauncherFile));
  if (!inside(root, launcher) || !statSync(launcher).isFile) { throw "Invalid CEF bootstrap output"; }
  const path = parsePath(client);
  const executable = join(path.dir, textJoin([path.name, ".exe"], ""));
  copySync(launcher, executable, true);
  return executable;
}

export function buildArtifact(project, root, version, icon, library, cef, name, outputName = "", toolchain = "", developmentCache = "") {
  const cached = developmentCache !== "" && !icon && !library && !cef;
  const target = cached ? externalPath(developmentCache) : join(externalPath(root), "target");
  const bootstrap = cef && platform() === "windows";
  const macBundle = cef && platform() === "darwin";
  const options = mutable(["build", "--manifest-path", externalPath(project.manifestPath),
    "--target-dir", target, "--message-format=json-render-diagnostics"]);
  if (bootstrap) { push(options, "--lib"); }
  else if (cef) { push(options, "--bin"); push(options, "jayess_program"); }
  if (macBundle) { push(options, "--bin"); push(options, cefBundleBinary); }
  const output = runCargo(toolchain, options);
  if (output.exitCode !== 0) { throw textJoin(["Cargo build failed\n", output.stderr], ""); }
  const found = artifactPath(output.stdout, project.entryPath, library || bootstrap);
  if (cached) {
    const executable = realPathSync(found.artifact);
    if (!inside(realPathSync(developmentCache), executable)) { throw "Cargo artifact is outside the development cache"; }
    const destination = join(root, parsePath(executable).base);
    copySync(executable, destination, true);
    return { path: namedArtifact(destination, root, outputName, version, true), iconDirectory: "", bundlePath: "", iconPath: "" };
  }
  const scriptOutput = icon || bootstrap || macBundle ? buildScriptOutput(output.stdout, found.packageId) : "";
  if (macBundle) {
    const binary = namedArtifact(found.artifact, root, outputName, "");
    return stageCefMacBundle(root, binary, scriptOutput, version, name);
  }
  const artifact = namedArtifact(found.artifact, root, outputName, version, !library && !bootstrap);
  return { path: bootstrap ? stageCefExecutable(artifact, root, scriptOutput) : artifact,
    iconDirectory: icon ? scriptOutput : "", bundlePath: "", iconPath: "" };
}
