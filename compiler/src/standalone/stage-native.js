import { copyRecursiveSync, listSync, renameSync, statSync } from "jayess:fs";
import { basename, dirname, join, parse, relative } from "jayess:path";
import { endsWith, includes, startsWith } from "jayess:string";
import { copySync } from "jayess:stream";
import { desktopArtifact } from "./desktop-artifact.js";
import { prepareProjectDirectory } from "./project-output.js";
import { stageSharedLibraries } from "./shared-library-files.js";

function cefRuntimeFile(name) {
  return endsWith(name, ".dll") || endsWith(name, ".so") || includes(name, ".so.") || endsWith(name, ".dylib") ||
    endsWith(name, ".pak") || endsWith(name, ".dat") || endsWith(name, ".bin") || name === "chrome-sandbox" ||
    name === "vk_swiftshader_icd.json" || startsWith(name, "CREDITS.") || startsWith(name, "LICENSE.");
}

function copyCefRuntime(binary, destination) {
  const source = dirname(binary);
  const executable = basename(binary);
  const client = `${parse(binary).name}.dll`;
  for (const name of listSync(source)) {
    if (name === executable) { continue; }
    const file = join(source, name);
    if (name === "locales" && statSync(file).isDirectory) {
      copyRecursiveSync(file, join(destination, name));
    } else if (cefRuntimeFile(name) && (name !== "jayess_program.dll" || name === client) && statSync(file).isFile) {
      copySync(file, join(destination, name), true);
    }
  }
}

export function stageNative(project, built, output, buildRoot, cef, name) {
  const destination = prepareProjectDirectory(output);
  const header = project.headerPath;
  if (header !== null) {
    const libraryPath = join(destination, basename(built.path));
    const headerPath = join(destination, basename(header));
    copySync(header, headerPath);
    copySync(built.path, libraryPath, true);
    return { executablePath: null, libraryPath, headerPath, bundlePath: null, desktopPath: null, iconPath: null };
  }
  if (built.bundlePath !== "") {
    const bundlePath = join(destination, basename(built.bundlePath));
    renameSync(built.bundlePath, bundlePath);
    const executablePath = join(bundlePath, relative(built.bundlePath, built.path));
    stageSharedLibraries(buildRoot, dirname(executablePath), project.sharedLibraries);
    const iconPath = built.iconPath === "" ? null : join(bundlePath, relative(built.bundlePath, built.iconPath));
    return { executablePath, libraryPath: null, headerPath: null, bundlePath, desktopPath: null, iconPath };
  }
  const executablePath = join(destination, basename(built.path));
  if (cef) { copyCefRuntime(built.path, destination); }
  const desktop = desktopArtifact(buildRoot, built.path, built.iconDirectory, name, destination);
  if (desktop.bundlePath !== null) {
    const binary = join(desktop.bundlePath, "Contents", "MacOS", basename(built.path));
    stageSharedLibraries(buildRoot, dirname(binary), project.sharedLibraries);
    return { executablePath: binary, libraryPath: null, headerPath: null,
      bundlePath: desktop.bundlePath, desktopPath: null, iconPath: desktop.iconPath };
  }
  copySync(built.path, executablePath, true);
  stageSharedLibraries(buildRoot, destination, project.sharedLibraries);
  return { executablePath, libraryPath: null, headerPath: null,
    bundlePath: null, desktopPath: desktop.desktopPath, iconPath: desktop.iconPath };
}
