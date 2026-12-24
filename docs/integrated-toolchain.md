# Integrated Rust toolchain

Jayess releases append three upstream Rust components to the native CLI
and GUI launcher executable. They include rustc, Cargo, the host standard
library, and upstream license files. The release build takes the revision from
the `compiler/vendor/rust` gitlink. Jayess and its release tooling live outside
that checkout.

On the first native build, Jayess extracts its payload into a private,
per-user toolchain cache and starts the extracted Cargo with the extracted
rustc. Subsequent builds reuse the same cache. The release needs no Rust
directory beside the executable. This keeps Rust's required sysroot layout
private to Jayess.

## Choose a toolchain

| CLI | GUI | Toolchain |
| --- | --- | --- |
| Default or `--toolchain embedded` | Leave the Rust toolchain field empty | Integrated Rust in a release |
| `--toolchain system` | Enter `system` | Cargo and rustc from the environment |
| `--toolchain <directory>` | Browse to the toolchain root | Selected `bin/cargo` and `bin/rustc` |

Unbundled development executables use the system toolchain by default.
Set `JAYESS_TOOLCHAIN_CACHE` to use a different writable cache root.
On Windows, use a short path for a custom cache root to accommodate the
MSVC linker's path-length limit.
Rust emission does not extract the payload. Cargo can fetch project crates
as needed during a native build.

The integrated payload provides Rust and its standard library for the
release host. Native builds still use the platform linker and SDK.
CEF releases also keep their browser runtime files beside the GUI.

## Reproduce the release

The native build scripts integrate the pinned upstream
component archives. They fetch missing archives from Rust's CI artifacts
server. For an offline release or a build from the pinned sources, set
`JAYESS_RUST_ARCHIVES` to a directory containing `rustc.tar.xz`,
`rust-std.tar.xz`, and `cargo.tar.xz` for the release target. Use archives
from the intended gitlink revision and include the upstream licenses.
[Upstream Rust bootstrap](upstream-rust.md)

## Verified releases

The Windows x64 CLI and CEF GUI and the Linux x64 CLI built and ran the
manual probe with Cargo and rustc off PATH. The Windows GUI check also
removed Node.js from PATH. The Linux check ran in an Ubuntu guest with
a linker provided by Zig. Windows CLI verification also covered a fresh
registry dependency and the explicit directory override. Run
`test/embedded-toolchain.ps1` against a packaged CLI to repeat the
direct-build checks.
