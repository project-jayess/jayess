import { error, print } from "jayess:console";
import { join as merge, length, mutable, pop, push } from "jayess:array";
import { createDirectorySync, realPathSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { startsWith, slice, split } from "jayess:string";
import { asString, get, kind, parse, stringify } from "jayess:json";
import { compileFile } from "../standalone/project.js";
import { requestedPath } from "../standalone/project-settings.js";
import { readProjectPackage } from "../standalone/project-package.js";
import { settingsForEntry } from "../standalone/project-step-settings.js";
import { buildDevelopmentGroups } from "../command/build-groups.js";
import { dev_active, dev_prepare, dev_snapshot, dev_start, dev_stop, dev_wait } from "rust:jayess_dev_supervisor";

function checked(value) {
  if (startsWith(value, "\0")) { throw slice(value, 1); }
  return value;
}

function watchSettings(settings, command) {
  const watch = get(settings, "watch") ?? parse("{}");
  if (kind(watch) !== "object") { throw "jayess.watch must be an object"; }
  const include = command.watchInclude === "" ? get(watch, "include") ?? parse("[]") : parse(command.watchInclude);
  const exclude = command.watchExclude === "" ? get(watch, "exclude") ?? parse("[]") : parse(command.watchExclude);
  return `{"include":${stringify(include)},"exclude":${stringify(exclude)}}`;
}

function buildRevision(entry, destination, options, cache) {
  const executables = mutable([""]);
  pop(executables);
  if (entry === "") {
    const result = buildDevelopmentGroups(destination, options);
    for (const line of split(result, "\n")) {
      if (line === "") { continue; }
      const app = parse(line);
      print(`[jayess] Generated Rust ${asString(get(app, "source")) ?? ""}`);
      push(executables, asString(get(app, "executable")) ?? "");
    }
  } else {
    const built = compileFile(entry, join(destination, "dist"), options, cache, null, destination);
    if (built.executablePath !== null) {
      print(`[jayess] Generated Rust ${built.entryPath}`);
      push(executables, built.executablePath);
    }
  }
  if (length(executables) === 0) { throw "Development mode requires an executable step without run enabled"; }
  return executables;
}

export function runDevelopment(command) {
  const entry = command.entry === "" ? "" : realPathSync(command.entry);
  const lookup = entry === "" ? join(resolve("."), "main.js") : entry;
  const pkg = readProjectPackage(lookup, requestedPath(command.options, "packageJson"));
  if (entry === "" && pkg.filename === "") { throw "Provide a Jayess entry file or package.json"; }
  const root = realPathSync(dirname(pkg.filename === "" ? lookup : pkg.filename));
  const watch = watchSettings(entry === "" ? pkg.settings : settingsForEntry(pkg, entry), command);
  const scratch = checked(dev_prepare(command.output === "" ? join(root, "temp") : command.output));
  const cache = join(scratch, "target");
  createDirectorySync(cache);
  var snapshot = checked(dev_snapshot(root, watch, scratch));
  var revision = 0;
  var rebuild = true;
  try {
    while (dev_active()) {
      if (rebuild) {
        revision = revision + 1;
        const destination = join(scratch, `revision-${revision}`);
        print(`[jayess] Building ${destination}`);
        try {
          const executables = buildRevision(entry, destination, command.options, cache);
          const paths = mutable([""]);
          pop(paths);
          for (const executable of executables) { push(paths, stringify(executable)); }
          const failure = dev_start(`[${merge(paths, ",")}]`, root);
          if (failure !== "") { throw failure; }
          for (const executable of executables) { print(`[jayess] Running ${executable}`); }
        } catch (message) {
          error(`[jayess] ${message}`);
        }
      }
      rebuild = false;
      if (!dev_wait()) { break; }
      try {
        const current = checked(dev_snapshot(root, watch, scratch));
        rebuild = current !== snapshot;
        snapshot = current;
      } catch (message) {
        error(`[jayess] ${message}`);
      }
    }
  } finally {
    dev_stop();
  }
  return 0;
}
