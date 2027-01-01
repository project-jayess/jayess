import { get, join as merge, length, mutable, pop, push } from "jayess:array";
import { createDirectoriesSync } from "jayess:fs";
import { asString, get as field, items, keys, parse, stringify } from "jayess:json";
import { join, resolve } from "jayess:path";
import { ok, runSync } from "jayess:subprocess";
import { compileFile, transpileFile } from "../standalone/project.js";
import { externalPath } from "../standalone/external-path.js";
import { buildStepEntry } from "../standalone/project-step-settings.js";
import { stepOutputDirectory } from "./step-output.js";
import { runsStep } from "./build-distribution.js";

function stepOptions(settings, manifest, root, assets, step, run) {
  const parts = mutable([`"buildAssetDirectory":${stringify(assets)}`, `"buildAssetProject":${stringify(root)}`]);
  if (manifest !== "") { push(parts, `"packageJson":${stringify(manifest)}`); }
  if (run && field(step, "console") === null && field(settings, "console") === null) { push(parts, '"console":true'); }
  for (const key of keys(settings)) {
    if (key !== "packageJson" && key !== "buildAssetDirectory" && key !== "buildAssetProject") {
      push(parts, `${stringify(key)}:${stringify(field(settings, key))}`);
    }
  }
  return parse(`{${merge(parts, ",")}}`);
}

function runHelper(executable, root, assets) {
  if (executable === null) { throw "A runnable build step must produce an executable"; }
  const result = runSync(externalPath(executable), [], { cwd: externalPath(root), env: { JAYESS_BUILD_DIR: externalPath(assets) } });
  if (!ok(result)) { throw `Build step executable failed (${result.exitCode})\n${result.stderr}${result.stdout}`; }
}

export function runGroup(root, manifest, directory, steps, settings, mode, distribution) {
  const assets = join(directory, "generated");
  createDirectoriesSync(assets);
  const outputs = mutable([""]);
  pop(outputs);
  const list = items(parse(steps));
  const destinations = items(parse(distribution));
  const overrides = parse(settings);
  const emitRust = mode === "emit";
  var index = 0;
  for (const step of list) {
    index = index + 1;
    const entry = buildStepEntry(step);
    const helper = runsStep(step) && (!emitRust || index < length(list));
    const options = stepOptions(overrides, manifest, root, assets, step, helper);
    const destination = stepOutputDirectory(directory, step, index, !emitRust);
    try {
      const source = resolve(root, entry);
      if (emitRust && !helper) {
        push(outputs, transpileFile(source, destination, options, step).manifestPath);
        continue;
      }
      const selected = emitRust ? "" : asString(get(destinations, index - 1)) ?? "";
      const output = selected === "" ? join(destination, "out") : selected;
      const built = compileFile(source, output, options, "", step, destination);
      if (helper) { runHelper(built.executablePath, root, assets); }
      if (emitRust) { push(outputs, built.manifestPath); }
      else if (mode !== "dev") {
        push(outputs, built.bundlePath ?? built.executablePath ?? built.libraryPath ?? built.manifestPath);
      } else if (!helper && built.executablePath !== null) {
        push(outputs, `{"executable":${stringify(built.executablePath)},"source":${stringify(built.entryPath)}}`);
      }
    } catch (message) { throw `Build step ${entry}: ${message}`; }
  }
  return merge(outputs, "\n");
}
