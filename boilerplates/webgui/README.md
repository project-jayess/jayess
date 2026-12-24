# Jayess WebGUI app

This starter uses `jayess:webgui` to open a native window with the operating system's WebView. Use the native Jayess release on PATH and install the platform linker and SDK. The release includes Cargo and rustc. Windows uses WebView2, macOS uses WKWebView, and Linux builds need WebKitGTK development libraries and an X11 session or XWayland.

```sh
jayess src/main.js --out-dir dist/webgui
```

Open the executable printed by the compiler. Enter a name and choose **Send to Jayess**. The page calls `window.jayess.request()` and displays the greeting returned by the native handler.

- Edit `src/main.js` to set window options or add native request handlers.
- Edit `src/site/` to change the HTML, CSS, and browser JavaScript. `loadDir()` bundles the directory in the executable.

Use a new or empty output directory for each build. To generate a Cargo project without compiling, run `jayess src/main.js --emit-rust --out-dir temp/rust`.
