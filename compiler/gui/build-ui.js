import { get } from "jayess:array";
import { print } from "jayess:console";
import { realPathSync, writeNewTextSync } from "jayess:fs";
import { stringify } from "jayess:json";
import { isAbsolute, join, relative, resolve } from "jayess:path";
import { buildStaticSite, devStaticSite } from "jayess:rino";
import { replaceAll } from "jayess:string";
import { args } from "jayess:system";
import { buildDocumentation } from "./build-documentation.js";

function desktopEntry(source) {
  return `import { loadDir } from "jayess:cef";
import { handleWindowRequest, runCommandIfRequested } from ${stringify(source)};

function main() {
  const status = runCommandIfRequested();
  if (status !== null) { return status; }
  const window = loadDir("./www", { title: "Jayess Compiler", width: 820, height: 820 });
  window.onRequest((job, payload) => {
    if (job === "documentation") {
      loadDir("./documentation", { title: "Jayess Documentation", width: 1000, height: 820 });
      return "";
    }
    return handleWindowRequest(job, payload);
  });
  return 0;
}
`;
}

function main() {
  const argv = args();
  const gui = get(argv, 1) ?? "";
  const output = get(argv, 2) ?? "";
  if (gui === "" || output === "") { throw "Usage: build-ui <compiler/gui> <output directory | --preview>"; }
  const www = join(gui, "www");
  if (output === "--preview") {
    devStaticSite(www);
    return 0;
  }
  buildStaticSite(www, join(output, "www"));
  const stage = realPathSync(output);
  buildDocumentation(resolve(gui, "../.."), join(gui, "documentation"), stage);
  const source = relative(stage, realPathSync(join(gui, "main.js")));
  if (isAbsolute(source)) { throw "The GUI source and its stage directory must share a volume"; }
  const entry = join(stage, "main.js");
  writeNewTextSync(entry, desktopEntry(`./${replaceAll(source, "\\", "/")}`));
  print(entry);
  return 0;
}
