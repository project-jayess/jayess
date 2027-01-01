import { error } from "jayess:console";
import { parse } from "jayess:json";
import { runDevelopment } from "../src/dev/native.js";
import { requestedPath } from "../src/standalone/project-settings.js";
import { dev_session_start, dev_session_status, dev_session_stop, dev_worker_request } from "rust:jayess_dev_supervisor";

export function developmentRequest(job, payload) {
  if (job === "dev-start") {
    const options = parse(payload);
    if (requestedPath(options, "entry") === "" && requestedPath(options, "packageJson") === "") {
      throw "Select an entry file or a project package.json";
    }
    const failure = dev_session_start(payload);
    if (failure !== "") { throw failure; }
  }
  if (job === "dev-stop") { dev_session_stop(); }
  return dev_session_status();
}

export function runDevelopmentWorker() {
  try {
    const options = parse(dev_worker_request());
    const entry = requestedPath(options, "entry");
    const output = requestedPath(options, "output");
    return runDevelopment({ entry, output, options, watchInclude: "", watchExclude: "" });
  } catch (message) {
    error(`[jayess] ${message}`);
    return 1;
  }
}
