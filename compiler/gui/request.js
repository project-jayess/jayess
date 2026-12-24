import { asString, get, parse } from "jayess:json";
import { compileFile, transpileFile } from "../src/standalone/project.js";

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
