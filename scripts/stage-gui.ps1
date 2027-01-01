param([string] $Executable, [string] $Launcher, [string] $Destination, [string] $Version)

$ErrorActionPreference = 'Stop'
$source = Split-Path $Executable
$stem = [IO.Path]::GetFileNameWithoutExtension($Executable)
$original = $stem -replace "-$([regex]::Escape($Version))$", ''
$versioned = Split-Path -Leaf $Destination
$work = (New-Item -ItemType Directory -Force (Join-Path $PSScriptRoot "../temp/gui-stage-$([guid]::NewGuid().ToString('N').Substring(0, 8))")).FullName
$bundle = Join-Path $work $versioned
$runtime = Join-Path $bundle runtime
New-Item -ItemType Directory -Path $runtime -Force | Out-Null
foreach ($file in Get-ChildItem -LiteralPath $source) {
    $name = $file.Name
    if ($original -ne $stem -and $name -eq "$original.dll") { continue }
    if ($name -eq "$stem.dll") {
        Copy-Item -LiteralPath $file.FullName -Destination (Join-Path $runtime 'jayess-desktop.dll') -Force
    } elseif ($name -eq 'locales' -or $name -match '\.(dll|pak|dat|bin)$|^(CREDITS|LICENSE)\.|^vk_swiftshader_icd\.json$') {
        Copy-Item -LiteralPath $file.FullName -Destination $runtime -Force -Recurse
    }
}
Copy-Item -LiteralPath $Executable -Destination (Join-Path $runtime 'jayess-desktop.exe') -Force
Copy-Item -LiteralPath $Launcher -Destination (Join-Path $bundle "$versioned.exe")
& (Join-Path $PSScriptRoot 'zip-gui.ps1') -Bundle $bundle

New-Item -ItemType Directory -Path (Split-Path $Destination) -Force | Out-Null
$previous = Join-Path $work previous
if (Test-Path -LiteralPath $Destination) { Move-Item -LiteralPath $Destination -Destination $previous }
try { Move-Item -LiteralPath $bundle -Destination $Destination }
catch {
    if (Test-Path -LiteralPath $previous) { Move-Item -LiteralPath $previous -Destination $Destination }
    throw
}
Move-Item -LiteralPath "$bundle.zip" -Destination "$Destination.zip" -Force
Join-Path $Destination "$versioned.exe"
