# Jayess web server with Rino

Use the native Jayess compiler on PATH and install the platform linker and
SDK. Run this command from the project root.

```sh
jayess build -o dist/server
```

Run the executable from the project root or from its build directory. Open
the address it prints. `jayess:express` serves `/health` and mounts the live
Rino frontend on the same listener. The middleware renders `rino/` in memory
and reloads the browser after source edits. Set the `PORT`
environment variable to change the default of 3000, or set it to 0 for a
free port.

Edit `rino/pages/`, `rino/components/`, `rino/scripts/export/`, and
`rino/styles/export/` for the frontend. Use a new or empty output directory
when rebuilding the server executable. If you build outside the project,
launch the executable from the project root so it can find `rino/`.
