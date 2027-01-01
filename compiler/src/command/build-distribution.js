import { length, mutable, pop, push } from "jayess:array";
import { asString, get, stringify } from "jayess:json";
import { join, parse } from "jayess:path";
import { checkedOutputName } from "../standalone/output-settings.js";
import { buildStepEntry } from "../standalone/project-step-settings.js";
import { stepOutputDirectory, stepOutputsOverlap } from "./step-output.js";

export function runsStep(step) {
  return stringify(get(step, "run")) === "true";
}

function intermediate(step, index, group) {
  return index < length(group) && runsStep(step);
}

function overlaps(used, directory) {
  for (const path of used) { if (stepOutputsOverlap(path, directory)) { return true; } }
  return false;
}

function appName(step, options, shared) {
  const configured = asString(get(options, "outputName") ?? get(step, "outputName") ?? get(shared, "outputName")) ?? "";
  if (configured !== "") { return checkedOutputName(configured); }
  const stem = parse(buildStepEntry(step)).name;
  try { return checkedOutputName(stem) || "app"; }
  catch (message) { return "app"; }
}

export function distributions(groups, output, options, shared) {
  const used = mutable([""]);
  pop(used);
  var count = 0;
  for (const group of groups) {
    var index = 0;
    for (const step of group) {
      index = index + 1;
      if (intermediate(step, index, group)) { continue; }
      count = count + 1;
      if (get(step, "outputDir") === null) { continue; }
      const directory = stepOutputDirectory(output, step, index);
      if (overlaps(used, directory)) { throw "App distribution directories must not overlap"; }
      push(used, directory);
    }
  }
  const destinations = mutable([mutable([""])]);
  pop(destinations);
  for (const group of groups) {
    const paths = mutable([""]);
    pop(paths);
    var index = 0;
    for (const step of group) {
      index = index + 1;
      if (intermediate(step, index, group)) { push(paths, ""); }
      else if (get(step, "outputDir") !== null) { push(paths, stepOutputDirectory(output, step, index)); }
      else if (count === 1) { push(paths, output); }
      else {
        const name = appName(step, options, shared);
        var directory = join(output, name);
        var suffix = 1;
        while (overlaps(used, directory)) {
          suffix = suffix + 1;
          directory = join(output, `${name}-${suffix}`);
        }
        push(used, directory);
        push(paths, directory);
      }
    }
    push(destinations, paths);
  }
  return destinations;
}
