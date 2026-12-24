# Upstream Rust toolchain

Jayess lowers to Rust and invokes Cargo as a subprocess. Cargo selects rustc,
resolves build dependencies, and links the executable or shared library.
Keep the compiler, runtime crates, and release tooling in the Jayess checkout
outside `compiler/vendor/rust`.

The gitlink at `compiler/vendor/rust` identifies the upstream source revision.
The release scripts integrate artifacts from that revision into the CLI and
GUI launchers. Development builds of the compiler use a supported Rust
toolchain on PATH. For builds that select the system toolchain, set
`RUSTUP_TOOLCHAIN` to choose an installed Rust version.
[Integrated toolchain selection](integrated-toolchain.md)

The Windows corpus also passed with upstream CI binaries for the exact
gitlink revision. When the artifacts are available, use the `rustc`,
`rust-std`, and `cargo` archives for the same revision and host from the
Rust CI artifacts server. Install their components into one toolchain
directory and put its `bin` directory first on PATH for release validation.
Confirm the rustc commit with `rustc -vV` before running the tests.

## Validate the pinned source revision

Clone the pinned checkout into a fresh directory under `temp/` for source
bootstrap. The separate checkout lets upstream manage its nested submodules
and build products while preserving the vendored tree.

```powershell
$vendor = (Resolve-Path compiler/vendor/rust).Path
$revision = git -C $vendor rev-parse HEAD
git clone --no-checkout --shared $vendor temp/r
git -C temp/r checkout --detach $revision
Push-Location temp/r
try {
    python x.py build --stage 1 compiler/rustc library/std src/tools/cargo
} finally {
    Pop-Location
}
```

Upstream bootstrap needs Git, Python, a host linker and C/C++ toolchain,
and access to the upstream stage0 downloads. Building LLVM locally also
requires CMake and Ninja. Follow the pinned checkout's own bootstrap
instructions and configuration when a host requires additional setup.
On Windows, use a short physical checkout and build directory. Deep paths can
exceed MSVC assembler and linker limits. A drive mapping can shorten assembler
arguments, while some upstream linker inputs still resolve to physical paths.
The checkout at `temp/r` produced stage 1 rustc, the standard library, and
Cargo. The native corpus passed with both locally built executables.

Run `test/native-upstream.ps1` with the compiler executable, the stage 1
`bin` directory as `-RustBin`, and the directory containing the built
Cargo as `-CargoBin`. It checks the rustc commit against the submodule
and runs the native corpus with that toolchain. For a local dev build
that reports an unknown commit, also pass `-SourceCheckout temp/r`
to validate the pinned source checkout and stage 1 path.
[Native compiler release](native-release.md)
