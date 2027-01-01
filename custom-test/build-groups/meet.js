import { statSync, writeNewTextSync } from "jayess:fs";
import { basename, dirname, join } from "jayess:path";
import { getEnv } from "jayess:process";
import { sleep } from "jayess:thread";

function main() {
  const work = getEnv("JAYESS_BUILD_DIR") ?? "";
  if (work === "") { throw "Missing build workspace"; }
  writeNewTextSync(join(work, "ready"), "ready");
  const group = dirname(work);
  const other = basename(group) === "g1" ? "g2" : "g1";
  const marker = join(dirname(group), other, "generated", "ready");
  var retries = 300;
  while (!statSync(marker).isFile && retries > 0) {
    sleep(100);
    retries = retries - 1;
  }
  if (retries === 0) { throw "Build groups did not run concurrently"; }
  writeNewTextSync(join(work, "complete"), "complete");
  return 0;
}
