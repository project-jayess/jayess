import { writeNewTextSync } from "jayess:fs";
import { join } from "jayess:path";
import { join as textJoin } from "jayess:array";
import { copySync } from "jayess:stream";
import { quote } from "./rust-text.js";
import { iconBuildSources } from "../rust/application-icon-build.js";
import { windowsBootstrapBuildSource, windowsResourceBuildSources } from "../rust/windows-resource-build.js";
import { windowsVersionSource } from "../rust/windows-version-build.js";
import { cefLinkerSetup } from "../rust/cef-build.js";

function stageIcon(directory, icon, cef) {
  const filename = textJoin(["jayess_app_icon", icon.extension], "");
  copySync(icon.filename, join(directory, filename));
  for (const source of iconBuildSources(icon.extension === ".ico", cef)) {
    writeNewTextSync(join(directory, source.filename), source.source);
  }
  return filename;
}

export function writeApplicationBuild(sources, icon, cef, consoleEnabled, identity) {
  const metadata = identity.name !== "";
  const iconFile = icon.filename === "" ? "" : stageIcon(sources, icon, cef);
  const resources = iconFile !== "" || metadata;
  if (!resources && !cef) { return; }
  if (resources) {
    for (const source of windowsResourceBuildSources(cef)) {
      writeNewTextSync(join(sources, source.filename), source.source);
    }
    if (cef) { writeNewTextSync(join(sources, windowsBootstrapBuildSource.filename), windowsBootstrapBuildSource.source); }
  }
  if (metadata) { writeNewTextSync(join(sources, "jayess_windows_version.rs"), windowsVersionSource(cef)); }
  const version = metadata
    ? textJoin(["    let version = jayess_windows_version::encode(", quote(identity.name), ", ", quote(identity.version), ");\n"], "") : "";
  const iconCall = iconFile === "" ? "" : textJoin(["    jayess_icon_build::embed(",
    quote(textJoin(["src/", iconFile], "")), metadata ? ", &version);\n" : ", &[]);\n"], "");
  const build = textJoin([resources ? "mod jayess_windows_resources;\n" : "",
    iconFile === "" ? "" : "mod jayess_icon_build;\n", metadata ? "mod jayess_windows_version;\n" : "",
    "fn main() {\n", version, iconCall,
    metadata && iconFile === "" && !cef ? "    jayess_windows_version::link(&version);\n" : "",
    cef ? cefLinkerSetup(consoleEnabled, iconFile, metadata) : "", "}\n"], "");
  writeNewTextSync(join(sources, "jayess_native_build.rs"), build);
}
