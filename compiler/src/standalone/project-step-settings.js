import { join as merge, mutable, pop, push } from "jayess:array";
import { realPathSync, statSync } from "jayess:fs";
import { asString, get, items, keys, kind, parse, stringify } from "jayess:json";
import { dirname, resolve } from "jayess:path";

export function buildDefinition(pkg) {
  const configured = get(pkg.manifest, "jayess");
  return configured !== null && kind(configured) === "array" ? configured : get(pkg.settings, "build");
}

export function buildStepEntry(step) {
  if (step === null) { return ""; }
  const entry = kind(step) === "object" ? get(step, "entry") : step;
  return entry === null ? "" : asString(entry) ?? "";
}

function mergeSettings(settings, step) {
  if (step === null || kind(step) !== "object") { return settings; }
  const fields = mutable([""]);
  pop(fields);
  for (const key of keys(settings)) {
    if (get(step, key) === null) { push(fields, `${stringify(key)}:${stringify(get(settings, key))}`); }
  }
  for (const key of keys(step)) { push(fields, `${stringify(key)}:${stringify(get(step, key))}`); }
  return parse(`{${merge(fields, ",")}}`);
}

function matchingStep(group, root, entry, previous) {
  var found = previous;
  for (const step of group) {
    const name = buildStepEntry(step);
    if (name === "") { continue; }
    const path = resolve(root, name);
    if (!statSync(path).isFile || realPathSync(path) !== entry) { continue; }
    if (found !== null) { throw "This entry appears more than once in jayess. Use jayess build to select its step settings."; }
    found = step;
  }
  return found;
}

export function settingsForEntry(pkg, entry, step = null) {
  if (step !== null) { return mergeSettings(pkg.settings, step); }
  const definition = get(pkg.manifest, "jayess");
  if (definition === null || kind(definition) !== "array" || !statSync(entry).isFile) { return pkg.settings; }
  const root = dirname(pkg.filename);
  const path = realPathSync(entry);
  var found = null;
  for (const item of items(definition)) {
    found = matchingStep(kind(item) === "array" ? items(item) : [item], root, path, found);
  }
  return mergeSettings(pkg.settings, found);
}
