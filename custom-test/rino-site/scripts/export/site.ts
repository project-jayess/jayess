import { label } from "../label.js";

export function sayHello(): void {
  document.querySelector("button").textContent = label();
}
