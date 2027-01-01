# Jayess starter projects

The native CLI and GUI include these starters. They create a project
directory and set the `name` in its `package.json`.

| Starter | What it runs |
| --- | --- |
| [`webserver`](../compiler/boilerplates/webserver/README.md) | A native HTTP server with `jayess:express` |
| [`webserver-rino`](../compiler/boilerplates/webserver-rino/README.md) | An Express server with live Rino pages |
| [`webgui`](../compiler/boilerplates/webgui/README.md) | A desktop window with a bundled page in the system WebView |
| [`webgui-rino`](../compiler/boilerplates/webgui-rino/README.md) | A Rino frontend bundled in the system WebView |
| [`cef`](../compiler/boilerplates/cef/README.md) | A bundled page and native request handler in Chromium |
| [`cef-rino`](../compiler/boilerplates/cef-rino/README.md) | A Rino frontend and native request handler in Chromium |
| [`general`](../compiler/boilerplates/general/README.md) | A minimal native executable with a `main()` entry point |
| [`package`](../compiler/boilerplates/package/README.md) | A Jayess source package that applications can import |

## Create a project

```sh
jayess boilerplate --help
jayess boilerplate general
jayess boilerplate cef
jayess boilerplate cef my-app ./subdirectory
```

The creation commands make `./general`, `./cef`, and
`./subdirectory/my-app`, respectively. If you want the default project name with an
explicit parent, pass an empty name, as in
`jayess boilerplate cef "" ./subdirectory`.
Use a lowercase name beginning with a letter or digit. Later characters
can also include hyphens and underscores. The name is limited to 214
characters and must be valid as a Windows directory name. Jayess creates
missing parent directories and rejects an existing project directory.

In the GUI, open **Create project**, choose a boilerplate, enter a project
name, and enter or browse for the parent directory. Select **Create
project**. The result shows the path to your new folder.

The compiler copies the embedded starter files. Creating a project
requires neither an installed Rust toolchain nor Node.js.

## Manifest settings

Starter manifests include common compiler settings. The desktop starters
set `console` to `false` so they open without an attached Windows console.

| Field under `jayess` | Starter value and behavior |
| --- | --- |
| `console` | `true` keeps the Windows console. WebGUI and CEF use `false`. |
| `outputName` | `""` uses the compiler's default artifact stem. |
| `outputDir` | Optional output directory relative to the manifest for a single entry, or a deliverable subdirectory in a plan. Native output defaults to `dist/`. |
| `versionedArtifacts` | `true` adds the top-level package `version` to the artifact name. |
| `versionedOutputDir` | `false` uses the selected directory as the generated project's root. |
| `dirs` | `[]` adds no partial-class search directories. |
| `rustCrates` | `{}` adds no explicit Rust crate declarations. |
| `entry`, `run` | Build steps in a `jayess` array can compile an entry and optionally run it before the next step. |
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

For `cef`, `webgui`, `webserver`, and `general`, run the following from
the project root with the native compiler on PATH.

```sh
jayess src/main.js --out-dir temp/app
jayess src/main.js --emit-rust --out-dir temp/rust
```

Open the executable path printed by the native build. Use an empty output
directory. CEF applications have additional platform prerequisites.
[Native CLI](compiler-cli.md) · [CEF build and distribution](cef.md#build-and-distribute)

## Build a Rino starter

Create a project such as `jayess boilerplate cef-rino my-app` and run this
command from the new project root.

```sh
jayess build -o dist/app
```

The desktops use an ordered `jayess` array in the root `package.json`.
The first step builds and runs `rino/rino.js` to render the frontend. The
second step builds `src/main.js` and embeds the resulting `www/`.
For `webserver-rino`, run the executable from the project root or its build
directory within the project. Express serves API routes alongside the Rino
middleware, which renders `rino/` in memory and reloads after source edits.
Use a new or empty build directory each time.
[Build plans](project-settings.md#build-plan)
[Rino documentation](rino.md)

For a Jayess source package, use `npm pack --dry-run` to inspect the package and `npm pack` to create a test tarball. Install that tarball in a Jayess app before publishing. [Package exports](npm-package-exports.md)
