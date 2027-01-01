import { lstatSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { asString, get } from "jayess:json";
import { includes, slice, toUpper } from "jayess:string";

export function checkedOutputName(name) {
  if (name === "") { return name; }
  const letters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  if (!includes(letters, slice(name, 0, 1))) { throw "outputName must start with a letter or number"; }
  for (const char of name) {
    if (!includes(`${letters}-_`, char)) { throw "outputName accepts letters, numbers, hyphens, and underscores"; }
  }
  const upper = toUpper(name);
  for (const reserved of ["CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
    "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9"]) {
    if (upper === reserved) { throw "outputName is a reserved Windows filename"; }
  }
  return name;
}

export function selectedOutputDirectory(requested, manifest, settings, fallback = "dist") {
  if (requested !== "") { return resolve(requested); }
  const root = manifest === "" ? resolve(".") : dirname(manifest);
  const configured = get(settings, "outputDir");
  if (configured === null) { return join(root, fallback); }
  const directory = asString(configured) ?? "";
  if (directory === "") { throw "jayess.outputDir must be a nonempty directory path"; }
  return resolve(root, directory);
}

export function projectDirectory(directory, versioned, version) {
  if (!versioned) { return directory; }
  const root = resolve(directory);
  const metadata = lstatSync(root);
  if (metadata.exists && (!metadata.isDirectory || metadata.isSymbolicLink)) {
    throw "Compiler output must be a real directory";
  }
  return join(root, version);
}
