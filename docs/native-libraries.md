# Import a compiled native library

Use a named `lib:` import from a Jayess executable. Declare the library files
and C ABI function signatures in the project's `package.json`. Relative
paths start at that manifest and must stay inside the project.

```js
import { add } from "lib:math";
import { print } from "jayess:console";

function main() {
  print(add(20, 22));
}
```

```json
{
  "jayess": {
    "nativeLibraries": {
      "math": {
        "windows-x64": "./native/math.dll",
        "linux-x64": "./native/libmath.so",
        "macos-arm64": "./native/libmath.dylib",
        "signatures": {
          "add": { "parameters": ["i32", "i32"], "result": "i32" }
        }
      }
    }
  }
}
```

Provide the entry for the OS and architecture where you build the app.
Jayess copies the selected file into `dist/native-libraries/` beside the
executable, or into the corresponding location inside an app bundle. Ship
that directory with the executable. The loader locates it relative to the
executable and opens the library on the first call. Any dependencies of the
library must be installed or locatable by the platform's native loader.

**Transpile into Rust** copies the selected library into the generated
Cargo project. If you build that project with Cargo yourself, copy its
`native-libraries/` directory beside the executable before running it.
Generate the Cargo project for the same platform on which Cargo will build it.

## Signatures and errors

Arguments and results accept `i8`, `u8`, `i16`, `u16`, `i32`, `u32`, `i64`,
`u64`, `f32`, and `f64`. Use `"result": "void"` for a function that returns
no value. The Jayess call returns `null`. Integer arguments and results must
fit within Jayess's safe integer range. Missing libraries and symbols throw
catchable runtime errors.

The signature must match the exported C ABI exactly. A mismatch can crash
the process. Use trusted binaries. For Rust binaries, export a C ABI function
with `#[unsafe(no_mangle)]` and `pub extern "C"`. For C++, use a C-compatible
wrapper. Strings, pointers, buffers, variadic functions, and platform-specific
calling conventions are outside this interface.

When you have Rust source or a Cargo package, use a
[`rust:` import](standalone-cargo.md) and let Cargo build and link it.

The [manual probe](../custom-test/native-library/) prints `42` after testing
integer and floating-point calls, a void return, and a missing symbol.
