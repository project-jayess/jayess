# Rust C string interop

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Jayess strings can cross a Rust crate boundary as `CString`,
`&CString`, or `&CStr`. The compiler constructs a NUL-terminated
`CString` and keeps it alive through the call and result conversion
when the Rust parameter borrows it. An embedded NUL byte raises a
catchable Jayess string before the Rust function runs.
[Rust CString API](https://doc.rust-lang.org/std/ffi/struct.CString.html)

Returned C strings are copied into Jayess strings without the trailing
terminator. A returned C string containing invalid UTF-8 raises a
catchable string. Empty strings are supported.
[Rust CStr UTF-8 conversion](https://doc.rust-lang.org/std/ffi/struct.CStr.html#method.to_str)

The bridge also supports compatible boxed, shared, copy-on-write, and
optional C strings and sequences of owned C strings. See
[borrowed text sequences](rust-borrowed-text-buffers.md) for `&CStr`
and `&CString` elements. Raw pointers, mutable references, and static
input borrows remain unsupported.

Run `node custom-test/rust-c-string-interop/run.js` to compare
transpile-only and native-build output and run the executable. It
checks Unicode, empty and nullable values, boxed and shared results,
and the NUL and UTF-8 errors, then prints `42`.
