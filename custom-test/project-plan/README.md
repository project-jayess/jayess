# Package plan probe

Run `jayess dev custom-test/project-plan/package.json` from the repository
root. The first group generates an HTML page, packages it in a WebGUI app,
and prints `WebGUI plan ready`. The concurrent group prints
`Concurrent plan ready`. Set `JAYESS_PLAN_WINDOW=1` in the environment
to open the WebGUI window.
