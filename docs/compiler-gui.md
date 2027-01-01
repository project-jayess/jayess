# Jayess Compiler GUI

The CEF desktop compiler lives in `compiler/gui/`. Its frontend lives in
`compiler/gui/www/` and uses `jayess:rino` to render the HTML at build time.
CEF bundles the generated pages and assets. The packaged page sends requests
to Jayess, which opens native pickers and calls the same compiler library as
the command-line executable.

The Windows bundle launches from
`dist/jayess-gui-<version>-windows-x64/jayess-gui-<version>-windows-x64.exe`.
The Linux x64 build uses
`dist/jayess-gui-<version>-linux-x64/jayess-gui-<version>-linux-x64` and runs under X11
or XWayland. [Linux window test](testing-built-executables.md#linux-cef-gui)
Keep the contents of the GUI bundle together. On Windows, the `runtime/`
directory contains the CEF bootstrap, client DLL, and CEF resources.
The Windows launcher and CEF process use **Jayess Compiler** as their file
description and product name. [Windows app metadata](project-settings.md#windows-app-name-in-task-manager)
The packaged Windows page was verified to generate a Cargo project through
the native request bridge and to build an executable with Cargo, rustc,
and Node.js off PATH. [Packaged window test](testing-built-executables.md#windows-cef-gui)

## Use the GUI executable from a terminal

Launch it without arguments to open the compiler window. Pass arguments to
run the same commands and options as the standalone CLI. Build commands print
the artifact path to standard output and return an exit status for scripts.
On Windows, the launcher uses the console subsystem so the shell can wait
for the command. A console window can also appear when launching from Explorer.

```powershell
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$gui = ".\dist\jayess-gui-$version-windows-x64\jayess-gui-$version-windows-x64.exe"
& $gui boilerplate general my-app
& $gui .\my-app\src\main.js --out-dir .\my-app\dist
```

On Linux, use the bundled executable with the same arguments. Keep the
launcher in its bundle and use its path from your shell. The standalone
CLI download is available for installations that only need terminal commands.

## Build from the window

Use **Build native** to compile an executable or shared library, or
**Transpile into Rust** to write a Cargo project. Select an existing entry file
and optionally select a fresh output directory. Leave **Output directory**
blank to use `jayess.outputDir` or the default beside the manifest. Native
artifacts go to `dist/` and the Cargo workspace goes under `build/`.
**Transpile into Rust** defaults to `build/`. The result shows the artifact
path or the compiler diagnostic. Builds and Rust emission run in a worker
process so the compiler window stays responsive.

For a [build plan](project-settings.md#build-plan), choose `package.json`
in **Package manifest** and leave **Entry file** blank. **Build native**
runs the plan and lists the artifacts. **Transpile into Rust** writes the
plan’s Cargo projects and runs any build prerequisites needed by later steps.
The form’s compiler overrides apply to each step.

| GUI option | CLI equivalent |
| --- | --- |
| Output directory | `--out-dir` or `-o` |
| Output filename stem | `--output-name` |
| Package manifest | `--package-json` |
| Executable icon | `--icon` |
| Rust toolchain | `--toolchain embedded\|system\|<directory>` |
| Version in artifact filename | `--versioned-artifacts` or `--no-versioned-artifacts` |
| Version in output directory | `--versioned-output-dir` or `--no-versioned-output-dir` |
| Transpile into Rust | `--emit-rust` |

The optional filename stem uses letters, numbers, hyphens, and underscores.
Native builds keep the appropriate platform extension. The version controls
read the project manifest's `version`. The output subdirectory and filename
suffix are independent.

Leave **Rust toolchain** empty to use the integrated release toolchain.
Select a toolchain directory or enter `system` to override it.
[Integrated toolchain](integrated-toolchain.md)

## Read the documentation offline

Select **Documentation** in the compiler window to open a separate window.
The index includes the getting-started guide, the language design, and the
guides and reference pages from `docs/`. Links between those pages work
offline. Links to source files and external sites require internet access.

The GUI build renders those Markdown files into bundled HTML with
`jayess:rino`. Rebuild the GUI to include documentation changes.

## Run in development mode

Choose an **Entry file** for one app, or choose a **Package manifest** and
leave **Entry file** blank to run the project plan. Select **Start
development**. The compiler watches the project, runs build helpers, and
starts the resulting apps. After a successful rebuild, it restarts the
apps. A failed build keeps the last working apps running. The development log displays build diagnostics,
application output, and the paths to the generated Rust for each successful
revision. The selected compiler options apply to each build.
Development creates a fresh session directory under the project’s
`temp/` directory or the selected output directory. Use the terminal
`dev` command for apps that read from standard input.

Select **Stop development** to stop the app and watcher. Closing the compiler
window also stops the session. A build already underway can finish writing
its revision. The runner waits for that build to finish before another
development session can start. [Watch settings](dev-mode.md#watch-directories)

## Build on a CEF desktop host

Use a native bootstrap with [`jayess:rino`](rino.md) support. If an older
bootstrap lacks Rino, build the standalone CLI from this checkout first.
With Node.js and the platform prerequisites in [CEF](cef.md), run
`npm run build:gui` from the repository root. The bundle is staged in
`dist/jayess-gui-<version>-<platform>/`. The build also creates
`dist/jayess-gui-<version>-<platform>.zip` containing that directory and its
CEF runtime. Linux and macOS GUI builds require the `zip` command.

To build and stage the branded GUI without Node.js, use an existing
native compiler. On Windows:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 gui
```

On Linux or macOS use `bash scripts/build.sh gui`. Set `JAYESS_COMPILER`
if the compiler is outside `dist/` and PATH. Run the path printed by the build.
Keep the application beside its CEF libraries, resources, and locales.
On Windows, keep the same-named client DLL beside the executable.
[CEF packaging](cef-windows.md)

## Edit the frontend

The page shell is `compiler/gui/www/pages/index.html`. The header, build
form, and project creation form are Rino components in `www/components/`.
Keep browser entry scripts in `www/scripts/export/`, CSS entries in
`www/styles/export/`, and static assets in `www/public/`. Every GUI build renders a fresh `www/` in
its temporary build directory and embeds it in the executable.

Browser modules can import packages installed at the application or workspace
root. [Rino frontend packages](rino.md#import-installed-frontend-packages)

For a browser preview with automatic reload, build the native frontend tool:

```sh
jayess compiler/gui/build-ui.js -o temp/gui-ui-tool
```

Run the executable printed by the compiler with `compiler/gui --preview`,
then open the printed URL. The preview helps with layout and styling. The
native pickers and compiler requests are available in the packaged CEF app.

## Create a project

Select **Create project** at the top of the window. Choose a boilerplate,
enter a project name, and enter or browse for the parent directory.
Jayess creates a new folder there and uses the project name in its
`package.json`. [Starter projects](boilerplates.md)

Run `./test/gui-compiler.ps1 -Compiler ./dist/jayess-0.4.0-windows-x64.exe` to
exercise the GUI request handler with the manual Jayess fixture. It generates
a Cargo project and checks the exit code of the native program it builds.

## Install the Linux bundle

Install the CEF runtime dependencies for your distribution. On Debian
and Ubuntu, install `libxkbcommon-x11-0` for X11 keyboard handling.
The Linux x64 0.5.0 GUI download was built and tested on Ubuntu 24.04
and requires glibc 2.39 or newer.

On systems that use Chromium's setuid sandbox, install the trusted bundle
in an administrator-owned directory and set the required mode on its
`chrome-sandbox` helper. Run the GUI itself as your regular user.
[Chromium Linux sandbox](https://github.com/chromium/chromium/blob/main/sandbox/linux/README.md)

```sh
name=jayess-gui-0.5.0-linux-x64
bundle=dist/$name
install_dir=/opt/jayess/$name
sudo install -d -o root -g root -m 0755 /opt/jayess
sudo test ! -e "$install_dir" &&
  sudo cp -R -- "$bundle" "$install_dir" &&
  sudo chown -R root:root "$install_dir" &&
  sudo chmod -R go-w "$install_dir" &&
  sudo chmod 0755 "$install_dir/$name" &&
  sudo chmod 4755 "$install_dir/chrome-sandbox" &&
  "$install_dir/$name"
```
