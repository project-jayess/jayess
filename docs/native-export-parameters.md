# Parameter binding in shared-library exports

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Use `exportParameters` with either file API when an exported Jayess function
uses destructuring, defaults, or a rest parameter. Each descriptor supplies
one native argument, even when a pattern binds several names. Jayess binds
them in source order, so a default expression can use earlier bindings.
Functions with only required identifier parameters default to `number`
parameters.

```js
function score({ base }, bonus = base, ...extras) {
  const [extra = 0] = extras;
  return base + bonus + extra;
}

export { score as scoreDefault, score as scoreWithExtra };
```

Add the export descriptors to the project manifest:

```json
{
  "jayess": {
    "projectKind": "shared-library",
    "exportParameters": {
      "scoreDefault": [{ "base": "number" }],
      "scoreWithExtra": [{ "base": "number" }, "number?", "number"]
    }
  }
}
```

```sh
jayess library.js --emit-rust -o temp/shared-source
jayess library.js -o temp/shared-native
```

Each symbol has a fixed signature in `jayess.h`. The descriptor list can
omit trailing fixed parameters with defaults. `scoreDefault` always uses the
bonus default and gets an empty rest array. `scoreWithExtra` gets a
one-element rest array. Pass a `JayessOptionalNumber` with `present` set to
zero to use the bonus default, or set it to one to pass the number.

Run `node custom-test/shared-library-parameters/run.js` to compare the Rust,
Cargo manifest, and C header from both compiler modes and run a native host.
The host prints `42` after checking object and array patterns, omitted and
nullable defaults, and rest arguments. You can rerun the host beside its
shared library in `custom-test/shared-library-parameters/dist/`.
