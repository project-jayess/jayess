# Development workflow

Build the compiler from the [repository root](../README.md#build-the-compiler)
and test the executables staged under `dist/`.
[Testing built executables](testing-built-executables.md) covers the
automated CLI checks, the native fixture corpus, and the CEF windows.

## Manual probes

Build a probe's Jayess entry directly with the native CLI. For example,
from the repository root in PowerShell:

```powershell
$program = jayess custom-test/standalone-loops/src/main.js -o temp/loops
& $program
$LASTEXITCODE
```

This program prints `42` and exits with status `42`. Keep any fixture
manifest and assets alongside the entry. Some probes require platform
libraries, a desktop session, a native host, or a service fixture. See
the feature guide for those prerequisites.

## Historical Node.js runners

Commands such as `node custom-test/<feature>/run.js` refer to imported
verification runners. They expect the original JavaScript compiler
checkout, package layout, and dependencies. The current root package
provides the native compiler build commands. Use the native entry point
above to exercise a fixture here. Comparing both compiler implementations,
starting hosts, or checking staged output can require the original runner.

[Manual feature projects](../custom-test/README.md) ·
[Compiler checklist](../checklist.md#native-jayess-compiler)

Keep automated tests in `test/`, feature fixtures in `custom-test/`, and
temporary builds under `temp/`.
