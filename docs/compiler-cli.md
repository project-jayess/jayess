# Native Jayess CLI

Use `jayess boilerplate <template> [projectName] [dirpath]` to create a
starter project. Run `jayess boilerplate --help` for the available
templates. [Starter projects](boilerplates.md)

Use the executable for your platform from a Jayess release or build it
from the [source checkout](../README.md#build-the-compiler). The examples
assume it is available as `jayess` on PATH.

```sh
jayess src/main.js --out-dir temp/app
jayess src/main.js --emit-rust --out-dir temp/rust
```

A native build prints the path to the executable or shared library.
Rust emission prints the generated `Cargo.toml` path and does not
start Cargo. Use a new or empty generated project directory.
Diagnostics go to stderr and failed commands exit with status 1.

| Option | Effect |
| --- | --- |
| `-o`, `--out-dir <directory>` | Sets the output directory. Defaults to `build`. |
| `--package-json <path>` | Selects the project manifest. By default Jayess looks above the entry file for the nearest `package.json`. |
| `--output-name <stem>` | Sets the native filename stem. Use letters, digits, underscores, and hyphens. Jayess supplies the platform extension. |
| `--icon <image>` | Overrides the executable icon. |
| `--toolchain <embedded\|system\|directory>` | Selects Cargo and rustc for a native build. Release builds default to embedded. |
| `--versioned-output-dir`, `--no-versioned-output-dir` | Enables or disables a package-version subdirectory. Off by default. Enabling it requires a version. |
| `--versioned-artifacts`, `--no-versioned-artifacts` | Controls whether the artifact name includes the package version. On by default when a version is available. |
| `--emit-rust` | Writes the Rust project for a separate build. |
| `-v`, `--version` | Prints the compiler version. |
| `-h`, `--help` | Prints CLI usage. |

The CLI also accepts equals-style options such as `--out-dir=temp/app`.
The [CEF GUI](compiler-gui.md) exposes the same build options. Use
[project settings](project-settings.md) for options such as Cargo imports
and shared-library exports.

The release executable uses embedded Cargo and rustc, so direct builds
can run without a Rust or Node.js installation. Native builds still need
the platform linker and SDK. Cargo can download registry dependencies
when the cache or a vendor directory does not provide them.
[Toolchain selection](integrated-toolchain.md) · [Cargo dependencies](standalone-cargo.md)

Download the executable for your OS and CPU from
[GitHub Releases](https://github.com/project-jayess/jayess/releases).
Run the downloaded executable directly, using its full path or a name on
PATH. On Unix, give the file execute permission if needed.
[Release asset names](native-release.md#stage-direct-executables)
