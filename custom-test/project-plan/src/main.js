import { print } from "jayess:console";
import { getEnv } from "jayess:process";
import { loadDir } from "jayess:webgui";

function main() {
  if (getEnv("JAYESS_PLAN_WINDOW") === "1") { loadDir("../www", { title: "Package plan probe" }); }
  print("WebGUI plan ready");
  return 0;
}
