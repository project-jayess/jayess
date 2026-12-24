# macOS CEF app bundles

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

The compiler can generate macOS app bundles for programs that import
`jayess:cef`. On a compatible macOS host with the CEF prerequisites, use
the native CLI:

```sh
jayess src/main.js --emit-rust -o temp/viewer-rust
jayess src/main.js -o temp/viewer-build
```

The first command emits the Rust project and bundle tool source. The
second builds the app and prints the executable path inside
`Contents/MacOS`. Open the containing `.app` in Finder. A configured
icon is copied into `Contents/Resources`. When versioned artifacts are
enabled, the bundle, executable, and helper names include the version.
[CEF prerequisites](cef.md) · [Release verification status](native-release.md)

The bundle preserves CEF's framework layout, including any relative
symlinks, and includes a helper app for each browser subprocess role.
The helpers reuse the generated executable. In a helper app it initializes
the bundled Chromium sandbox library before loading Chromium.
Follow CEF's signing and notarization instructions when distributing the app.
[CEF sandbox setup](https://chromiumembedded.github.io/cef/sandbox_setup#macos)

Run `node custom-test/cef/run.js --verify` from a macOS desktop session.
The probe checks a request from packed HTML to native Jayess and waits for
the app to exit. It saves the complete bundle under `custom-test/cef/dist/`.

In a Linux guest, the generated bundle tool preserved all 233 files from
CEF 158.0.7's Apple Silicon framework and wrote the five helper apps with
the expected executable metadata. This distribution ships a flat
framework layout. The automated fixture also exercises a versioned
framework with relative symlinks. [CEF build archives](https://cef-builds.spotifycdn.com/index.html)

Both generated projects pass an Apple Silicon Rust target check. Native
launch, page requests, and shutdown on macOS are tracked in the
[checklist](../checklist.md).
