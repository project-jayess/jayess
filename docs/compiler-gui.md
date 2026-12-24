# Jayess Compiler GUI

The CEF desktop compiler lives in `compiler/gui/`. The packaged page sends
requests to Jayess, which opens native pickers and calls the same compiler
library as the command-line executable.

The Windows bundle launches from
`dist/jayess-gui-<version>-windows-x64/jayess-gui-<version>-windows-x64.exe`.
The Linux x64 build uses
`dist/jayess-gui-<version>-linux-x64/jayess-gui-<version>-linux-x64` and runs under X11
or XWayland. [Linux window test](testing-built-executables.md#linux-cef-gui)
Keep the surrounding files and `locales` directory with it.
The packaged Windows page was verified to generate a Cargo project through
the native request bridge and to build an executable with Cargo, rustc,
and Node.js off PATH. [Packaged window test](testing-built-executables.md#windows-cef-gui)

Use **Build native** to compile an executable or shared library, or
**Transpile into Rust** to write a Cargo project. Select an existing entry file
and a fresh output directory. The result shows the artifact path or the
compiler diagnostic. Builds run synchronously through the CEF request bridge.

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

## Build on a CEF desktop host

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
