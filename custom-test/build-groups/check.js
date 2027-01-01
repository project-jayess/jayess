import { statSync, writeNewTextSync } from "jayess:fs";
import { join } from "jayess:path";
import { getEnv } from "jayess:process";

function main() {
  const work = getEnv("JAYESS_BUILD_DIR") ?? "";
  if (work === "" || !statSync(join(work, "complete")).isFile) { throw "Previous build step did not finish"; }
  writeNewTextSync(join(work, "checked"), "checked");
  return 0;
}
