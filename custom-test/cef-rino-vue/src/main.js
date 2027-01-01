import { get } from "jayess:array";
import { loadDir } from "jayess:cef";
import { writeNewTextSync } from "jayess:fs";
import { args } from "jayess:system";

function main() {
  const report = get(args(), 1) ?? "";
  const window = loadDir("../www", { title: "Rino Vue CEF", width: 580, height: 380 });
  window.onRequest((job, result) => {
    if (job === "mode") { return report === "" ? "manual" : "verify"; }
    if (job === "verify" && report !== "") {
      writeNewTextSync(report, result);
    }
    return "Received";
  });
  return 0;
}
