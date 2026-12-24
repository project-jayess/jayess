import { indexOf, slice, startsWith } from "jayess:string";
import { args } from "jayess:system";
import { join, mutable, push } from "jayess:array";
import { parse, stringify } from "jayess:json";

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

export function parseArguments() {
  var entry = "";
  var output = "build";
  const settings = mutable([""]);
  var emitRust = false;
  var positionalOnly = false;
  var executable = true;
  var pathOption = "";
  var action = "build";
  for (const arg of args()) {
    if (executable) {
      executable = false;
      continue;
    }
    if (pathOption !== "") {
      if (arg === "" || startsWith(arg, "-")) {
        throw `${pathOption} requires a nonempty path`;
      }
      const key = pathKey(pathOption);
      if (key !== "") {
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
      if (isPathOption(arg)) {
        pathOption = arg;
        continue;
      }
      if (startsWith(arg, "-")) {
        throw `Unknown option ${arg}`;
      }
    }
    if (entry !== "" || arg === "") {
      throw "Provide one Jayess entry file";
    }
    entry = arg;
  }
  if (pathOption !== "") {
    throw `${pathOption} requires a nonempty path`;
  }
  if (action === "build" && entry === "") {
    throw "Provide one Jayess entry file";
  }
  const options = parse(`{${slice(join(settings, ","), 1)}}`);
  return { entry, output, options, emitRust, action };
}
