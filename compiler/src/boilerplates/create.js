import { boilerplate_names, boilerplate_paths, boilerplate_text } from "rust:jayess_boilerplate_assets";
import { createDirectoriesSync, createDirectorySync, lstatSync, realPathSync, writeNewTextSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { get, keys, parse, stringify } from "jayess:json";
import { join as merge, mutable, pop, push } from "jayess:array";
import { slice, split, toLower } from "jayess:string";
import { checkedOutputName } from "../standalone/output-settings.js";
import { inside } from "../standalone/source-path.js";

export function boilerplateNames() {
  return boilerplate_names();
}

function manifestWithName(source, name) {
  const manifest = parse(source);
  const fields = mutable([""]);
  pop(fields);
  for (const key of keys(manifest)) {
    const value = key === "name" ? stringify(name) : stringify(get(manifest, key));
    push(fields, `  ${stringify(key)}: ${value}`);
  }
  return `{\n${merge(fields, ",\n")}\n}\n`;
}

export function createBoilerplate(template, name, directory) {
  const paths = boilerplate_paths(template);
  if (paths === "") { throw `Unknown boilerplate '${template}'`; }
  if (name === "" || toLower(name) !== name || slice(name, 214, 215) !== "") {
    throw "Use a lowercase project name of at most 214 characters";
  }
  checkedOutputName(name);
  const manifest = manifestWithName(boilerplate_text(template, "package.json"), name);
  const parent = resolve(directory);
  createDirectoriesSync(parent);
  const project = join(realPathSync(parent), name);
  if (lstatSync(project).exists) { throw `Project directory already exists: ${project}`; }
  createDirectorySync(project);
  for (const path of split(paths, "\n")) {
    const file = join(project, path);
    if (!inside(project, file)) { throw "Boilerplate file escapes project directory"; }
    const folder = dirname(file);
    createDirectoriesSync(folder);
    if (realPathSync(folder) !== folder) { throw "Boilerplate output contains a redirected directory"; }
    const text = path === "package.json" ? manifest : boilerplate_text(template, path);
    writeNewTextSync(file, text);
  }
  return project;
}
