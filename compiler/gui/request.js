import { asString, get, parse } from "jayess:json";
import { compileFile, transpileFile } from "../src/standalone/project.js";
import { boilerplateNames, createBoilerplate } from "../src/boilerplates/create.js";

export function compilerRequest(job, payload) {
  if (job === "boilerplates") { return boilerplateNames(); }
  if (job === "create-project") {
    const request = parse(payload);
    const template = asString(get(request, "template")) ?? "";
    const name = asString(get(request, "name")) ?? "";
    const directory = asString(get(request, "directory")) ?? "";
    if (name === "" || directory === "") { throw "Provide a project name and parent directory"; }
    return createBoilerplate(template, name, directory);
  }
  return buildFromRequest(job, payload);
}

export function buildFromRequest(job, payload) {
  if (job !== "build" && job !== "emit-rust") { throw "Unknown compiler request"; }
  const request = parse(payload);
  const entry = asString(get(request, "entry")) ?? "";
  const output = asString(get(request, "output")) ?? "";
  if (entry === "" || output === "") { throw "Provide an entry file and an empty output directory"; }
  if (job === "emit-rust") {
    const generated = transpileFile(entry, output, request);
    return generated.manifestPath;
  }
  const built = compileFile(entry, output, request);
  return built.bundlePath ?? built.executablePath ?? built.libraryPath ?? built.manifestPath;
}
