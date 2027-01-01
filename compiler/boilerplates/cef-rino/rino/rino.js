import { join } from "jayess:path";
import { getEnv } from "jayess:process";
import { buildStaticSite } from "jayess:rino";

function main() {
  const output = getEnv("JAYESS_BUILD_DIR");
  if (output === null) { buildStaticSite("./rino"); }
  else { buildStaticSite("./rino", join(output, "www")); }
  return 0;
}
