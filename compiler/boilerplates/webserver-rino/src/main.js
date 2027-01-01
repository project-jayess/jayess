import express, { serveRino } from "jayess:express";
import { print } from "jayess:console";
import { parseInt } from "jayess:number";
import { getEnv } from "jayess:process";
import { rinoProject } from "./rino-project.js";

function main() {
  const port = parseInt(getEnv("PORT") ?? "3000");
  if (port === null || port < 0 || port > 65535) {
    print("PORT must be an integer from 0 to 65535.");
    return 1;
  }

  const frontend = rinoProject();
  if (frontend === "") {
    print("Cannot find rino/. Run from the project directory or keep the executable inside the project.");
    return 1;
  }

  const app = express();
  app.get("/health", (req, res) => res.json({ ok: true }));
  app.use(serveRino(frontend));
  return app.listen({ host: "127.0.0.1", port }, (boundPort) => {
    print(`http://127.0.0.1:${boundPort}`);
  });
}
