import { greeting } from "rino-greeting";
import { punctuation } from "rino-greeting/subpath";
import message from "rino-message";

const { label } = await import("../lazy.js");
document.querySelector("main").textContent = `${greeting} ${message}${punctuation} ${label}`;
