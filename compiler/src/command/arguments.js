import { indexOf, slice, startsWith } from "jayess:string";
import { args } from "jayess:system";
import { join, length, mutable, push } from "jayess:array";
import { parse, stringify } from "jayess:json";
import { isPackageInput, withPackageInput } from "./build-input.js";
import { requestedPath } from "../standalone/project-settings.js";

function pathKey(name) {
  if (name === "--package-json") { return "packageJson"; }
  if (name === "--output-name") { return "outputName"; }
  if (name === "--icon") { return "icon"; }
  if (name === "--toolchain") { return "toolchain"; }
  return "";
}

function isPathOption(name) {
  return name === "-o" || name === "--out-dir" || pathKey(name) !== "";
}

export function parseArguments(development = false, project = false) {
  var entry = "";
  var output = "";
  const settings = mutable([""]);
  var emitRust = false;
  var positionalOnly = false;
  var skip = development || project ? 2 : 1;
  const include = mutable([""]);
  const exclude = mutable([""]);
  var pathOption = "";
  var action = "build";
  var entries = "";
  for (const arg of args()) {
    if (skip > 0) {
      skip = skip - 1;
      continue;
    }
    if (pathOption !== "") {
      if (arg === "" || startsWith(arg, "-")) {
        throw `${pathOption} requires a nonempty path`;
      }
      const key = pathKey(pathOption);
      if (pathOption === "--entries") { entries = arg; }
      else if (pathOption === "--include") { push(include, stringify(arg)); }
      else if (pathOption === "--exclude") { push(exclude, stringify(arg)); }
      else if (key !== "") {
        push(settings, `${stringify(key)}:${stringify(arg)}`);
      } else {
        output = arg;
      }
      pathOption = "";
      continue;
    }
    if (!positionalOnly) {
      if (arg === "--") {
        positionalOnly = true;
        continue;
      }
      if (arg === "--help" || arg === "-h") {
        action = "help";
        continue;
      }
      if (arg === "--version" || arg === "-v") {
        if (action !== "help") { action = "version"; }
        continue;
      }
      const separator = indexOf(arg, "=");
      const name = separator < 0 ? arg : slice(arg, 0, separator);
      if (!development && name === "--entries") {
        if (entries !== "") { throw "Provide --entries only once"; }
        if (separator < 0) { pathOption = name; }
        else {
          entries = slice(arg, separator + 1);
          if (entries === "") { throw "--entries requires a JSON array"; }
        }
        continue;
      }
      if (separator >= 0 && isPathOption(name)) {
        const value = slice(arg, separator + 1);
        if (value === "") { throw `${name} requires a nonempty path`; }
        const key = pathKey(name);
        if (key !== "") { push(settings, `${stringify(key)}:${stringify(value)}`); }
        else { output = value; }
        continue;
      }
      if (arg === "--emit-rust") {
        emitRust = true;
        continue;
      }
      if (arg === "--versioned-output-dir" || arg === "--no-versioned-output-dir") {
        push(settings, arg === "--versioned-output-dir" ? '"versionedOutputDir":true' : '"versionedOutputDir":false');
        continue;
      }
      if (arg === "--versioned-artifacts" || arg === "--no-versioned-artifacts") {
        push(settings, arg === "--versioned-artifacts" ? '"versionedArtifacts":true' : '"versionedArtifacts":false');
        continue;
      }
      if (isPathOption(arg) || (development && (arg === "--include" || arg === "--exclude"))) {
        pathOption = arg;
        continue;
      }
      if (startsWith(arg, "-")) {
        throw `Unknown option ${arg}`;
      }
    }
    if (entry !== "" || arg === "") {
      throw "Provide one Jayess entry file or package.json";
    }
    entry = arg;
  }
  if (pathOption !== "") {
    throw `${pathOption} requires a nonempty path`;
  }
  var options = parse(`{${slice(join(settings, ","), 1)}}`);
  if (isPackageInput(entry)) {
    if (entries !== "") { throw "Use a package build plan or --entries"; }
    options = withPackageInput(entry, options);
    entry = "";
  }
  if (action === "build") {
    if (entries !== "" && entry !== "") { throw "Use an entry file or a build plan"; }
    if (!project && !development && entries === "" && entry === "" && requestedPath(options, "packageJson") === "") {
      throw "Provide a Jayess entry file or package.json, use build, or supply --entries";
    }
  }
  if (development && emitRust) { throw "Development mode builds an executable and cannot use --emit-rust"; }
  const watchInclude = length(include) === 1 ? "" : `[${slice(join(include, ","), 1)}]`;
  const watchExclude = length(exclude) === 1 ? "" : `[${slice(join(exclude, ","), 1)}]`;
  return { entry, output, options, emitRust, action, watchInclude, watchExclude, entries };
}
