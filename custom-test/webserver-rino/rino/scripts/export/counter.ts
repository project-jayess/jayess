const button = document.querySelector<HTMLButtonElement>("#counter");
let count: number = 0;

button?.addEventListener("click", () => {
  count += 1;
  button.textContent = `Count: ${count}`;
});
