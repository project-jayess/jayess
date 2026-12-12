# jayess

Compile Jayess, a JavaScript-like programming language, into a native executable.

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

Native builds require a top-level `function main()` and print the executable's
absolute path. The default output directory is `build`, relative to your current
directory. Use a new or empty output directory for each invocation. To rebuild
an existing generated project, run `cargo build --manifest-path build/Cargo.toml`.

With `--emit-rust`, the CLI generates a Cargo project and prints the path to its
`Cargo.toml`. This mode does not require Cargo for sources whose dependencies
the compiler can resolve locally.
