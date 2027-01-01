import { length } from "jayess:array";
import { copyRecursiveSync, createDirectorySync } from "jayess:fs";
import { join } from "jayess:path";
import { copySync } from "jayess:stream";

export function writeSharedLibraries(root, libraries) {
  if (length(libraries) === 0) { return; }
  const directory = join(root, "native-libraries");
  createDirectorySync(directory);
  for (const library of libraries) {
    const folder = join(directory, library.directory);
    createDirectorySync(folder);
    copySync(library.source, join(folder, library.filename));
  }
}

export function stageSharedLibraries(root, destination, enabled) {
  if (enabled) {
    copyRecursiveSync(join(root, "native-libraries"), join(destination, "native-libraries"));
  }
}
