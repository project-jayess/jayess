import { get } from "jayess:array";
import { floor } from "jayess:math";
import { parseInt } from "jayess:number";
import { repeat, split, startsWith, trim } from "jayess:string";

export function cargoPercent(line) {
  const text = trim(line);
  if (!startsWith(text, "Building [")) { return -1; }
  const units = trim(get(split(text, "]"), 1) ?? "");
  const counts = split(get(split(units, ":"), 0) ?? "", "/");
  const completed = parseInt(get(counts, 0) ?? "") ?? -1;
  const total = parseInt(get(counts, 1) ?? "") ?? 0;
  if (!(total > 0 && completed >= 0 && completed <= total)) { return -1; }
  return floor(100 * completed / total);
}

export function cargoProgressBar(percent) {
  const filled = floor(percent / 5);
  return `Cargo [${repeat("=", filled)}${repeat("-", 20 - filled)}] ${percent}%`;
}
