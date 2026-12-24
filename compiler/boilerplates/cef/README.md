# Jayess Chromium app

This starter uses `jayess:cef` to open a native window with bundled Chromium. Use the native Jayess release on PATH and install a C++ toolchain, CMake, and Ninja. The release includes Cargo and rustc. CEF builds use MSVC on Windows and X11 or XWayland on Linux.

```sh
jayess src/main.js --out-dir dist/cef
```

Open the executable printed by the compiler. On macOS, open the enclosing `.app` bundle. Enter a name and choose **Send to Jayess** to see a reply from the native handler. Edit `src/main.js` for window options and native jobs. Edit `src/site/` for the bundled HTML, CSS, and browser JavaScript.

The first build downloads CEF. Set `CEF_PATH` to reuse a compatible distribution. On Windows, copy the starter to a short project path such as `C:\dev\cef-app`, or pass a short output directory when starting from a nested checkout.

```powershell
jayess src/main.js --out-dir C:\build\cef-app
```

Use a new or empty output directory for each build. Distribute the macOS `.app` as a unit. On Windows and Linux, keep the executable with the staged Chromium libraries, data files, and `locales` directory. On Windows, keep its matching client DLL with the same filename stem.

Run `jayess src/main.js --emit-rust --out-dir temp/rust` to generate a Cargo project without running Cargo or downloading CEF.
