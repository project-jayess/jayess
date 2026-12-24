import { error, print } from "jayess:console";
import { args } from "jayess:system";
import { compileFile, transpileFile } from "./standalone/project.js";
import { parseArguments } from "./command/arguments.js";
import { compiler_version } from "rust:jayess_compiler_version";
import { runBoilerplateCommand } from "./command/boilerplate.js";

function main() {
  try {
    if (runBoilerplateCommand(args())) { return 0; }
    const command = parseArguments();
    if (command.action === "help") {
      print("Usage: jayess <entry.js> [options]\n       jayess boilerplate <template> [projectName] [dirpath]\n  -o, --out-dir <directory>\n  --package-json <path>\n  --output-name <stem>\n  --icon <image>\n  --toolchain <embedded|system|directory>\n  --versioned-output-dir | --no-versioned-output-dir\n  --versioned-artifacts | --no-versioned-artifacts\n  --emit-rust\n  -v, --version\n  -h, --help");
    } else if (command.action === "version") {
      print(compiler_version());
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
