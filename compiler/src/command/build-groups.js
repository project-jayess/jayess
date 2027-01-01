import { get, join as merge, length, mutable, pop, push } from "jayess:array";
import { print, readStdin } from "jayess:console";
import { asString, get as field, parse, stringify } from "jayess:json";
import { join } from "jayess:path";
import { ok, spawn } from "jayess:subprocess";
import { trim } from "jayess:string";
import { args } from "jayess:system";
import { prepareProjectDirectory } from "../standalone/project-output.js";
import { planBuild } from "./build-plan.js";
import { selectedOutputDirectory } from "../standalone/output-settings.js";
import { createBuildWorkspace } from "../standalone/build-workspace.js";
import { distributions } from "./build-distribution.js";
import { runGroup } from "./build-group.js";
import { buildProgress, collectBuildProcess } from "../standalone/build-progress.js";

export function buildGroups(entries, output, options, emitRust) {
  const plan = planBuild(entries, options, emitRust);
  const directory = prepareProjectDirectory(selectedOutputDirectory(output, plan.manifest, plan.settings, emitRust ? "build" : "dist"));
  const workspace = emitRust ? directory : createBuildWorkspace(directory);
  return runPlan(plan, workspace, directory, options, emitRust);
}

function groupOutputs(destinations, index, emitRust) {
  return emitRust ? "[]" : stringify(get(destinations, index));
}

function runPlan(plan, workspace, directory, options, emitRust) {
  const destinations = emitRust ? mutable([mutable([""])]) : distributions(plan.groups, directory, options, plan.settings);
  const settings = stringify(options);
  const first = stringify(get(plan.groups, 0));
  if (length(plan.groups) === 1) {
    return runGroup(plan.root, plan.manifest, groupDirectory(workspace, 1, emitRust), first, settings, emitRust,
      groupOutputs(destinations, 0, emitRust));
  }
  const workers = mutable([startGroup(plan, workspace, first, settings, emitRust, 1, groupOutputs(destinations, 0, emitRust))]);
  const results = mutable([""]);
  const failures = mutable([""]);
  pop(results);
  pop(failures);
  var failed = false;
  var index = 0;
  try {
    for (const group of plan.groups) {
      index = index + 1;
      if (index > 1) {
        push(workers, startGroup(plan, workspace, stringify(group), settings, emitRust, index, groupOutputs(destinations, index - 1, emitRust)));
      }
    }
  } catch (message) { failed = true; push(failures, `${message}`); }
  index = 0;
  for (const worker of workers) {
    index = index + 1;
    const result = collectBuildProcess(worker);
    if (ok(result)) {
      const output = trim(result.stdout);
      if (output !== "") { push(results, output); }
    }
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
  buildProgress(`Starting build group ${index}…`);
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
  const emitRust = stringify(field(request, "emitRust")) === "true";
  if (root === "" || directory === "") { throw "Build group requires project and output directories"; }
  print(runGroup(root, manifest, directory, stringify(field(request, "steps")),
    stringify(field(request, "settings")), emitRust, stringify(field(request, "distribution"))));
  return 0;
}
