# Testing built executables

Run these commands from the repository root with PowerShell 7. Use the
executables from `dist/` and substitute the version in your build. The
tests write build output under `temp/`. Install the platform linker and
SDK required by the [native build instructions](native-release.md).

## CLI

```powershell
$compiler = './dist/windows-x64/jayess-0.4.0-windows-x64.exe'
./test/native-cli.ps1 -Compiler $compiler
./test/cli-output-options.ps1 -Compiler $compiler
./test/embedded-toolchain.ps1 -Compiler $compiler
./test/native-corpus.ps1 -Compiler $compiler
```

On Linux x64, set `$compiler = './dist/linux-x64/jayess-0.4.0-linux-x64'` and give
the file execute permission if needed. The corpus builds and runs the
manual fixtures for loops, closures, patterns, and modules. It also builds
the versioned shared library and checks the C header.
Pass `-Rustc /path/to/rustc` to the corpus to build the fixture's Rust
caller and check scalar, nullable, and aggregate exports at runtime.
You can use the compiler's unpacked embedded rustc for that caller.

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
./test/gui-window.ps1 -Executable ./dist/windows-x64/jayess-gui-0.4.0-windows-x64/jayess-gui-0.4.0-windows-x64.exe
```

Run the window test from a Windows desktop session with the packaged CEF
runtime in place. It uses UI Automation to submit a native build in the
packaged window, then runs the resulting program. Cargo, rustc, and Node.js
are removed from the GUI's PATH during the check.

## Linux CEF GUI

Install Xvfb, xauth, and xdotool alongside the CEF runtime prerequisites.
For systems that use Chromium's setuid sandbox, follow the
[Linux installation instructions](compiler-gui.md#install-the-linux-bundle)
before running the packaged-window smoke test against the installed bundle:

```sh
bash test/gui-window.sh /opt/jayess/jayess-gui-0.4.0-linux-x64/jayess-gui-0.4.0-linux-x64
```

The test uses software rendering, submits a native build in the CEF
window, and runs the resulting executable. It writes diagnostics under
`temp/`.
