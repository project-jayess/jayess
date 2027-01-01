import { createDirectoriesSync, createDirectorySync, lstatSync, realPathSync } from "jayess:fs";
import { dirname, join } from "jayess:path";
import { slice, toLower } from "jayess:string";
import { v4 } from "jayess:uuid";

export function createBuildWorkspace(output) {
  const parent = dirname(output);
  const build = join(parent, "build");
  const directory = toLower(build) === toLower(output) ? join(parent, "build-rust") : build;
  const metadata = lstatSync(directory);
  if (metadata.exists && (!metadata.isDirectory || metadata.isSymbolicLink)) {
    throw "Rust build workspace must be a real directory";
  }
  createDirectoriesSync(directory);
  const workspace = join(realPathSync(directory), slice(v4(), 0, 8));
  createDirectorySync(workspace);
  return workspace;
}
