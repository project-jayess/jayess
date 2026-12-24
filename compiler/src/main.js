import { error, print } from "jayess:console";
import { compileFile, transpileFile } from "./standalone/project.js";
import { parseArguments } from "./command/arguments.js";
import { version } from "./command/version.js";

function main() {
  try {
    const command = parseArguments();
    if (command.action === "help") {
      print("Usage: jayess <entry.js> [options]\n  -o, --out-dir <directory>\n  --package-json <path>\n  --output-name <stem>\n  --icon <image>\n  --toolchain <embedded|system|directory>\n  --versioned-output-dir | --no-versioned-output-dir\n  --versioned-artifacts | --no-versioned-artifacts\n  --emit-rust\n  -v, --version\n  -h, --help");
    } else if (command.action === "version") {
      print(version());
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
