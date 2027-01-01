# Native Jayess CLI

Use `jayess boilerplate <template> [projectName] [dirpath]` to create a
starter project. Run `jayess boilerplate --help` for the available
templates. [Starter projects](boilerplates.md)

Use the executable for your platform from a Jayess release or build it
from the [source checkout](../README.md#build-the-compiler). The examples
assume it is available as `jayess` on PATH.
You can also pass the same arguments to the executable in the
[GUI bundle](compiler-gui.md#use-the-gui-executable-from-a-terminal).

```sh
jayess src/main.js --out-dir temp/app
jayess build ./package.json
jayess ./package.json --emit-rust --out-dir temp/rust
```

A native build writes its generated Cargo project and Cargo target files
under `build/` next to the selected artifact directory. It prints the path
to the deliverable in `dist/` by default. Rust emission prints the
generated `Cargo.toml` path and defaults to `build/`. It invokes Cargo only
when a project plan declares a runnable prerequisite.
Use a new or empty output directory.
Build progress and diagnostics go to stderr. Native builds show each entry
being prepared, Cargo's compilation messages, and when a build prerequisite
runs. The progress bar counts completed Cargo work units for the current
entry. A slow dependency can hold it at one percentage for a while. Stdout
contains the artifact paths so shell scripts can capture them.
Jayess hides rustc warnings during native builds and displays Rust errors
with their source locations. Failed commands exit with status 1.

Use `jayess build` to discover the project manifest from the working
directory, pass `package.json` to choose the project, or supply a plan with
`--entries`. `jayess --package-json <path>` also selects a project plan.
A Jayess source path selects a single entry.

```sh
jayess --entries '["src/first.js", "src/second.js"]' -o dist/ordered
jayess --entries '[["src/first.js", "src/second.js"], ["src/other.js"]]' -o dist/grouped
```

The command prints an artifact path for each step in plan order. Native builds
use `jayess.outputDir` from `package.json` when set, and otherwise use
`dist/` beside the manifest. An explicit `-o` overrides both. Relative
`-o` paths resolve from the shell's working directory. In an array, each
step can supply its own settings, including a relative output directory.
[Build plan settings](project-settings.md#build-plan)

| Option | Effect |
| --- | --- |
| `-o`, `--out-dir <directory>` | Overrides the manifest setting or default output directory. |
| `--package-json <path>` | Selects the project manifest. By default Jayess looks above the entry file for the nearest `package.json`. |
| `--entries <JSON array>` | Builds an ordered list of entries or an array of concurrent groups. |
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
