import { error, print, readStdin } from "jayess:console";
import { stringify, parse } from "jayess:json";
import { gui_build_start, gui_build_status } from "rust:jayess_dev_supervisor";
import { buildFromRequest } from "./request.js";
import { requestedPath } from "../src/standalone/project-settings.js";

export function backgroundBuild(job, payload) {
  if (job === "build-status") { return gui_build_status(); }
  const options = parse(payload);
  if (requestedPath(options, "entry") === "" && requestedPath(options, "packageJson") === "") {
    return `{"state":"failed","text":"Select an entry file or a project package.json"}`;
  }
  const failure = gui_build_start(`{"job":${stringify(job)},"payload":${stringify(payload)}}`);
  return failure === "" ? '{"state":"running","text":""}' : `{"state":"failed","text":${stringify(failure)}}`;
}

export function runGuiBuildWorker() {
  try {
    const request = parse(readStdin());
    print(buildFromRequest(requestedPath(request, "job"), requestedPath(request, "payload")));
    return 0;
  } catch (message) {
    error(`${message}`);
    return 1;
  }
}
