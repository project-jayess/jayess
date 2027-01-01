import { get, length, mutable, pop, push } from "jayess:array";
import { get as field, items, kind, parse, stringify } from "jayess:json";
import { realPathSync, statSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { readProjectPackage } from "../standalone/project-package.js";
import { requestedPath } from "../standalone/project-settings.js";
import { buildDefinition, buildStepEntry } from "../standalone/project-step-settings.js";
import { stepOutputDirectory, stepOutputsOverlap } from "./step-output.js";

function appendGroup(groups, steps, emitRust, root) {
  if (length(steps) === 0) { throw "Build groups must contain at least one entry"; }
  const outputs = mutable([""]);
  pop(outputs);
  var index = 0;
  for (const step of steps) {
    index = index + 1;
    const entry = buildStepEntry(step);
    if (entry === "") { throw "A build step must be a path or an object with an entry path"; }
    if (kind(step) === "object") {
      const run = field(step, "run");
      if (run !== null && kind(run) !== "boolean") { throw "A build step's run setting must be a boolean"; }
    }
    const destination = stepOutputDirectory(root, step, index, !emitRust);
    for (const placed of outputs) {
      if (stepOutputsOverlap(placed, destination)) { throw "Build step output directories must not overlap"; }
    }
    push(outputs, destination);
  }
  push(groups, steps);
}

export function planBuild(entries, options, emitRust) {
  const explicit = requestedPath(options, "packageJson");
  const fromManifest = entries === null;
  var manifest = "";
  var settings = parse("{}");
  var definition = entries;
  if (explicit !== "" || fromManifest) {
    const pkg = readProjectPackage(join(resolve("."), "main.js"), explicit);
    manifest = pkg.filename;
    settings = pkg.settings;
    if (manifest === "" || !statSync(manifest).isFile) { throw "A project build requires package.json"; }
    if (fromManifest) {
      definition = buildDefinition(pkg);
      const entry = buildStepEntry(pkg.settings);
      if (definition === null && entry !== "") { definition = parse(`[${stringify(entry)}]`); }
    }
  }
  const root = realPathSync(manifest === "" ? resolve(".") : dirname(manifest));
  if (definition === null || kind(definition) !== "array") { throw "Provide jayess.entry, a jayess build array in package.json, or --entries JSON"; }
  const list = items(definition);
  const groups = mutable([list]);
  pop(groups);
  const first = get(list, 0);
  if (first !== null && kind(first) === "array") {
    for (const group of list) {
      if (kind(group) !== "array") { throw "Use a flat build sequence or an array of build groups"; }
      appendGroup(groups, items(group), emitRust, root);
    }
  } else {
    appendGroup(groups, list, emitRust, root);
  }
  return { root, manifest, settings, groups };
}
