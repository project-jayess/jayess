param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$work = (New-Item -ItemType Directory -Path (Join-Path $repo "temp/cargo-diagnostics-$([guid]::NewGuid().ToString('N').Substring(0, 6))")).FullName
New-Item -ItemType Directory -Path (Join-Path $work 'native/src') | Out-Null
Set-Content -LiteralPath (Join-Path $work 'native/Cargo.toml') @'
[package]
name = "diagnostics-probe"
version = "0.1.0"
edition = "2021"
'@
Set-Content -LiteralPath (Join-Path $work 'package.json') '{"jayess":{"rustCrates":{"probe":{"path":"native","packageName":"diagnostics-probe"}}}}'
$entry = Join-Path $work 'main.js'
Set-Content -LiteralPath $entry 'import { answer } from "rust:probe"; function main() { return answer(); }'
$source = Join-Path $work 'native/src/lib.rs'
$log = Join-Path $work 'cargo.stderr'

Set-Content -LiteralPath $source 'pub fn answer() -> i32 { let unused_probe = 1; 42 }'
$program = @(& $exe $entry -o (Join-Path $work 'success') 2> $log)
if ($LASTEXITCODE -ne 0 -or $program.Count -ne 1 -or !(Test-Path -LiteralPath $program[0] -PathType Leaf)) {
    throw 'The Rust warning probe did not build.'
}
if ((Select-String -LiteralPath $log -SimpleMatch 'unused_probe' -Quiet) -or
    !(Select-String -LiteralPath $log -Pattern '^Cargo \[=+\] 100%$' -Quiet)) {
    throw 'The successful build displayed Rust warnings or omitted Cargo progress.'
}

Set-Content -LiteralPath $source 'pub fn answer() -> i32 { let value: i32 = "type error"; value }'
$failed = @(& $exe $entry -o (Join-Path $work 'failure') 2> $log)
if ($LASTEXITCODE -ne 1 -or $failed.Count -ne 0 -or
    !(Select-String -LiteralPath $log -SimpleMatch 'mismatched types' -Quiet) -or
    !(Select-String -LiteralPath $log -SimpleMatch 'let value: i32' -Quiet)) {
    throw 'The failed build did not surface the rendered Rust diagnostic.'
}
'Rust warnings are hidden and Rust errors retain their source details.'
