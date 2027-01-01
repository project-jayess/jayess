import { get } from "jayess:array";
import { join } from "jayess:path";
import { getEnv } from "jayess:process";
import { buildStaticSite, devStaticSite } from "jayess:rino";
import { args } from "jayess:system";

function main() {
  if (get(args(), 1) === "--preview") {
    devStaticSite("./rino");
    return 0;
  }
  const output = getEnv("JAYESS_BUILD_DIR");
  if (output === null) { buildStaticSite("./rino"); }
  else { buildStaticSite("./rino", join(output, "www")); }
  return 0;
}
