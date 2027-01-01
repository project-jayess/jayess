import { get, keys, parse, stringify } from "jayess:json";
import { join, mutable, push } from "jayess:array";
import { extname } from "jayess:path";
import { toLower } from "jayess:string";
import { requestedPath } from "../standalone/project-settings.js";

export function isPackageInput(path) {
  return toLower(extname(path)) === ".json";
}

export function withPackageInput(path, options) {
  if (requestedPath(options, "packageJson") !== "") { throw "Provide the package manifest once"; }
  const fields = mutable([`"packageJson":${stringify(path)}`]);
  for (const key of keys(options)) {
    if (key !== "packageJson") { push(fields, `${stringify(key)}:${stringify(get(options, key))}`); }
  }
  return parse(`{${join(fields, ",")}}`);
}
