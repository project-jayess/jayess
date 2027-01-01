import { get, join as merge, length, mutable, pop, push } from "jayess:array";
import { print, readStdin } from "jayess:console";
import { createDirectoriesSync } from "jayess:fs";
import { asString, get as field, items, keys, parse, stringify } from "jayess:json";
import { join, resolve } from "jayess:path";
import { join as joinChild, ok, runSync, spawn } from "jayess:subprocess";
import { trim } from "jayess:string";
import { args } from "jayess:system";
import { compileFile, transpileFile } from "../standalone/project.js";
import { prepareProjectDirectory } from "../standalone/project-output.js";
import { externalPath } from "../standalone/external-path.js";
import { planBuild } from "./build-plan.js";
import { selectedOutputDirectory } from "../standalone/output-settings.js";
import { buildStepEntry } from "../standalone/project-step-settings.js";
import { stepOutputDirectory } from "./step-output.js";
import { createBuildWorkspace } from "../standalone/build-workspace.js";
import { distributions, runsStep } from "./build-distribution.js";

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

function runGroup(root, manifest, directory, steps, settings, emitRust, distribution) {
  const assets = join(directory, "generated");
  createDirectoriesSync(assets);
  const outputs = mutable([""]);
  pop(outputs);
  var index = 0;
  for (const step of items(parse(steps))) {
    index = index + 1;
    const entry = buildStepEntry(step);
    const run = runsStep(step);
    const options = stepOptions(parse(settings), manifest, root, assets, step, run);
    const destination = stepOutputDirectory(directory, step, index, !emitRust);
    try {
      if (emitRust) {
        push(outputs, transpileFile(resolve(root, entry), destination, options, step).manifestPath);
        continue;
      }
      const selected = asString(get(items(parse(distribution)), index - 1)) ?? "";
      const output = selected === "" ? join(destination, "out") : selected;
      const built = compileFile(resolve(root, entry), output, options, "", step, destination);
      if (run) {
        const executable = built.executablePath ?? "";
        if (executable === "") { throw "A runnable build step must produce an executable"; }
        const result = runSync(externalPath(executable), [], { cwd: externalPath(root), env: { JAYESS_BUILD_DIR: externalPath(assets) } });
        if (!ok(result)) { throw `Build step executable failed (${result.exitCode})\n${result.stderr}${result.stdout}`; }
      }
      push(outputs, built.bundlePath ?? built.executablePath ?? built.libraryPath ?? built.manifestPath);
    } catch (message) { throw `Build step ${entry}: ${message}`; }
  }
  return merge(outputs, "\n");
}

export function buildGroups(entries, output, options, emitRust) {
  const plan = planBuild(entries, options, emitRust);
  const directory = prepareProjectDirectory(selectedOutputDirectory(output, plan.manifest, plan.settings, emitRust ? "build" : "dist"));
  const workspace = emitRust ? directory : createBuildWorkspace(directory);
  const destinations = emitRust ? mutable([mutable([""])]) : distributions(plan.groups, directory, options, plan.settings);
  const settings = stringify(options);
  const first = stringify(get(plan.groups, 0));
  if (length(plan.groups) === 1) {
    return runGroup(plan.root, plan.manifest, groupDirectory(workspace, 1, emitRust), first, settings, emitRust,
      stringify(get(destinations, 0)));
  }
  const workers = mutable([startGroup(plan, workspace, first, settings, emitRust, 1, stringify(get(destinations, 0)))]);
  const results = mutable([""]);
  const failures = mutable([""]);
  pop(results);
  pop(failures);
  var failed = false;
  var index = 0;
  try {
    for (const group of plan.groups) {
      index = index + 1;
      if (index > 1) { push(workers, startGroup(plan, workspace, stringify(group), settings, emitRust, index, stringify(get(destinations, index - 1)))); }
    }
  } catch (message) { failed = true; push(failures, `${message}`); }
  index = 0;
  for (const worker of workers) {
    index = index + 1;
    const result = joinChild(worker);
    if (ok(result)) { push(results, trim(result.stdout)); }
    else {
      failed = true;
      const diagnostic = trim(result.stderr);
      push(failures, diagnostic === "" ? `Build group ${index} failed (${result.exitCode})` : diagnostic);
    }
  }
  if (failed) { throw merge(failures, "\n"); }
  return merge(results, "\n");
}

function groupDirectory(workspace, index, emitRust) {
  return join(workspace, emitRust ? `group-${index}` : `g${index}`);
}

function startGroup(plan, workspace, steps, settings, emitRust, index, distribution) {
  const executable = get(args(), 0) ?? "";
  const destination = groupDirectory(workspace, index, emitRust);
  const request = `{"root":${stringify(plan.root)},"manifest":${stringify(plan.manifest)},"directory":${stringify(destination)},"steps":${steps},"settings":${settings},"emitRust":${emitRust},"distribution":${distribution}}`;
  return spawn(executable, ["--build-group-worker"], { stdin: request });
}

export function runBuildGroupWorker() {
  const request = parse(readStdin());
  const root = asString(field(request, "root")) ?? "";
  const directory = asString(field(request, "directory")) ?? "";
  const manifest = asString(field(request, "manifest")) ?? "";
  if (root === "" || directory === "") { throw "Build group requires project and output directories"; }
  print(runGroup(root, manifest, directory, stringify(field(request, "steps")),
    stringify(field(request, "settings")), stringify(field(request, "emitRust")) === "true", stringify(field(request, "distribution"))));
  return 0;
}
