const developmentPanel = document.querySelector("#development");
const developmentStart = document.querySelector("#dev-start");
const developmentStop = document.querySelector("#dev-stop");
const developmentState = document.querySelector("#dev-state");
const developmentLog = document.querySelector("#dev-log");

const developmentLabels = {
  running: "Watching for changes",
  stopping: "Stopping…",
  stopped: "Development session stopped",
  failed: "Development session exited with an error",
};
let developmentPoll;
let developmentRequestId = 0;
let developmentBusy = false;
let developmentActive = false;

function showDevelopment({ state, log }) {
  developmentPanel.hidden = state === "idle";
  developmentActive = state === "running" || state === "stopping";
  developmentStart.hidden = developmentActive;
  developmentStop.hidden = !developmentActive || state === "stopping";
  developmentState.textContent = developmentLabels[state] ?? "";
  if (developmentLog.textContent !== log) {
    const follow = developmentLog.scrollHeight - developmentLog.scrollTop - developmentLog.clientHeight < 8;
    developmentLog.textContent = log;
    if (follow) developmentLog.scrollTop = developmentLog.scrollHeight;
  }
}

async function updateDevelopment(job, payload = "") {
  clearTimeout(developmentPoll);
  const id = ++developmentRequestId;
  try {
    const reply = await window.jayess.request(job, payload);
    if (id === developmentRequestId) showDevelopment(JSON.parse(reply));
  } catch (error) {
    if (id === developmentRequestId) developmentState.textContent = error?.message ?? String(error);
  } finally {
    if (id === developmentRequestId && developmentActive) {
      developmentPoll = setTimeout(() => updateDevelopment("dev-status"), 400);
    }
  }
}

export async function startDevelopment(options) {
  if (developmentBusy || developmentActive) return;
  developmentBusy = true;
  developmentPanel.hidden = false;
  developmentState.textContent = "Starting development…";
  developmentLog.textContent = "";
  try {
    await updateDevelopment("dev-start", JSON.stringify(options));
  } finally {
    developmentBusy = false;
  }
}

developmentStop.addEventListener("click", async () => {
  if (developmentBusy || !developmentActive) return;
  developmentBusy = true;
  try {
    await updateDevelopment("dev-stop");
  } finally {
    developmentBusy = false;
  }
});

if (window.jayess) updateDevelopment("dev-status");
