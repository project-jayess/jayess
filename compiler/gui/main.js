import { waitSync } from "jayess:async";
import { get, length } from "jayess:array";
import { error } from "jayess:console";
import { openDirectory, openFile } from "jayess:dialog";
import { args } from "jayess:system";
import { restore_shell_directory } from "rust:jayess_gui_launcher";
import { runCommand } from "../src/command/run.js";
import { compilerRequest } from "./request.js";
import { developmentRequest, runDevelopmentWorker } from "./development.js";
import { backgroundBuild, runGuiBuildWorker } from "./build-worker.js";

export function runCommandIfRequested() {
  if (length(args()) <= 1) { return null; }
  if (get(args(), 1) === "--gui-development-worker") { return runDevelopmentWorker(); }
  if (get(args(), 1) === "--gui-build-worker") { return runGuiBuildWorker(); }
  const failure = restore_shell_directory();
  if (failure !== "") { error(`jayess: ${failure}`); return 1; }
  return runCommand();
}

export function handleWindowRequest(job, payload) {
  if (job === "build" || job === "emit-rust" || job === "build-status") {
    return backgroundBuild(job, payload);
  }
  if (job === "dev-start" || job === "dev-stop" || job === "dev-status") {
    return developmentRequest(job, payload);
  }
  if (job === "entry") {
    return waitSync(openFile({ title: "Select a Jayess entry file", filters: [{ name: "Jayess source", extensions: ["js", "jayess"] }] })) ?? "";
  }
  if (job === "directory") {
    return waitSync(openDirectory({ title: "Select an empty output directory" })) ?? "";
  }
  if (job === "projectParent") {
    return waitSync(openDirectory({ title: "Select a parent directory for the new project" })) ?? "";
  }
  if (job === "toolchain") {
    return waitSync(openDirectory({ title: "Select a Rust toolchain directory" })) ?? "";
  }
  if (job === "packageJson") {
    return waitSync(openFile({ title: "Select package.json", filters: [{ name: "Package manifest", extensions: ["json"] }] })) ?? "";
  }
  if (job === "icon") {
    return waitSync(openFile({ title: "Select an executable icon", filters: [{ name: "Icon images", extensions: ["ico", "png", "jpg", "jpeg", "gif", "bmp", "webp", "tif", "tiff", "pnm", "tga"] }] })) ?? "";
  }
  return compilerRequest(job, payload);
}
