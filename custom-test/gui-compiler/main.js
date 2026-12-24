import { print } from "jayess:console";
import { getEnv } from "jayess:process";
import { buildFromRequest } from "../../compiler/gui/request.js";

function main() {
  const job = getEnv("JAYESS_GUI_PROBE_JOB") ?? "";
  const request = getEnv("JAYESS_GUI_PROBE_REQUEST") ?? "";
  print(buildFromRequest(job, request));
  return 0;
}
