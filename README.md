# jayess

Compile Jayess, a JavaScript-like programming language, into a native executable or shared library.

Install Node.js 22 or newer. For native builds, also install a Rust toolchain with
`cargo` and `rustc` on your PATH.

Save this example as `hello.jayess`.

```js
function main() {
  return 0;
}
```

```sh
npx jayess@latest hello.jayess
npx jayess@latest hello.jayess --out-dir hello-build
npx jayess@latest hello.jayess --emit-rust --out-dir hello-rust
npx jayess@latest --help
```

Executable builds require a top-level `function main()`. Native builds print
the absolute path to the executable or shared library. The default output
directory is `build`, relative to your current
directory. Use a new or empty output directory for each invocation. To rebuild
an existing generated project, run `cargo build --manifest-path build/Cargo.toml`.

With `--emit-rust`, the CLI generates a Cargo project and prints the path to its
`Cargo.toml`. This mode does not require Cargo for sources whose dependencies
the compiler can resolve locally.

## Project settings

Set compiler options in the `jayess` object in your project's `package.json`.
Jayess finds the nearest `package.json` starting in the entry file's directory.
The same settings apply to native builds and `--emit-rust`.

```json
{
  "name": "hello",
  "version": "1.2.3",
  "jayess": {
    "icon": "assets/hello.png"
  }
}
```

The icon path is relative to that `package.json`. Windows MSVC builds embed
the icon in the executable. ICO and common raster formats such as PNG and JPEG
are supported.

Native builds append the selected manifest's `version` to executable and
shared library filenames by default, for example `jayess_program-1.2.3.exe`.
The CLI prints the resulting artifact path. Set `jayess.versionedArtifacts`
to `false` to keep the original filename.

Use `--package-json` to select a manifest by a path relative to your current
directory.

```sh
npx jayess@latest src/hello.jayess --package-json config/package.json
```

Set `jayess.projectKind` to `"shared-library"` to build a native shared
library. See the [compiler project settings](https://github.com/project-jayess/jayesstorust/blob/main/docs/project-settings.md)
for export signatures, Cargo dependencies, and supported icon formats.
