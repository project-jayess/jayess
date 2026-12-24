import { waitSync } from "jayess:async";
import { loadDir } from "jayess:cef";
import { openDirectory, openFile } from "jayess:dialog";
import { compilerRequest } from "./request.js";

function main() {
  const window = loadDir("./site", { title: "Jayess Compiler", width: 820, height: 820 });
  window.onRequest((job, payload) => {
    if (job === "entry") {
      return waitSync(openFile({ title: "Select a Jayess entry file", filters: [{ name: "Jayess source", extensions: ["js", "jayess"] }] })) ?? "";
    }
    if (job === "directory") {
      return waitSync(openDirectory({ title: "Select an empty output directory" })) ?? "";
    }
    if (job === "projectParent") {
      return waitSync(openDirectory({ title: "Select a parent directory for the new project" })) ?? "";
    }
    if (job === "toolchain") {
      return waitSync(openDirectory({ title: "Select a Rust toolchain directory" })) ?? "";
    }
    if (job === "packageJson") {
      return waitSync(openFile({ title: "Select package.json", filters: [{ name: "Package manifest", extensions: ["json"] }] })) ?? "";
    }
    if (job === "icon") {
      return waitSync(openFile({ title: "Select an executable icon", filters: [{ name: "Icon images", extensions: ["ico", "png", "jpg", "jpeg", "gif", "bmp", "webp", "tif", "tiff", "pnm", "tga"] }] })) ?? "";
    }
    return compilerRequest(job, payload);
  });
  return 0;
}
