# Jayess CEF with Rino

Use the native Jayess compiler on PATH. Install a C++ toolchain, CMake, and Ninja. CEF uses MSVC on Windows and X11 or XWayland on Linux.

Run this command from the project root.

```sh
jayess build -o dist/app
```

The root `package.json` builds and runs `rino/rino.js` before building
`src/main.js`. The renderer writes `www/` in the generated build workspace
and the desktop app embeds it. Open the last artifact printed in `dist/app/`
and submit the greeting form. On macOS, open the enclosing `.app` bundle.
Keep the Chromium runtime files beside the app on Windows and Linux.

Edit `rino/pages/`, `rino/components/`, `rino/scripts/export/`, and
`rino/styles/export/` for the frontend and `src/main.js` for the native
handler. Use a new or empty output directory for each build.

The first app build downloads CEF. Set `CEF_PATH` to an existing compatible
CEF distribution to reuse it. On Windows, use short project and output paths.
