# Native compiler release

Windows x64 with MSVC has passed the release checks on a Windows host.
The Linux x64 cross-build has passed direct execution and native application
compilation in an emulated Ubuntu 24.04 userspace, including calls into a
generated shared library. The macOS arm64 release build and package checks
remain deferred.
The compiler is a native executable written in Jayess and uses its integrated
Cargo and rustc by default. [Integrated Rust toolchain](integrated-toolchain.md)
The release packages the compiler. Cargo resolves application build
dependencies when needed. Rust emission uses the Jayess frontend and can run
without a toolchain for projects whose dependencies resolve locally.

## Build and verify

Set the release version in the root `package.json` before building. The
compiler embeds that value for `jayess --version`, and the staging scripts
use it in the release executable and GUI bundle names.

Install a development Rust toolchain and the platform's build tools.
Use Windows PowerShell on Windows or Bash on Linux and macOS. Bash builds
use curl when the pinned archives are missing. Get a compatible native
bootstrap compiler from an earlier [GitHub release](https://github.com/project-jayess/jayess/releases),
put it in `dist/` or on PATH, or set `JAYESS_COMPILER` to its path.

From the repository root, use the command for your host.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 host
```

```sh
bash scripts/build.sh
```

The optional npm build shortcuts dispatch to the same shell scripts.
These PowerShell 7 checks use the staged Windows CLI:

```powershell
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$compiler = "./dist/jayess-$version-windows-x64.exe"
./test/native-cli.ps1 -Compiler $compiler
./test/boilerplates.ps1 -Compiler $compiler
./test/native-corpus.ps1 -Compiler $compiler
./test/embedded-toolchain.ps1 -Compiler $compiler
```

The [release verification workflow](../.github/workflows/native-release.yml)
takes a platform, bootstrap release tag, and bootstrap version. It downloads
the matching CLI from that release, verifies the rebuilt compiler, and uploads
the executable as a workflow artifact.

See [testing built executables](testing-built-executables.md) for the CLI,
GUI, and manual fixture checks against `dist/`. Run the standalone
executable against the manual probe as a quick check.

```powershell
$program = & $compiler custom-test/native-compiler/main.js -o temp/manual-native
& $program
```

The probe prints `42` and exits with status `42`.

## Publish release assets

Create a GitHub release for the compiler version and attach the matching
CLI executable and GUI ZIP from each verified platform in `dist/`. The
GUI ZIP includes its CEF runtime and versioned bundle directory.
[GUI packaging](compiler-gui.md#build-on-a-cef-desktop-host)

## Stage direct executables

Use the `win64` target to write `dist/jayess-<version>-windows-x64.exe`
with the icon from `assets/`. Use `deb64` for
`dist/jayess-<version>-linux-x64` and its companion PNG.
The platform suffix identifies the target in a GitHub release download.
Cross-builds require the matching Rust target and a configured target linker.
If you copy the Linux executable from a Windows filesystem, run
`chmod +x jayess-0.5.0-linux-x64` on Linux before launching that release.

## Linux x64 guest verification

The Windows checkout cross-built the compiler with the pinned Rust toolchain
and Zig targeting glibc 2.31. The resulting ELF ran in a QEMU x86-64 guest with
Ubuntu 24.04.3 base userspace. The guest invoked the compiler directly with
Node.js off PATH, emitted a Cargo project, and built and ran the manual probe.
The direct tests covered version reporting, Rust emission, native execution,
and shared-library calls.
[QEMU for Windows](https://qemu.weilnetz.de/w64/)
