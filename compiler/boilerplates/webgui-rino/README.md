# Jayess WebGUI with Rino

Use the native Jayess compiler on PATH. Install the platform linker and SDK. Windows uses WebView2, macOS uses
WKWebView, and Linux builds need WebKitGTK development libraries and X11
or XWayland.

Run this command from the project root.

```sh
jayess build -o dist/app
```

The root `package.json` builds and runs `rino/rino.js` before building
`src/main.js`. The renderer writes `www/` in the generated build workspace
and the desktop app embeds it. Open the last artifact printed in `dist/app/`
and submit the greeting form.

Edit `rino/pages/`, `rino/components/`, `rino/scripts/export/`, and
`rino/styles/export/` for the frontend and `src/main.js` for the native
handler. Use a new or empty output directory for each build.

