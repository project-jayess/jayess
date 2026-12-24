# MIME helpers

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Import `lookup`, `extension`, `isText`, and `charset` from `jayess:mime`.

- `lookup(pathOrExtension)` uses a compact table for common web, text, image, and WebAssembly files. It accepts extensions with or without a leading dot and paths with either slash style. Matching is case-insensitive. Unknown extensions return `application/octet-stream`.
- `extension(type)` returns the preferred extension with a leading dot, such as `.jpg` for `image/jpeg`. Parameters are ignored. Unknown types return an empty string.
- `isText(type)` recognizes `text/*`, JSON and XML types and suffixes, JavaScript, and TOML.
- `charset(type)` extracts a case-insensitive `charset` parameter as lowercase text, or returns an empty string when absent. Semicolons within double-quoted parameters stay inside those parameters.

Run `node custom-test/mime/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/mime/dist/`.

Run `node custom-test/mime/run-standalone.js` to verify the shared MIME
table and parameter parser through the standalone compiler.
