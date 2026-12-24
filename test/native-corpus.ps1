param(
    [Parameter(Mandatory)] [string] $Compiler,
    [string] $Rustc
)

$ErrorActionPreference = 'Stop'
$repository = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$work = Join-Path $repository ('temp/native-corpus-' + [guid]::NewGuid())

foreach ($probe in 'native-compiler', 'standalone-loops', 'standalone-closures', 'standalone-patterns', 'standalone-modules') {
    $source = if ($probe -eq 'native-compiler') { 'main.js' } else { 'src/main.js' }
    $entry = Join-Path $repository "custom-test/$probe/$source"
    $binary = & $compilerPath $entry -o (Join-Path $work $probe)
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $binary -PathType Leaf)) { throw "Build failed for $probe." }
    $output = & $binary
    if ($LASTEXITCODE -ne 42 -or $output -ne '42') { throw "Runtime probe failed for $probe." }
    Write-Output "Passed $probe"
}

$project = Join-Path $repository 'custom-test/shared-library'
$library = & $compilerPath (Join-Path $project src/library.js) "--package-json=$(Join-Path $project package.json)" -o (Join-Path $work library)
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $library -PathType Leaf) -or $library -notmatch '-1\.2\.3\.(dll|dylib|so)$') {
    throw 'Versioned shared library build failed.'
}
if (!(Test-Path -LiteralPath (Join-Path $work library/jayess.h))) { throw 'Missing C header.' }
if ($Rustc) {
    $hostName = if ($IsWindows) { 'library-host.exe' } else { 'library-host' }
    $caller = Join-Path $work $hostName
    & $Rustc --edition=2021 (Join-Path $project src/host.rs) -o $caller
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $caller -PathType Leaf)) { throw 'Shared library host build failed.' }
    $result = & $caller $library
    if ($LASTEXITCODE -ne 0 -or $result -ne 'Jayess library result: 42') { throw 'Shared library ABI checks failed.' }
    Write-Output 'Passed shared-library ABI calls'
}
Write-Output 'Native corpus and shared-library checks passed.'
