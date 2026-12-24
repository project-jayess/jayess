param(
    [Parameter(Mandatory)] [string] $Executable,
    [Parameter(Mandatory)] [string] $Target
)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$magic = [Text.Encoding]::ASCII.GetBytes('JAYESS_RUST_0001')
$components = 'rustc', 'rust-std', 'cargo'
$paths = @()
if (!$env:JAYESS_RUST_ARCHIVES) {
    $revision = & git -C $repo rev-parse ':compiler/vendor/rust'
    if ($LASTEXITCODE -ne 0 -or !$revision) { throw 'Could not read the pinned Rust revision.' }
    $cache = Join-Path $repo "temp/embedded-rust/$revision/$Target"
    New-Item -ItemType Directory -Path $cache -Force | Out-Null
}
foreach ($component in $components) {
    if ($env:JAYESS_RUST_ARCHIVES) {
        $paths += (Resolve-Path -LiteralPath (Join-Path $env:JAYESS_RUST_ARCHIVES "$component.tar.xz")).Path
        continue
    }
    $name = "$component-nightly-$Target.tar.xz"
    $path = Join-Path $cache $name
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) {
        $partial = "$path.$([guid]::NewGuid().ToString('N')).part"
        try {
            Invoke-WebRequest -UseBasicParsing "https://ci-artifacts.rust-lang.org/rustc-builds/$revision/$name" -OutFile $partial
            if (!(Test-Path -LiteralPath $path -PathType Leaf)) { Move-Item -LiteralPath $partial -Destination $path }
        } finally {
            if (Test-Path -LiteralPath $partial) { Remove-Item -LiteralPath $partial }
        }
    }
    $paths += $path
}

$buffer = New-Object byte[] (1024 * 1024)
$digest = [Security.Cryptography.IncrementalHash]::CreateHash([Security.Cryptography.HashAlgorithmName]::SHA256)
$file = [IO.File]::Open($Executable, [IO.FileMode]::Append)
$writer = New-Object IO.BinaryWriter($file)
try {
    $lengths = @()
    foreach ($path in $paths) {
        $inputFile = [IO.File]::OpenRead($path)
        try {
            if ($inputFile.Length -eq 0) { throw "Empty Rust toolchain archive at $path." }
            $lengths += [uint64] $inputFile.Length
            while (($count = $inputFile.Read($buffer, 0, $buffer.Length)) -gt 0) {
                $file.Write($buffer, 0, $count)
                $digest.AppendData($buffer, 0, $count)
            }
        } finally { $inputFile.Dispose() }
    }
    $writer.Write($magic)
    foreach ($length in $lengths) { $writer.Write([uint64] $length) }
    $writer.Write($digest.GetHashAndReset())
} finally {
    $writer.Dispose()
    $digest.Dispose()
}
