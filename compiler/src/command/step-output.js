import { asString, get, kind } from "jayess:json";
import { isAbsolute, join, resolve } from "jayess:path";
import { endsWith, includes, split, startsWith, toLower } from "jayess:string";
import { inside } from "../standalone/source-path.js";

export function stepOutputDirectory(group, step, index, native = false) {
  const configured = kind(step) === "object" ? get(step, "outputDir") : null;
  if (configured === null) { return join(group, native ? `s${index}` : `step-${index}`); }
  const name = asString(configured) ?? "";
  if (name === "" || isAbsolute(name) || startsWith(name, "/") || includes(name, ":") || includes(name, "\\")) {
    throw "A build step's outputDir must be a relative path inside its group";
  }
  for (const component of split(name, "/")) {
    if (component === ".." || endsWith(component, ".") || endsWith(component, " ")) {
      throw "Build step output paths require ordinary directory names";
    }
  }
  const output = resolve(group, name);
  const assets = join(group, "generated");
  if (output === group || !inside(group, output) || stepOutputsOverlap(assets, output)) {
    throw "A build step's outputDir must stay inside its group and avoid generated assets";
  }
  return output;
}

export function stepOutputsOverlap(first, second) {
  const left = toLower(first);
  const right = toLower(second);
  return inside(left, right) || inside(right, left);
}
