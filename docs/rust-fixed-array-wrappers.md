# Rust wrappers inside fixed arrays

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Fixed-size Rust arrays can hold supported `Box<T>`, `Rc<T>`,
`Arc<T>`, and `Cow<T>` elements. Each slot uses the same Jayess type
and conversion as the corresponding wrapper passed on its own.
For example, `[Arc<str>; 2]` maps to a two-slot Jayess array of
strings, and `Vec<[Rc<str>; 2]>` maps to an immutable sequence of
two-slot arrays.

Direct parameters can also borrow converted wrappers, such as
`&[&Box<str>; 2]`. The temporary boxes live through the call, and
returned text is copied into Jayess. `Cow` inputs use the owned
variant. Returned borrowed and owned variants use the same result
conversion.

Fixed arrays keep their existing length, element type, and layout
limits. A wrapper around a nested fixed array still counts the
nested slots toward the layout limit.

Run `node custom-test/rust-fixed-arrays/run-wrappers.js` to compare
transpile-only and native-build output and run the executable. It
checks borrowed boxes, copy-on-write text, and shared values in
fixed-array rows, then prints `42`.
