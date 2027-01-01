import { concat, fromUtf8, length, slice, toArray, toUtf8 } from "jayess:bytes";
import { error } from "jayess:console";
import { getEnv } from "jayess:system";
import { join, stderr } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { cargoPercent, cargoProgressBar } from "./cargo-progress.js";

var commandProgress = false;

export function enableBuildProgress() {
  commandProgress = true;
}

export function showsBuildProgress() {
  return commandProgress || getEnv("JAYESS_GUI_BUILD_PROGRESS") === "1";
}

export function buildProgress(message) {
  if (showsBuildProgress()) { error(message); }
}

function writeLine(bytes, cargo, previous) {
  if (length(bytes) === 0) { return previous; }
  try {
    const line = toUtf8(bytes);
    const percent = cargo ? cargoPercent(line) : -1;
    if (percent < 0) { error(line); }
    else if (percent > previous && percent < 100) {
      error(cargoProgressBar(percent));
      return percent;
    }
  }
  catch (message) { error(`Cannot display build output: ${message}`); }
  return previous;
}

export function collectBuildProcess(child, cargo = false) {
  if (!showsBuildProgress()) { return join(child); }
  const reader = stderr(child);
  var pending = fromUtf8("");
  var percent = -1;
  while (true) {
    const chunk = readChunkSync(reader, 4096);
    if (length(chunk) === 0) { break; }
    var start = 0;
    var end = 0;
    for (const byte of toArray(chunk)) {
      if (byte === 10 || byte === 13) {
        percent = writeLine(concat(pending, slice(chunk, start, end)), cargo, percent);
        pending = fromUtf8("");
        start = end + 1;
      }
      end = end + 1;
    }
    pending = concat(pending, slice(chunk, start));
  }
  writeLine(pending, cargo, percent);
  return join(child);
}
