#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const usage = `Usage: npx jayess@latest <entry-file> [options]

Compile a Jayess entry file into a native executable.
Native builds require Rust installed, with cargo and rustc on your PATH.

Options:
  -o, --out-dir <directory>  Use a new or empty output directory (default: build)
      --emit-rust            Generate a Cargo project without running Cargo
  -h, --help                 Show this help
  -v, --version              Show the jayess version`;

try {
  await main();
} catch (error) {
  console.error(`jayess: ${error.message}`);
  process.exitCode = 1;
}

async function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        "out-dir": { type: "string", short: "o", default: "build" },
        "emit-rust": { type: "boolean" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
  } catch (error) {
    throw new Error(`${error.message}\n\n${usage}`);
  }

  const { positionals, values } = args;
  if (values.help) {
    console.log(usage);
    return;
  }
  if (values.version) {
    const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
    console.log(version);
    return;
  }
  if (positionals.length !== 1 || !positionals[0] || !values["out-dir"]) {
    throw new Error(`Provide one Jayess entry file and a nonempty output directory name.\n\n${usage}`);
  }

  const { compileFile, transpileFile } = await import("jayesstorust");
  const entry = resolve(positionals[0]);
  const output = resolve(values["out-dir"]);
  if (values["emit-rust"]) {
    const { manifestPath } = transpileFile(entry, output);
    console.log(manifestPath);
    return;
  }
  const { executablePath } = await compileFile(entry, output);
  console.log(executablePath);
}
