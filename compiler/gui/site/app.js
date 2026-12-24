const form = document.querySelector("form");
const entry = document.querySelector("#entry");
const output = document.querySelector("#output");
const result = document.querySelector("#result");

async function request(job, payload, pending, receive, status = result) {
  const buttons = [...document.querySelectorAll("form button")];
  for (const button of buttons) button.disabled = true;
  status.hidden = false;
  status.dataset.error = "false";
  status.textContent = pending;
  try {
    const reply = await window.jayess.request(job, payload);
    receive(reply);
  } catch (error) {
    status.dataset.error = "true";
    status.textContent = error?.message ?? String(error);
  } finally {
    for (const button of buttons) button.disabled = false;
  }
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
