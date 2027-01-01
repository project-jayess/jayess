# Native library probe

From this directory, build the C ABI fixture with Rust and then build the
Jayess app. On Windows PowerShell, run:

```powershell
rustc --edition=2024 --crate-type cdylib native/math.rs -o native/math.dll
$app = jayess src/main.js
& $app
```

On Linux or macOS, run:

```bash
case "$(uname -s)" in
  Linux) library=libmath.so ;;
  Darwin) library=libmath.dylib ;;
esac
rustc --edition=2024 --crate-type cdylib native/math.rs -o "native/$library"
app=$(jayess src/main.js)
"$app"
```

The app prints `42` and exits with status zero. Keep the bundled
`native-libraries/` directory beside the executable when moving it.
