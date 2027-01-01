# Jayess

Jayess is a JavaScript-like language for native applications. This repository is
the home of the native Jayess compiler. The CLI and CEF GUI build applications
using embedded Cargo and rustc. [Use the CLI](docs/compiler-cli.md) ·
[Use the GUI](docs/compiler-gui.md)

Start a project with `jayess boilerplate general my-app ./projects` or use
**Create project** in the GUI. [Starter projects](docs/boilerplates.md)

Use `jayess build` for projects that declare ordered or concurrent build
steps in `package.json`. [Build plans](docs/project-settings.md#build-plan)

The GUI download supports both the desktop window and terminal commands.
Launch it without arguments for the window, or pass the same arguments as
the standalone CLI. [Run the GUI from a terminal](docs/compiler-gui.md#use-the-gui-executable-from-a-terminal)

Select **Documentation** in the compiler window to open the bundled guides
and language reference offline.

Use `jayess dev package.json` for a project plan or `jayess dev src/main.js`
for a single entry. Use
`jayess:rino` for static sites with a browser preview and automatic reload.
[Development mode](docs/dev-mode.md) · [Rino](docs/rino.md)

Use `rust:` imports for Cargo crates and `lib:` imports for compiled native
libraries that export C ABI functions. [Native library imports](docs/native-libraries.md)

## Repository layout

- [compiler/src](compiler/src) contains the native CLI entry point in
  `main.js`, the compiler library written in Jayess in `standalone/`, and
  the imported JavaScript compiler used as a behavioral reference.
- [compiler/gui](compiler/gui) contains the Jayess CEF desktop entry point and its page.
- [test](test) and [custom-test](custom-test)
  contain automated tests and manual probes. See
  [testing built executables](docs/testing-built-executables.md) to run
  them against the CLI and GUI in `dist/`.
- `compiler/vendor/rust` pins upstream Rust as a Git submodule. Jayess code and
  integration live outside that checkout.
- [scripts](scripts) holds the maintainer scripts that build, package, and publish
  the native command and its GUI bundles for GitHub Releases.

For upstream Rust development, initialize the pinned checkout after cloning.
Source builds of the compiler can use the installed Rust toolchain.

```sh
git submodule update --init --recursive compiler/vendor/rust
```

## Build the compiler

Building from source requires a development Rust toolchain with Cargo and
rustc on PATH. The build runs in Windows PowerShell on Windows and Bash
on Linux and macOS. Node.js and npm are optional for the build commands.

The native CLI and CEF launcher each integrate Cargo, rustc, and the host
standard library from the pinned upstream Rust revision. A released
executable can build a Jayess application without a separate Rust or Node.js
installation. It still uses the platform linker and SDK. Use MSVC Build Tools
on Windows, a C compiler and linker on Linux, or Xcode Command Line Tools on
macOS. [Integrated Rust toolchain](docs/integrated-toolchain.md)

### CLI

Run the build from the repository root. The scripts look for the host CLI
in `dist/` or on PATH. Set `JAYESS_COMPILER` to use a native compiler from
another location. On a fresh clone, get the host CLI from a
[previous GitHub release](https://github.com/project-jayess/jayess/releases).

| Command               | Target                               | Output                                                                |
| --------------------- | ------------------------------------ | --------------------------------------------------------------------- |
| `npm run build`       | Detects the host OS and architecture | Matching CLI executable in `dist/`                                    |
| `npm run build:win64` | Windows x64 (MSVC)                   | `dist/jayess-<version>-windows-x64.exe`                               |
| `npm run build:deb64` | Linux x64 (GNU)                      | `dist/jayess-<version>-linux-x64`                                     |
| `npm run build:arm64` | Linux ARM64 (GNU)                    | `dist/jayess-<version>-linux-arm64`                                   |
| `npm run build:mac`   | macOS ARM64 or Intel on an Intel Mac | `dist/jayess-<version>-<platform>` using `macos-arm64` or `macos-x64` |

The named commands select the Rust target. For a cross-build, install that
Rust target and configure its linker and SDK for Cargo first.
The build prints the compiler path, with the version and platform in the
filename for GitHub release downloads.
Set the release version in the root `package.json`. The same value is
embedded in the CLI for `jayess --version`.

### CEF desktop GUI

Run `npm run build:gui` on the target desktop host. It renders
`compiler/gui/www/` with `jayess:rino`, embeds the generated assets in the
CEF application, and stages the GUI under
`dist/jayess-gui-<version>-<platform>/`.
The build also writes `dist/jayess-gui-<version>-<platform>.zip` with the complete
bundle. Install the `zip` command for Linux and macOS GUI builds.

| Platform | Launch path |
| --- | --- |
| Windows x64 | `dist/jayess-gui-<version>-windows-x64/jayess-gui-<version>-windows-x64.exe` |
| Linux x64 | `dist/jayess-gui-<version>-linux-x64/jayess-gui-<version>-linux-x64` |

Keep the contents of the GUI bundle together, including `runtime/` on Windows.
Linux requires an X11 or XWayland
session. Follow the [Linux bundle installation](docs/compiler-gui.md#install-the-linux-bundle)
for runtime libraries and the Chromium sandbox. CEF builds use CMake,
Ninja, and a C++ toolchain.
[GUI build guide](docs/compiler-gui.md) · [CEF prerequisites](docs/cef.md)

### Build without Node.js

Start with a native Jayess executable for your host. Put it on `PATH`,
set `JAYESS_COMPILER` to its path, or put it in the host directory under
`dist/`. From the repository root, use the shell for your system.

```sh
bash scripts/build.sh
bash scripts/build.sh gui
```

On Windows:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 host
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 gui
```

Both entry points accept the target names `win64`, `deb64`, `arm64`,
`mac`, `mac-arm64`, and `mac-x64`. They print the staged artifact path and
integrate the pinned Rust payload. The GUI build also requires CEF build
tools and stages the browser assets. The npm scripts dispatch to the same
shell commands.
[Compiler architecture](docs/compiler-architecture.md)

To select another Rust installation for a native build, pass `--toolchain system`
for the toolchain on PATH or `--toolchain <directory>` for a directory containing
`bin/cargo` and `bin/rustc`. The GUI exposes the same setting under
**Compiler options**.

## Distribute the release

Attach the versioned CLI executables and GUI ZIPs from `dist/` to a
[GitHub release](https://github.com/project-jayess/jayess/releases).
Download the asset for your OS and CPU. Run the CLI executable directly,
or extract the GUI ZIP and follow the platform's launch instructions.
[Build and verify release assets](docs/native-release.md)

See the [language specification](Jayess.md), [documentation index](docs/overview.md),
and [implementation checklist](checklist.md).
