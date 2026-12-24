param([string] $Executable, [string] $Destination, [string] $Version)

$source = Split-Path $Executable
$stem = [IO.Path]::GetFileNameWithoutExtension($Executable)
$original = $stem -replace "-$([regex]::Escape($Version))$", ''
$versioned = Split-Path -Leaf $Destination
New-Item -ItemType Directory -Path $Destination -Force | Out-Null
foreach ($file in Get-ChildItem -LiteralPath $source) {
    $name = $file.Name
    if ($original -ne $stem -and $name -eq "$original.dll") { continue }
    if ($name -eq "$stem.dll") {
        Copy-Item -LiteralPath $file.FullName -Destination (Join-Path $Destination "$versioned.dll") -Force
    } elseif ($name -eq 'locales' -or $name -match '\.(dll|pak|dat|bin)$|^(CREDITS|LICENSE)\.|^vk_swiftshader_icd\.json$') {
        Copy-Item -LiteralPath $file.FullName -Destination $Destination -Force -Recurse
    }
}
$versionedPath = Join-Path $Destination "$versioned.exe"
Copy-Item -LiteralPath $Executable -Destination $versionedPath -Force
& (Join-Path $PSScriptRoot 'zip-gui.ps1') -Bundle $Destination
$versionedPath
