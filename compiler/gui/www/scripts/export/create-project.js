import { request } from "./app.js";

const projectForm = document.querySelector("#project-form");
const templateField = document.querySelector("#projectTemplate");
const projectName = document.querySelector("#projectName");
const parentField = document.querySelector("#projectParent");
const projectResult = document.querySelector("#project-result");

request("boilerplates", "", "Loading boilerplates…", (names) => {
  for (const name of names.split("\n").filter(Boolean)) {
    templateField.add(new Option(name, name));
  }
  projectResult.hidden = true;
}, projectResult);

document.querySelector("#pickProjectParent").addEventListener("click", () => {
  request("projectParent", "", "Waiting for selection…", (path) => {
    if (path) parentField.value = path;
    projectResult.hidden = true;
  }, projectResult);
});

projectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const payload = JSON.stringify({
    template: templateField.value,
    name: projectName.value.trim(),
    directory: parentField.value.trim(),
  });
  request("create-project", payload, "Creating project…", (path) => {
    projectResult.textContent = path;
  }, projectResult);
});
