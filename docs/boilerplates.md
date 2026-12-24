# Jayess starter projects

Copy a starter into its own project and edit its `package.json`.

| Starter | What it runs |
| --- | --- |
| [Web server](../boilerplates/webserver/README.md) | A native HTTP server with `jayess:express` |
| [WebGUI](../boilerplates/webgui/README.md) | A desktop window with a bundled page in the system WebView |
| [CEF](../boilerplates/cef/README.md) | A bundled page and native request handler in Chromium |
| [npm package](../boilerplates/package/README.md) | A Jayess source package that applications can import |

## Manifest settings

Each starter spells out the compiler defaults that can be set explicitly
in `package.json`. The desktop starters set `console` to `false` so they
open without an attached Windows console.

| Field under `jayess` | Starter value and behavior |
| --- | --- |
| `console` | `true` keeps the Windows console. WebGUI and CEF use `false`. |
| `outputName` | `""` uses the compiler's default artifact stem. |
| `versionedArtifacts` | `true` adds the top-level package `version` to the artifact name. |
| `versionedOutputDir` | `false` uses the selected directory as the generated project's root. |
| `dirs` | `[]` adds no partial-class search directories. |
| `rustCrates` | `{}` adds no explicit Rust crate declarations. |
| `projectKind` | `"auto"` lets the entry determine the project type. Set `"shared-library"` to build C ABI exports. |
| `catchExportErrors` | `false` leaves checked status returns disabled. Enable it for a shared library that needs them. |
| `exportParameters`, `exportReturns` | `{}` leaves the shared-library ABI type maps empty. |

Leave `filename`, `icon`, and `cargoManifest` absent to use the entry
path for diagnostics, build without a custom icon, and auto-discover
Cargo manifests. Add those fields as real strings when you need them.
The CLI and GUI select the output directory, manifest override, and
Rust toolchain per invocation. Rust-only output is also a per-build choice.
[Project settings](project-settings.md) · [CLI options](compiler-cli.md) ·
[GUI options](compiler-gui.md)

## Build a starter

Run the following from an app starter with the native compiler on PATH.

```sh
jayess src/main.js --out-dir temp/app
jayess src/main.js --emit-rust --out-dir temp/rust
```

Open the executable path printed by the native build. Use an empty output
directory. CEF applications have additional platform prerequisites.
[Native CLI](compiler-cli.md) · [CEF build and distribution](cef.md#build-and-distribute)

For a Jayess source package, use `npm pack --dry-run` to inspect the package and `npm pack` to create a test tarball. Install that tarball in a Jayess app before publishing. [Package exports](npm-package-exports.md)
