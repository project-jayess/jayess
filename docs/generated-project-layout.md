# Generated Rust project

Use the [native CLI](compiler-cli.md) or [CEF GUI](compiler-gui.md) to
generate and build a Rust project.

```sh
jayess src/main.js --emit-rust --out-dir temp/source
jayess src/main.js --out-dir temp/native
```

Rust emission writes `Cargo.toml`, the entry Rust file, and project
assets. It prints the manifest path. A native build also invokes Cargo
and prints the executable or shared-library path. The generated source
remains available if Cargo fails. Use a new or empty output directory.

To build the emitted project separately with an installed Cargo, run
`cargo build --manifest-path temp/source/Cargo.toml`. For versioned
output directories, use the manifest path printed by Jayess.

Jayess reads the entry package's `jayess` settings. Pass
`--package-json path/to/package.json` to select a different manifest.
[Project settings](project-settings.md) ·
[Compiler library file APIs](standalone-compiler.md)

Reachable WebView asset-packing calls copy input files into the generated
`src/` directory under names derived from their contents. Keep the files
with the generated Rust project. [Packaged WebView pages](webview.md#load-content)

Automatic project selection emits `src/main.rs` when the entry module declares a valid `main()`. Otherwise it emits `src/lib.rs` for source generation. Use the explicit shared-library project kind to generate callable native exports. [Native interop](native-interop.md)
