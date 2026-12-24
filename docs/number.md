# Number predicates and parsing

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Import these helpers from `jayess:number`. They use Rust's standard library and work with both transpile-only and native compilation.

| Function | Result |
| --- | --- |
| `isFinite(value)` | `true` for finite numbers |
| `isInteger(value)` | `true` for finite numbers with no fractional part |
| `parseInt(text)` | A number for decimal digits with an optional sign |
| `parseFloat(text)` | A number for decimal floating-point text with an optional sign and exponent |

Both predicates return `false` for other value types. The parse helpers require strings, trim leading and trailing ASCII whitespace, and consume the entire remaining text. Empty or invalid text and results outside the finite range return `null`.

Run `node custom-test/numeric-modules/run.js` to build the math and number probe. It prints the extrema arguments in evaluation order followed by `42`.
