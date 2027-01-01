param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$entry = Join-Path $repo 'custom-test/native-compiler/main.js'
$id = [guid]::NewGuid().ToString('N').Substring(0, 12)
$work = (New-Item -ItemType Directory -Force -Path (Join-Path $repo "temp/e-$id")).FullName
$original = @{ Path = $env:Path; RUSTC = $env:RUSTC; CARGO_HOME = $env:CARGO_HOME; JAYESS_TOOLCHAIN_CACHE = $env:JAYESS_TOOLCHAIN_CACHE }
try {
    $separator = [IO.Path]::PathSeparator
    $env:Path = ($original.Path.Split($separator) | Where-Object {
        $_ -and !(Test-Path (Join-Path $_ cargo)) -and !(Test-Path (Join-Path $_ cargo.exe)) -and
            !(Test-Path (Join-Path $_ rustc)) -and !(Test-Path (Join-Path $_ rustc.exe))
    }) -join $separator
    if (Get-Command cargo,rustc -CommandType Application -ErrorAction SilentlyContinue) { throw 'Rust is still on PATH.' }
    $env:RUSTC = Join-Path $work nonexistent-rustc
    $env:CARGO_HOME = Join-Path $work cargo-home
    $env:JAYESS_TOOLCHAIN_CACHE = Join-Path $work rust
    $manifest = & $exe $entry --emit-rust -o (Join-Path $work emitted)
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $manifest) -or (Test-Path $env:JAYESS_TOOLCHAIN_CACHE)) {
        throw 'Rust emission should succeed without installing the embedded toolchain.'
    }
    foreach ($request in 'default','custom') {
        $output = Join-Path $work $request
        $arguments = @($entry, '-o', $output)
        if ($request -eq 'custom') {
            $selected = Get-ChildItem $env:JAYESS_TOOLCHAIN_CACHE -Directory | Where-Object {
                Test-Path -LiteralPath (Join-Path $_.FullName '.complete')
            } | Select-Object -First 1
            if (!$selected) { throw 'Embedded toolchain was not installed.' }
            $arguments += @('--toolchain', $selected.FullName)
        }
        $app = & $exe @arguments
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $app)) { throw "Build failed with $request toolchain." }
        $artifactDirectory = Split-Path -Parent $app
        if ($artifactDirectory.StartsWith('\\?\')) { $artifactDirectory = $artifactDirectory.Substring(4) }
        if ($artifactDirectory -cne $output -or @(Get-ChildItem -LiteralPath $output -Force).Count -ne 1) {
            throw "The $request build did not stage only the executable in its output directory."
        }
        $answer = & $app
        if ($LASTEXITCODE -ne 42 -or $answer -ne '42') { throw "Native program failed with $request toolchain." }
    }
    $generated = @(Get-ChildItem -LiteralPath (Join-Path $work 'build') -Recurse -File -Filter Cargo.toml |
        Where-Object { $_.Directory.Parent.FullName -eq (Join-Path $work 'build') })
    if ($generated.Count -ne 2 -or ($generated | Where-Object { !(Test-Path -LiteralPath (Join-Path $_.Directory.FullName 'target')) })) {
        throw 'Expected the generated projects and Cargo targets under build.'
    }
} finally {
    foreach ($name in $original.Keys) { [Environment]::SetEnvironmentVariable($name, $original[$name]) }
}
Write-Output 'Default embedded and explicit toolchains built and ran with Rust off PATH and separate workspace and artifact directories.'
exit 0
