import { error, print } from "jayess:console";
import { createDirectorySync, realPathSync } from "jayess:fs";
import { dirname, join } from "jayess:path";
import { startsWith, slice } from "jayess:string";
import { get, kind, parse, stringify } from "jayess:json";
import { compileFile } from "../standalone/project.js";
import { requestedPath } from "../standalone/project-settings.js";
import { readProjectPackage } from "../standalone/project-package.js";
import { settingsForEntry } from "../standalone/project-step-settings.js";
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

export function runDevelopment(command) {
  const entry = realPathSync(command.entry);
  const pkg = readProjectPackage(entry, requestedPath(command.options, "packageJson"));
  const root = realPathSync(dirname(pkg.filename === "" ? entry : pkg.filename));
  const watch = watchSettings(settingsForEntry(pkg, entry), command);
  const scratch = checked(dev_prepare(command.output));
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
          const built = compileFile(entry, join(destination, "dist"), command.options, cache, null, destination);
          if (built.executablePath === null) { throw "Development mode requires an executable project"; }
          print(`[jayess] Generated Rust ${built.entryPath}`);
          const failure = dev_start(built.executablePath, root);
          if (failure !== "") { throw failure; }
          print(`[jayess] Running ${built.executablePath}`);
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
