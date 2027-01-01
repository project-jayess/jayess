# Compiler architecture

## Native compiler plan

The native compiler is written in Jayess in `.js` files. The CLI entry
is `compiler/src/main.js`. `compiler/gui/build-ui.js` renders the CEF
frontend and generates its entry under `temp/`. The entry calls the command
dispatcher and window request handlers exported by `compiler/gui/main.js`.
Both use `compiler/src/standalone/project.js` to load settings, resolve
the source graph, analyze Jayess, and write a Rust project. Native builds
then use Cargo to compile and link that project.

A fresh source build can use a native bootstrap from an earlier GitHub
release. The resulting native executable can compile both entry points.
Release packaging integrates
Cargo, rustc, and the host standard library from the revision pinned by
`compiler/vendor/rust`. The integration lives outside the upstream checkout.

Native builds unpack the toolchain into a private cache and use the selected
Cargo and rustc for dependency discovery and compilation. Rust emission
does not initialize the toolchain cache. The platform provides the linker and
SDK. GitHub Releases distributes the native executable directly.
[Integrated Rust toolchain](integrated-toolchain.md) ·
[Native CLI](compiler-cli.md) · [CEF compiler](compiler-gui.md)

## Imported compiler reference

The compiler tokenizes and parses each source file, resolves lexical bindings and function calls, checks expression and return types, and emits Rust. Each resolved binding maps to a distinct Rust local even when nested blocks shadow a name. Syntax and semantic diagnostics include source locations. [Lexer](../compiler/src/lexer.js) · [Parser](../compiler/src/parser.js) · [Binding analysis](../compiler/src/semantic/resolve-bindings.js) · [Rust emitter](../compiler/src/rust/emit-entry.js)

The file API resolves a closed dependency graph before analyzing functions. Direct calls select Rust specializations by argument shape. One reachability pass follows resolved call edges to select specializations, then the emitter writes a separate Rust file for each selected module. [Module resolution](module-resolution.md) · [Function parameters](functions.md)

Partial declarations are assembled in their owning module before normal class
analysis. The merge carries each member's source location into diagnostics.
Directory discovery supplements those declarations during file graph resolution.
[Partial classes](partial-classes.md)

## Scope ownership

Scalars use Rust locals. Strings, fixed-shape aggregates, and callable values have reference-counted owners. Returning a local transfers its owner. Aliases and aggregate slots hold their own references. Arrays, objects, and closures compare by allocation identity. [Array and object rules](aggregates.md)

When multiple value types can reach an expression, the compiler represents those alternatives with nested Rust `Result` types. Nullable values use `Option`. Reads, conditional branches, and returns share one conversion path that preserves the selected type and its ownership. A `var` can receive any alternative in its inferred type.

Binding analysis records references crossing closure boundaries. Immutable captures are copied or shared according to value type. Mutable captures use shared cells so all closures observe changes to the original binding, including after scope exit. The current subset rejects mutable captures that can hold closures, including objects containing closures. This prevents reference cycles through those cells while general cyclic value ownership remains open.
