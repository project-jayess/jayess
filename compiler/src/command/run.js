import { error, print } from "jayess:console";
import { args } from "jayess:system";
import { get } from "jayess:array";
import { compileFile, transpileFile } from "../standalone/project.js";
import { parseArguments } from "./arguments.js";
import { compiler_version } from "rust:jayess_compiler_version";
import { runBoilerplateCommand } from "./boilerplate.js";
import { runDevelopment } from "../dev/native.js";
import { kind, parse } from "jayess:json";
import { buildGroups, runBuildGroupWorker } from "./build-groups.js";

export function runCommand() {
  try {
    if (runBoilerplateCommand(args())) { return 0; }
    if (get(args(), 1) === "--build-group-worker") { return runBuildGroupWorker(); }
    const development = get(args(), 1) === "dev";
    const project = get(args(), 1) === "build";
    const command = parseArguments(development, project);
    if (command.action === "help") {
      print("Usage: jayess <entry.js|package.json> [options]\n       jayess build [entry.js|package.json] [options]\n       jayess --entries '<JSON array>' [options]\n       jayess dev [entry.js|package.json] [options] [--include <dir>] [--exclude <dir>]\n       jayess boilerplate <template> [projectName] [dirpath]\n  -o, --out-dir <directory>\n  --package-json <path>\n  --output-name <stem>\n  --icon <image>\n  --toolchain <embedded|system|directory>\n  --versioned-output-dir | --no-versioned-output-dir\n  --versioned-artifacts | --no-versioned-artifacts\n  --emit-rust\n  -v, --version\n  -h, --help");
    } else if (command.action === "version") {
      print(compiler_version());
    } else if (development) {
      return runDevelopment(command);
    } else if (command.entry === "" || command.entries !== "") {
      const entries = command.entries === "" ? null : parse(command.entries);
      if (command.entries !== "" && kind(entries) !== "array") { throw "--entries requires a JSON array"; }
      print(buildGroups(entries, command.output, command.options, command.emitRust));
    } else {
      build(command);
    }
    return 0;
  } catch (message) {
    error(`jayess: ${message}`);
    return 1;
  }
}

function build(command) {
  if (command.emitRust) {
    const project = transpileFile(command.entry, command.output, command.options);
    print(project.manifestPath);
  } else {
    const built = compileFile(command.entry, command.output, command.options);
    print(built.executablePath ?? built.libraryPath);
  }
}
