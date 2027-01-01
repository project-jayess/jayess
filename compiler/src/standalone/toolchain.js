import { build_toolchain } from "rust:jayess_source_signatures";
import { push } from "jayess:array";
import { parse } from "jayess:json";
import { platform } from "jayess:os";
import { join, resolve } from "jayess:path";
import { spawn } from "jayess:subprocess";
import { buildProgress, collectBuildProcess, showsBuildProgress } from "./build-progress.js";
import { cargoProgressBar } from "./cargo-progress.js";
import { externalPath } from "./external-path.js";
import { stringField } from "./json-fields.js";

export function selectToolchain(requested) {
  const option = requested === "" || requested === "system" || requested === "embedded" ? requested : resolve(requested);
  const selected = parse(build_toolchain(option));
  const error = stringField(selected, "error");
  if (error !== null) { throw `Rust toolchain: ${error}`; }
  return stringField(selected, "root") ?? "";
}

export function runCargo(root, options) {
  buildProgress("Running Cargo…");
  if (showsBuildProgress()) {
    push(options, "--config");
    push(options, 'term.progress.when="always"');
    push(options, "--config");
    push(options, "term.progress.width=80");
    push(options, "--config");
    push(options, "term.progress.term-integration=false");
  }
  const result = collectBuildProcess(startCargo(root, options), true);
  if (result.exitCode === 0) { buildProgress(cargoProgressBar(100)); }
  return result;
}

function startCargo(root, options) {
  if (root === "") { return spawn("cargo", options); }
  const suffix = platform() === "windows" ? ".exe" : "";
  const bin = externalPath(join(root, "bin"));
  return spawn(join(bin, `cargo${suffix}`), options, { env: { RUSTC: join(bin, `rustc${suffix}`) } });
}
