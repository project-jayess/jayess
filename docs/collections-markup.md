# JSX markup in collections and generator completions

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Use JSX markup as a map key, map value, or set member. Collection comparisons use the serialized markup text within the markup type. Separately constructed fragments with the same text compare equal, and a plain string with the same text remains a separate key or member.

Use `isMarkup(value)` from `jayess:xml` to narrow a retrieved collection value. Use the narrowed result as a child in another JSX element or pass it to `xml.parse`.

To retrieve markup from a completed generator, pass any markup fragment as the second argument to `iterator.completion(handle, example)`. The example selects the markup type. The returned fragment retains its own text.

Run `node custom-test/collections-markup/run.js` to compare transpile-only output with the native build. The probe prints `42` and saves the executable under `custom-test/collections-markup/dist/`.
