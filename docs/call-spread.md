# Spread in call arguments

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Use `...values` in an argument list to pass the slots of a fixed array
as individual arguments. Ordinary arguments and multiple spreads can
appear in the same call.

```js
function total(a, b, c) { return a + b + c; }
const pair = [19, 20];
const score = total(...pair, 3);
```

The compiler checks argument count and slot types after expansion.
The receiver is selected before evaluating the arguments. Arguments
run from left to right. Each spread operand runs once, and its slots
are copied before the next argument runs. An optional call with a
null receiver skips the argument list.

The array length must be known during compilation. Operations that
require explicit source arguments, such as worker definitions and
packaged asset calls, retain their explicit argument syntax.

Run `node custom-test/call-spread/run.js` to verify that transpile-only
and native-build output match. The probe prints `42` and saves the
executable under `custom-test/call-spread/dist/`.
