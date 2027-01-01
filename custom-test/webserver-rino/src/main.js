import express, { serveRino } from "jayess:express";
import { print } from "jayess:console";
import { rinoProject } from "./rino-project.js";

function main() {
  const frontend = rinoProject();
  if (frontend === "") { throw "Cannot find rino/"; }
  const app = express();
  app.use(serveRino(frontend));
  app.get("/health", (req, res) => res.json({ ok: true }));
  return app.listen({ host: "127.0.0.1", port: 0 }, (port) => {
    print(`http://127.0.0.1:${port}`);
  });
}
