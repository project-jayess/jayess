param([Parameter(Mandatory)] [string] $Bundle)

$ErrorActionPreference = 'Stop'
$bundlePath = (Resolve-Path -LiteralPath $Bundle).Path
$temp = Join-Path $PSScriptRoot '../temp'
New-Item -ItemType Directory -Path $temp -Force | Out-Null
$archive = Join-Path (Resolve-Path -LiteralPath $temp).Path "gui-$([guid]::NewGuid()).zip"
Add-Type -AssemblyName System.IO.Compression.FileSystem
try {
    [IO.Compression.ZipFile]::CreateFromDirectory($bundlePath, $archive, [IO.Compression.CompressionLevel]::Fastest, $true)
    Move-Item -LiteralPath $archive -Destination "$bundlePath.zip" -Force
} finally {
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive }
}
