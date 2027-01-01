# Testing built executables

Run these commands from the repository root with PowerShell 7. Use the
executables from `dist/` and substitute the version in your build. The
tests write build output under `temp/`. Native builds keep their Cargo
workspaces under `build/` and stage runnable files in `dist/` or the selected
artifact directory. The historical Node.js tests use their original
compiler and workspace conventions. Install the platform linker and
SDK required by the [native build instructions](native-release.md).

## Generated test output

For manual runs, pass `-o temp/<probe>` to keep executables and their Cargo
workspaces out of the fixture directories. Cargo intermediates and CEF
runtime files can take several GiB after building multiple probes.

Once a build and its executable have stopped, you can remove that fixture's
generated `build/`, `build-rust/`, `dist/`, or historical `rust/` directory.
Keep its source, manifest, and lockfile. If you remove the Vue fixture's
`node_modules/`, restore it with `npm --prefix custom-test/cef-rino-vue ci`.

## CLI

```powershell
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$compiler = "./dist/jayess-$version-windows-x64.exe"
./test/native-cli.ps1 -Compiler $compiler
./test/cargo-diagnostics.ps1 -Compiler $compiler
./test/boilerplates.ps1 -Compiler $compiler
./test/build-groups.ps1 -Compiler $compiler
./test/cli-output-options.ps1 -Compiler $compiler
./test/package-input.ps1 -Compiler $compiler
./test/rino.ps1 -Compiler $compiler
./test/embedded-toolchain.ps1 -Compiler $compiler
./test/native-corpus.ps1 -Compiler $compiler
```

On Linux x64, set `$compiler = "./dist/jayess-$version-linux-x64"` and give
the file execute permission if needed. The corpus builds and runs the
manual fixtures for loops, closures, patterns, and modules. It also builds
the versioned shared library and checks the C header.
Pass `-Rustc /path/to/rustc` to the corpus to build the fixture's Rust
caller and check scalar, nullable, and aggregate exports at runtime.
You can use the compiler's unpacked embedded rustc for that caller.

With npm available to install the local frontend fixtures, run the package
resolution and live preview check.

```powershell
$program = & $compiler custom-test/rino/main.js -o temp/rino-package-test
./test/rino-packages.ps1 -Program $program
```

To run a manual project directly, build the entry file and run the
returned executable path. The example prints `42` and exits with code
`42`.

```powershell
$program = & $compiler custom-test/native-compiler/main.js -o temp/manual-native
& $program
$LASTEXITCODE
```

## Windows CEF GUI

```powershell
./test/gui-compiler.ps1 -Compiler $compiler
$gui = "jayess-gui-$version-windows-x64"
$launcher = "./dist/$gui/$gui.exe"
./test/native-cli.ps1 -Compiler $launcher -Gui
./test/boilerplates.ps1 -Compiler $launcher
./test/gui-window.ps1 -Executable $launcher
./test/windows-app-metadata.ps1 -Compiler $compiler
```

Run the window test from a Windows desktop session with the packaged CEF
runtime in place. It uses UI Automation to submit a native build in the
packaged window, then runs the resulting program. Cargo, rustc, and Node.js
are removed from the GUI's PATH during the check. It also submits the
**Create project** form and checks the new starter's manifest and page.
It opens **Documentation** in a second window, follows a guide link, and
closes the documentation window before continuing.

## CEF and Vue with Rino

The fixture checks Vue imports in `rino/scripts/export/main.ts` and in inline exports.
Its **Check both imports** button increments a Vue counter and displays the
inline component's text and computed CSS color.

```powershell
$fixture = 'custom-test/cef-rino-vue'
npm --prefix $fixture ci
$artifacts = & $compiler build --package-json "$fixture/package.json" -o temp/cv
& $artifacts[-1]
```

The fixture's `jayess` array builds and runs `rino/rino.js` as `render-rino`,
then builds the `cef-rino-vue` app and embeds the generated `www/`. Vue is
installed in the fixture's root `node_modules/`. To preview the frontend, run the first
artifact with `--preview` from the fixture root and open the address it
prints. The example above and the automated test select a short output
path under `temp/` for the Windows CEF build. Their Rust workspaces go
under `temp/build/`. To build beside the fixture's `package.json`, use
`jayess build` from the fixture directory with an empty `dist/` and a short
checkout path. On Windows, use the `temp/` example if MSVC cannot create
CEF object files under the fixture's build path.

To verify the rendered result automatically in CEF, run:

```powershell
./test/cef-rino-vue.ps1 -Compiler $compiler
```

## Rino web server

From `custom-test/webserver-rino/`, run `jayess build` and launch the
executable from the project root or its build directory. Open the loopback URL it
prints. Click **Count** to try the compiled browser script, then edit
`rino/components/heading.html` to see the page reload. Express picks a free
port and serves both `/health` and the in-memory Rino frontend.

From the repository root, run the automated test with the native compiler.

```powershell
./test/webserver-rino.ps1 -Compiler $compiler
```

The test builds a copy under `temp/` and launches it from the executable's
directory. It fetches the Express health route, rendered page, and compiled
TypeScript, then checks the reload revision and health route after a component edit.

## Rino site layout

The layout fixture covers browser TypeScript, exported CSS, source-only
helpers, localized pages, and the sitemap.

```powershell
$program = & $compiler custom-test/rino/main.js -o temp/rino-layout-program
./test/rino-layout.ps1 -Program $program
```

## Linux CEF GUI

Run the same CLI and boilerplate tests against the bundle's executable with
PowerShell 7. Pass `-Gui` to `test/native-cli.ps1` because the launcher opens
the compiler window when invoked without arguments.

Install Xvfb, xauth, and xdotool alongside the CEF runtime prerequisites.
For systems that use Chromium's setuid sandbox, follow the
[Linux installation instructions](compiler-gui.md#install-the-linux-bundle)
before running the packaged-window smoke test against the installed bundle:

```sh
bash test/gui-window.sh /opt/jayess/jayess-gui-0.5.0-linux-x64/jayess-gui-0.5.0-linux-x64
```

The test uses software rendering, submits a native build in the CEF
window, and runs the resulting executable. It writes diagnostics under
`temp/`.

## Grouped build probe

Run `pwsh -File test/build-groups.ps1 -Compiler <native-compiler>` from
the repository root. It builds the manual fixture in
`custom-test/build-groups/`. Two groups rendezvous through their generated
output directories, and a second step checks ordering within its group.
The test also covers flat CLI plans and a failing run step.
