# Jayess compiler

Preserve the semantics in [Jayess.md](Jayess.md). Follow the
[compiler architecture](docs/compiler-architecture.md) and track pending work
and completed implementation slices in [checklist.md](checklist.md).

- Keep the native compiler and its Rust integration under `compiler/`. Organize
  code by lexer, parser and AST, semantic and lifetime analysis, module
  resolution, lowering, and build driver.
- Keep `compiler/vendor/rust` at a pinned upstream revision. Put all Jayess
  code, adapters, and build configuration outside that checkout. Update the
  pin deliberately and verify compatibility.
- Integrate pinned upstream Cargo, rustc, and the host standard library inside
  the native CLI and GUI launcher executables. Materialize their payload in a
  private cache on the first native build. Use the integrated toolchain by
  default and keep the same explicit toolchain override in both interfaces.
- Validate releases with Cargo and rustc removed from PATH. Development
  bootstraps may use installed Rust. Keep platform linker and SDK requirements
  documented separately.
- Write the compiler in Jayess in `.js` source files. Reuse the compiler
  library in `compiler/src/standalone/`. Use Rust for generated code and
  native primitives. Use the pinned published CLI for bootstrapping when needed.
  The native executable and its application builds must work without Node.js,
  npm dependencies, or the JavaScript `jayesstorust` compiler.
- Keep in-memory lowering deterministic and free of implicit filesystem
  access. Keep dependency discovery and output writing in the file-based
  workflow. Invoke the toolchain only for explicit builds or test validation.
- Keep generated Rust projects, Cargo targets, and build helpers under
  `build/`. Stage runnable artifacts and their runtime files under `dist/`
  or the requested artifact directory. Reject escaping paths and protect
  sources and unrelated files from overwrite.
- Diagnose unsupported syntax, ownership shapes, and dependencies at the
  relevant stage. Preserve escaping values and drop ordinary locals at scope
  exit when Jayess semantics permit it.
- Keep automated tests in `test/` and manual probes in
  `custom-test/` and temporary files in `temp/`. Regenerate artifacts through
  the compiler. Verify the built CLI and GUI using the
  [built-executable checks](docs/testing-built-executables.md). Keep current
  build and feature guidance in `docs/`.
- Stage compiler release executables and GUI archives under `dist/`.
  Distribute the platform assets through GitHub Releases.
- Keep build and staging scripts runnable with Windows PowerShell or Bash.
  npm build commands should call those same scripts. Keep Node.js scoped
  to optional build shortcuts.

## Out-of-the-box design

- Give common operations direct source forms and useful defaults. Infer types
  and lifetimes where the source makes them clear. Resolve dependencies and
  generate build inputs through the compiler.
- Keep native window and dialog APIs focused on platform services. Applications
  can supply their own drawing and input behavior.
  [Design philosophy](docs/design-philosophy.md)
