# General Jayess application

Start here for a native executable. Edit `src/main.js` to add application
logic and set your project name and version in `package.json`.

Run the build from this directory with the native Jayess CLI on PATH:

```sh
jayess src/main.js --out-dir build
```

Run the executable path printed by the compiler. The starter prints
`Hello from Jayess!` and exits with status `0`. For another build, use
a new or empty output directory.

To generate a Cargo project for inspection or a separate build, run:

```sh
jayess src/main.js --emit-rust --out-dir temp/rust
```
