# Project settings and executable icons

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Store file-based compiler settings in the `jayess` object in the target
project's `package.json`. For an executable icon, set `jayess.icon`.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "icon": "assets/viewer.png",
    "dirs": ["src", "lib"]
  }
}
```

Jayess searches for the nearest `package.json` above the entry file.
Use `--package-json` or the GUI's package manifest field to select a file
explicitly. CLI and GUI options override corresponding manifest settings.
Paths under `jayess` for icons, class directories, and local Rust crates
resolve relative to the selected manifest. If there is no manifest,
Jayess uses its defaults and any explicit options.
[Partial classes](partial-classes.md) · [Cargo dependency settings](standalone-cargo.md)

```sh
jayess apps/viewer/src/main.js --package-json apps/viewer/package.json --emit-rust -o temp/viewer-rust
jayess apps/viewer/src/main.js --package-json apps/viewer/package.json -o temp/viewer-build
```

The native CLI and GUI use the same settings and share overrides for the
package manifest, icon, artifact name, version controls, and toolchain.
[CLI options](compiler-cli.md) · [GUI options](compiler-gui.md)

## Build plan

Set `jayess` to an array of steps and run `jayess build ./package.json` to
build the project. A settings object with `jayess.entry` selects one entry.
Each array step can set its own compiler options. This plan builds and
runs a frontend generator before compiling the application.

```json
{
  "jayess": [
    { "entry": "rino/rino.js", "run": true, "outputName": "render-rino" },
    { "entry": "src/main.js", "console": false, "outputName": "my-app" }
  ]
}
```

A flat array runs in order. Nest the arrays to run groups concurrently.
For example, `[[{"entry":"a.js"},{"entry":"b.js"}],[{"entry":"c.js"}]]`
runs `c.js` in a separate group while the first group builds `a.js` before
`b.js`. Put dependent steps in the same group. A failing step stops its
group and Jayess reports failure after the other groups finish. A bare
path such as `"src/main.js"` is shorthand for a step with only `entry`.

Use `--entries '<JSON array>'` to supply a plan on the command line. Paths
are relative to the selected manifest, or to the working directory when
using `--entries` without `--package-json`. The GUI uses the manifest's plan
when you select `package.json` and leave the entry file blank.

CLI and GUI compiler overrides apply to every step. A direct build of
one entry uses its matching step's settings when `jayess` is an array.
Use `jayess build` for a plan that lists the same entry more than once.
Single-entry settings objects and existing `jayess.build` manifests are
also supported. Options in a legacy step override its manifest's shared
settings.

Native builds keep the Cargo workspaces and generated assets in separate
group and step directories under `build/`. A single app is staged directly
in `dist/`. Plans that deliver several apps create named directories for
them. A step's `outputDir` can name a relative subdirectory for the app.
An explicit `-o` sets the outer artifact directory for the plan. Step
toolchain paths resolve relative to `package.json`.
A step with `"run": true` executes after compilation from the
project root. Its `JAYESS_BUILD_DIR` environment variable points to the
group's `generated/` directory. For CEF and WebGUI `loadDir`, paths relative
to the project also look in this directory. A renderer that writes `www/`
there can use `loadDir("../www")` from `src/main.js`. A runnable build
helper that has a later step in its group stays in `build/`.
`--emit-rust` writes Cargo projects for the plan. It compiles and runs
any `run: true` step followed by another step in the same group, so the
later step can package its generated files. For plans with only source
emission steps, the compiler can write the projects without invoking Cargo.
`jayess dev package.json` reruns the plan before restarting the executable
steps that omit `run: true`.
[Build a Rino starter](boilerplates.md#build-a-rino-starter)

## Output directory

Set `"outputDir": "dist/app"` in a `jayess` settings object to direct native
artifacts to `dist/app/` relative to `package.json`. The default is `dist/`
beside the manifest, or `dist/` in the current directory for a build
without a manifest. Each native invocation creates an isolated Cargo
workspace in the `build/` sibling of the selected artifact directory.
Selecting `build/` for artifacts uses `build-rust/` for the workspace.
Rust-only builds default to `build/`. An explicit CLI `-o` or GUI
**Output directory** selects the output for the action. Relative CLI
overrides resolve from the working directory. Use a new or empty output
directory to protect previous artifacts.

## Rust crate imports

The entries in the compiler repository's `compiler/package.json` connect
the compiler to its own native helpers for development supervision,
the Windows GUI launcher, version metadata, embedded starter files,
desktop runtime sources, Rust signature discovery, and toolchain selection.
Application starters can keep `rustCrates` empty. The compiler supplies
the dependencies for built-in `jayess:` modules such as `jayess:rino`.

When your code imports `rust:my_crate`, Jayess first needs a Cargo
dependency or an explicit crate location. Add a `jayess.rustCrates`
entry if Cargo does not already declare that import's alias. Its
`path` or `version` locates the crate, and `packageName` supplies the
actual Cargo package name when it differs from the alias. Supply
`signatures` when you need to declare the callable types explicitly.
Jayess discovers supported Rust function signatures when that map is absent.
The compiler's own local crate declarations use discovery. Its GUI launcher
specifies the two platform-conditional functions explicitly.
[Cargo dependency settings](standalone-cargo.md)

## Compiled native library imports

Use `jayess.nativeLibraries` for the platform files and C ABI signatures
used by `lib:` imports. [Native library imports](native-libraries.md)

## Windows console

Set `jayess.console` to `false` to launch a Windows executable without an
attached console window. Keep the default `true` for command-line apps
that use a terminal.

```json
{
  "name": "viewer",
  "jayess": {
    "console": false
  }
}
```

Windows uses the executable's linked subsystem when starting the process.
Both compiler implementations emit the subsystem attribute in `main.rs`
for `transpileFile()` and link it into the executable via `compileFile()`.
The setting applies only to Windows executables.
[Rust executable subsystem](https://doc.rust-lang.org/reference/runtime.html#the-windows_subsystem-attribute)

Pass `{ console: true }` to either file API to override the manifest for
a build. Open the generated executable from Explorer to try the setting.

## Windows app name in Task Manager

The native compiler sets the Windows executable's file description and
product name from `productName` in `package.json`. Jayess falls back to `name`,
then to the configured output filename stem. CEF projects with no name use
`jayess_program`. The manifest's `version` supplies the executable's version
details independently of the artifact filename settings.

```json
{
  "name": "viewer",
  "productName": "My Desktop Viewer",
  "version": "1.2.3"
}
```

This applies to CEF launchers and to native executables including WebGUI and
WebView apps. A WebView2 runtime process can still display Microsoft's name.
The app's window title comes from its window options.

## Versioned artifact names

`compileFile()` adds the selected package's `version` to the executable or
shared-library name by default. The version follows a hyphen and comes
before the platform extension. Examples include
`jayess_program-1.2.3.exe` and `libjayess_program-1.2.3.so`.

The native compiler places the final executable at its versioned path
instead of leaving an unversioned executable beside it. The file API
reports that path through `executablePath`. Library builds return the
versioned copy through `libraryPath`. Cargo keeps its intermediate build
files. Packages without a version use the Cargo artifact name.

Set `jayess.versionedArtifacts` to `false` to use the unversioned name.
Set `jayess.versionedOutputDir` to `true` to place the generated project
under a subdirectory named for the package version. The two settings are
independent. Use `jayess.outputName` to set the artifact stem.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "versionedArtifacts": false
  }
}
```

