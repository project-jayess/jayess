# URL-encoded forms

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

`jayess:form` handles `application/x-www-form-urlencoded` data through the [query-string codec](querystring.md).

- `parseUrlEncoded(text)` returns a mutable string-valued object. Plus signs and percent-encoded spaces decode to spaces, empty fields stay empty, and the last occurrence of a field wins.
- `field(values, key)` returns the field value or `null` if absent.
- `setField(values, key, value)` mutates and returns the same object.
- `stringifyUrlEncoded(values)` accepts a string-valued object, sorts keys, and percent-encodes the result.

Run `node custom-test/form/run.js` to build and run the probe. It prints `42` and saves the executable in `custom-test/form/dist/`.

Run `node custom-test/form/run-standalone.js` to build the same probe through
the standalone compiler.
