import { join, mutable, push } from "jayess:array";
import { get, parse } from "jayess:json";
import { split, startsWith, trim } from "jayess:string";
import { stringField } from "./json-fields.js";

function renderedDiagnostic(line) {
  if (!startsWith(line, "{")) { return ""; }
  try {
    const event = parse(line);
    if (stringField(event, "reason") !== "compiler-message") { return ""; }
    const message = get(event, "message");
    if (message === null || stringField(message, "level") === "warning") { return ""; }
    return trim(stringField(message, "rendered") ?? stringField(message, "message") ?? "");
  } catch {
    return "";
  }
}

export function cargoFailureMessages(stdout, stderr) {
  const messages = mutable(["Cargo build failed"]);
  if (stderr !== "") { push(messages, stderr); }
  for (const line of split(stdout, "\n")) {
    const diagnostic = renderedDiagnostic(line);
    if (diagnostic !== "") { push(messages, diagnostic); }
  }
  return join(messages, "\n");
}
