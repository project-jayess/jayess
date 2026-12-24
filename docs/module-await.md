# Top-level await

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

A module initializer can await a Jayess task before publishing an
export or running its next statement. The same rules apply to entry
modules and imported modules.

```js
import { delay } from "jayess:async";

export const score = await delay(42, 1);
```

The compiler resolves the complete import graph before producing Rust.
On each native thread, initialization runs once in dependency order.
An importer starts after its dependencies finish, including their
awaited cleanup. Sibling imports and re-exports retain source order.
The executable calls `main` after initialization. A shared library
finishes initialization before the first exported call on that thread.

Awaited rejections use ordinary `try`, `catch`, and `finally` behavior.
Typed non-string rejections require a local catch in an initializer.
An escaping string rejection stops initialization and prevents importers
from running. Shared-library status wrappers report the initial failure and
report incomplete initialization on later calls on that thread. The
compiler diagnoses import cycles during graph resolution. [Module resolution](module-resolution.md) · [Shared-library status](native-export-status.md)

Top-level blocks can suspend. Functions and class initialization keep
their own suspension rules. [Async functions](async-await.md) · [Class statics](class-statics.md)

Run `node custom-test/module-await/run.js` to compare the generated Rust
in both compiler modes. The executable in `custom-test/module-await/dist/`
checks shared dependency initialization, sibling order, and awaited
cleanup. It prints `42` and exits with status `42`.
