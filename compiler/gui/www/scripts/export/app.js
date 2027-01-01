import { hideCargoProgress, renderCargoProgress, showCargoProgress } from "../build-progress.js";

const form = document.querySelector("form");
const entry = document.querySelector("#entry");
const output = document.querySelector("#output");
const result = document.querySelector("#result");
const documentation = document.querySelector("#documentation");

documentation.addEventListener("click", async () => {
  documentation.disabled = true;
  try {
    await window.jayess.request("documentation", "");
  } catch (error) {
    result.dataset.error = "true";
    result.textContent = error?.message ?? String(error);
  } finally {
    documentation.disabled = false;
  }
});

export async function request(job, payload, pending, receive, status = result) {
  const buttons = [...document.querySelectorAll("form button")];
  for (const button of buttons) button.disabled = true;
  status.hidden = false;
  status.dataset.error = "false";
  status.textContent = pending;
  if (status === result) hideCargoProgress();
  try {
    const reply = job === "build" || job === "emit-rust"
      ? await runBuild(job, payload, status, pending) : await window.jayess.request(job, payload);
    receive(reply);
  } catch (error) {
    if (status === result) hideCargoProgress();
    status.dataset.error = "true";
    status.textContent = error?.message ?? String(error);
  } finally {
    for (const button of buttons) button.disabled = false;
  }
}

async function runBuild(job, payload, status, pending) {
  const started = Date.now();
  if (job === "build") showCargoProgress(null);
  let reply = JSON.parse(await window.jayess.request(job, payload));
  while (reply.state === "running") {
    const elapsed = Math.floor((Date.now() - started) / 1000);
    const heading = `${pending} (${elapsed}s)`;
    const log = renderCargoProgress(reply.text);
    status.textContent = log ? `${heading}\n\n${log}` : heading;
    status.scrollTop = status.scrollHeight;
    await new Promise(resolve => setTimeout(resolve, 300));
    reply = JSON.parse(await window.jayess.request("build-status", ""));
  }
  if (reply.state !== "finished") throw new Error(renderCargoProgress(reply.text) || "The compiler build stopped.");
  if (job === "build") showCargoProgress(100);
  return reply.text;
}

for (const button of form.querySelectorAll("[data-picker]")) {
  button.addEventListener("click", () => {
    const job = button.dataset.picker;
    const field = job === "directory" ? output : document.getElementById(job);
    request(job, "", "Waiting for selection…", (path) => {
      if (path) field.value = path;
      result.textContent = "Ready";
    });
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const job = event.submitter?.value ?? "build";
  const options = { entry: entry.value.trim(), output: output.value.trim() };
  for (const name of ["outputName", "packageJson", "icon", "toolchain"]) {
    const value = document.getElementById(name).value.trim();
    if (value) options[name] = value;
  }
  for (const name of ["versionedArtifacts", "versionedOutputDir"]) {
    const value = document.getElementById(name).value;
    if (value) options[name] = value === "true";
  }
  const pending = job === "build" ? "Building native program…" : "Transpiling into Rust…";
  request(job, JSON.stringify(options), pending, (path) => { result.textContent = path; });
});
