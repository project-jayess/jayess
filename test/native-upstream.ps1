param(
    [Parameter(Mandatory)] [string] $Compiler,
    [Parameter(Mandatory)] [string] $RustBin,
    [Parameter(Mandatory)] [string] $CargoBin,
    [string] $SourceCheckout
)

$ErrorActionPreference = 'Stop'
$repository = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$revision = & git -C $repository rev-parse ':compiler/vendor/rust'
if ($LASTEXITCODE -ne 0) { throw 'Could not read the upstream Rust gitlink.' }
$rust = (Resolve-Path -LiteralPath $RustBin).Path
$cargo = (Resolve-Path -LiteralPath $CargoBin).Path
$rustc = Join-Path $rust $(if ($IsWindows) { 'rustc.exe' } else { 'rustc' })
$version = & $rustc -vV
if ($LASTEXITCODE -ne 0) { throw 'Could not read the rustc version.' }
if ($version -notcontains "commit-hash: $revision") {
    if (!$SourceCheckout -or $version -notcontains 'commit-hash: unknown') {
        throw "Expected rustc from upstream commit $revision."
    }
    $source = (Resolve-Path -LiteralPath $SourceCheckout).Path
    $sourceRevision = & git -C $source rev-parse HEAD
    if ($LASTEXITCODE -ne 0 -or $sourceRevision -ne $revision) { throw 'Source checkout is at a different revision.' }
    $changes = & git -C $source status --porcelain --untracked-files=no
    if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Expected a clean source checkout.' }
    $build = (Join-Path $source build) + [IO.Path]::DirectorySeparatorChar
    $comparison = if ($IsWindows) { [StringComparison]::OrdinalIgnoreCase } else { [StringComparison]::Ordinal }
    if (!$rust.StartsWith($build, $comparison) -or (Split-Path (Split-Path $rust -Parent) -Leaf) -ne 'stage1') {
        throw 'Expected the stage 1 rustc from the supplied source checkout.'
    }
}

$previousPath = $env:Path
$previousRustc = $env:RUSTC
try {
    $env:RUSTC = $rustc
    $env:Path = @($cargo, $rust, $previousPath) -join [IO.Path]::PathSeparator
    $expectedCargo = Join-Path $cargo $(if ($IsWindows) { 'cargo.exe' } else { 'cargo' })
    $resolvedCargo = Get-Command cargo -CommandType Application | Select-Object -First 1
    if ($resolvedCargo.Source -ne $expectedCargo) {
        throw 'The selected Cargo executable must be first on PATH.'
    }
    & (Join-Path $PSScriptRoot native-corpus.ps1) -Compiler $Compiler
} finally {
    $env:Path = $previousPath
    $env:RUSTC = $previousRustc
}
