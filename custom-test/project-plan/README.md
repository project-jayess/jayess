# Package plan probe

Run `jayess build custom-test/project-plan/package.json` from the repository
root. The first group generates an HTML page and packages it in a WebGUI
app. The second group builds a separate worker. Run the two app executables
printed by Jayess to see `WebGUI plan ready` and `Concurrent plan ready`.
Set `JAYESS_PLAN_WINDOW=1` in the environment when running the WebGUI app
to open its window.
