import { get } from "jayess:array";
import { statSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { argv } from "jayess:process";

function findRino(directory) {
  var current = directory;
  while (true) {
    const site = join(current, "rino");
    if (statSync(site).isDirectory) { return site; }
    const parent = dirname(current);
    if (parent === current) { return ""; }
    current = parent;
  }
}

export function rinoProject() {
  const executable = get(argv(), 0) ?? "";
  const site = executable === "" ? "" : findRino(dirname(resolve(executable)));
  return site === "" ? findRino(resolve(".")) : site;
}
