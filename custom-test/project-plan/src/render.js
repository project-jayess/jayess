import { createDirectorySync, readTextSync, writeNewTextSync } from "jayess:fs";
import { join } from "jayess:path";
import { getEnv } from "jayess:process";

function main() {
  const assets = getEnv("JAYESS_BUILD_DIR");
  if (assets === null) { throw "Run this helper through package.json"; }
  const www = join(assets, "www");
  createDirectorySync(www);
  writeNewTextSync(join(www, "index.html"), readTextSync("www-source/index.html"));
  return 0;
}
