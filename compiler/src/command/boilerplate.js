import { get, length } from "jayess:array";
import { print } from "jayess:console";
import { boilerplateNames, createBoilerplate } from "../boilerplates/create.js";

export function runBoilerplateCommand(args) {
  if (get(args, 1) !== "boilerplate") { return false; }
  const template = get(args, 2) ?? "";
  if (template === "" || template === "--help" || template === "-h") {
    print(`Usage: jayess boilerplate <template> [projectName] [dirpath]\n\nTemplates:\n${boilerplateNames()}`);
    return true;
  }
  if (length(args) > 5) { throw "Usage: jayess boilerplate <template> [projectName] [dirpath]"; }
  const name = get(args, 3) ?? "";
  const directory = get(args, 4) ?? "";
  print(createBoilerplate(template, name === "" ? template : name, directory === "" ? "." : directory));
  return true;
}
