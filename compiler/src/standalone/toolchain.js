import { build_toolchain } from "rust:jayess_source_signatures";
import { parse } from "jayess:json";
import { platform } from "jayess:os";
import { join, resolve } from "jayess:path";
import { spawn } from "jayess:subprocess";
import { buildProgress, collectBuildProcess } from "./build-progress.js";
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
  if (root === "") { return collectBuildProcess(spawn("cargo", options)); }
  const suffix = platform() === "windows" ? ".exe" : "";
  const bin = externalPath(join(root, "bin"));
  const cargo = spawn(join(bin, `cargo${suffix}`), options, { env: { RUSTC: join(bin, `rustc${suffix}`) } });
  return collectBuildProcess(cargo);
}
