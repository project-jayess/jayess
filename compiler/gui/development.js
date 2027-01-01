import { error } from "jayess:console";
import { asString, get, parse } from "jayess:json";
import { runDevelopment } from "../src/dev/native.js";
import { dev_session_start, dev_session_status, dev_session_stop, dev_worker_request } from "rust:jayess_dev_supervisor";

export function developmentRequest(job, payload) {
  if (job === "dev-start") {
    const failure = dev_session_start(payload);
    if (failure !== "") { throw failure; }
  }
  if (job === "dev-stop") { dev_session_stop(); }
  return dev_session_status();
}

export function runDevelopmentWorker() {
  try {
    const options = parse(dev_worker_request());
    const entry = asString(get(options, "entry")) ?? "";
    const output = asString(get(options, "output")) ?? "";
    if (entry === "" || output === "") { throw "Provide an entry file and output directory"; }
    return runDevelopment({ entry, output, options, watchInclude: "", watchExclude: "" });
  } catch (message) {
    error(`[jayess] ${message}`);
    return 1;
  }
}
