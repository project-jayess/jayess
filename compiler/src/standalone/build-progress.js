import { concat, fromUtf8, length, slice, toArray, toUtf8 } from "jayess:bytes";
import { error } from "jayess:console";
import { getEnv } from "jayess:system";
import { join, stderr } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";

export function showsBuildProgress() {
  return getEnv("JAYESS_GUI_BUILD_PROGRESS") === "1";
}

export function buildProgress(message) {
  if (showsBuildProgress()) { error(message); }
}

function writeLine(bytes) {
  if (length(bytes) === 0) { return; }
  try { error(toUtf8(bytes)); }
  catch (message) { error(`Cannot display build output: ${message}`); }
}

export function collectBuildProcess(child) {
  if (!showsBuildProgress()) { return join(child); }
  const reader = stderr(child);
  var pending = fromUtf8("");
  while (true) {
    const chunk = readChunkSync(reader, 4096);
    if (length(chunk) === 0) { break; }
    var start = 0;
    var end = 0;
    for (const byte of toArray(chunk)) {
      if (byte === 10) {
        writeLine(concat(pending, slice(chunk, start, end)));
        pending = fromUtf8("");
        start = end + 1;
      }
      end = end + 1;
    }
    pending = concat(pending, slice(chunk, start));
  }
  writeLine(pending);
  return join(child);
}
