import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const target = args[0]?.startsWith("-") ? "host" : args.shift() ?? "host";
const windows = process.platform === "win32";
const script = fileURLToPath(new URL(windows ? "./build.ps1" : "./build.sh", import.meta.url));
const extra = windows ? args.map(arg => arg === "--compiler" ? "-Compiler" : arg) : args;
const result = windows
  ? spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, target, ...extra],
    { stdio: "inherit" })
  : spawnSync("bash", [script, target, ...extra], { stdio: "inherit" });
if (result.error) console.error(`Jayess build failed: ${result.error.message}`);
process.exitCode = result.status ?? 1;