## Shared-library settings

Use `jayess` settings to build a shared library and declare the
native parameter types for its exported `sum` function.

```json
{
  "name": "math-library",
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": {
      "sum": ["number", "number"]
    }
  }
}
```

`transpileFile()` generates the C header. `compileFile()` also builds
the library and reports `libraryPath`. File project settings also accept
`exportReturns`, `cargoManifest`, `rustCrates`, and `filename` under `jayess`.
Run the shared-library fixture using the [native corpus test](testing-built-executables.md#cli).
[Native interop](native-interop.md)

The standalone compiler uses the same settings for icons, versions, and
Cargo dependencies. It also accepts `projectKind: "shared-library"` for
scalar and aggregate C exports. [Standalone shared libraries](standalone-shared-library.md) · [Standalone Cargo dependencies](standalone-cargo.md)

Packages with a `jayess` settings object can use `exports` or `main`
to declare their source entry. A top-level `jayess` string still works
as a source entry. Earlier `jayessApp.icon` settings also resolve.

## Icon formats and targets

The icon is a relative file path inside the selected package. Both file
APIs copy it into the generated executable project. Include the asset in
your package's `files` list when publishing the source for others to build.

| Input | Windows executable |
| --- | --- |
| ICO | Embeds the supplied frames |
| PNG, JPEG, BMP, GIF, WebP, TIFF, TGA, and PNM | Decodes the raster during Cargo build and generates icon frames from 16 to 256 pixels |

Raster conversion preserves the aspect ratio and adds transparent
padding as needed. It uses the Rust `image` crate as a Cargo build
dependency. The build script links an MSVC resource file or a COFF resource
object for Windows GNU based on Cargo's target configuration. The icon
build uses the same decoded frames for both targets. [Image codecs](https://docs.rs/image/0.25.10/image/codecs/) · [Cargo build scripts](https://doc.rust-lang.org/cargo/reference/build-scripts.html) · [PE resource format](https://learn.microsoft.com/en-us/windows/win32/debug/pe-format#the-rsrc-section)

On Linux and macOS, the generated Cargo build script converts the staged
image to a desktop icon. The Node.js `compileFile` API also assembles the
launcher or bundle next to the generated project. `transpileFile` writes
the image and the Rust build script for later compilation.
[Desktop launcher and bundle outputs](desktop-application-icons.md)

Run `node custom-test/application-icon/run.js` to generate the example
project, build it, and print the executable path.
