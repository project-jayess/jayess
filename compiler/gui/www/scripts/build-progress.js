const container = document.querySelector("#build-progress");
const meter = document.querySelector("#cargo-progress");
const label = document.querySelector("#cargo-progress-label");

export function hideCargoProgress() {
  container.hidden = true;
}

export function showCargoProgress(percent) {
  container.hidden = false;
  label.textContent = percent === null ? "Cargo compilation" : `Cargo compilation ${percent}%`;
  if (percent === null) meter.removeAttribute("value");
  else meter.value = percent;
}

export function renderCargoProgress(log) {
  let percent;
  const lines = log.split("\n").filter((line) => {
    if (line === "Running Cargo…") percent = null;
    const match = /^Cargo \[[=-]+\] (\d{1,3})%$/.exec(line);
    if (!match) return true;
    percent = Number(match[1]);
    return false;
  });
  if (percent !== undefined) showCargoProgress(percent);
  return lines.join("\n");
}
