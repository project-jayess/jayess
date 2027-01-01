import { get } from "jayess:array";
import { print } from "jayess:console";
import { args } from "jayess:system";
import { buildStaticSite, devStaticSite } from "jayess:rino";

function main() {
  const argv = args();
  const project = get(argv, 2) ?? ".";
  const command = get(argv, 1) ?? "preview";
  if (command === "build") {
    print(buildStaticSite(project, get(argv, 3) ?? "./build"));
  } else if (command === "generate") {
    print(buildStaticSite(project));
  } else if (command === "preview-config") {
    devStaticSite(project);
  } else {
    devStaticSite(project, 0);
  }
  return 0;
}
