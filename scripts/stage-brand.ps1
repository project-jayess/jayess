param(
    [Parameter(Mandatory)] [string] $Work,
    [switch] $Gui
)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$metadata = Get-Content (Join-Path $repo 'compiler/package.json') -Raw | ConvertFrom-Json
$productName = if ($Gui) { 'Jayess Compiler' } else { 'Jayess' }
$metadata | Add-Member -NotePropertyName productName -NotePropertyValue $productName -Force
foreach ($property in $metadata.jayess.rustCrates.PSObject.Properties) {
    $crate = $property.Value
    $crate.path = (Resolve-Path (Join-Path $repo "compiler/$($crate.path)")).Path
}
$icon = 'jayess_logo_256x256.png'
Copy-Item -LiteralPath (Join-Path $repo "assets/$icon") -Destination $Work
$metadata.jayess | Add-Member -NotePropertyName icon -NotePropertyValue $icon -Force
$version = (Get-Content (Join-Path $repo package.json) -Raw | ConvertFrom-Json).version
$metadata | Add-Member -NotePropertyName version -NotePropertyValue $version -Force
$manifest = Join-Path $Work branded.json
[IO.File]::WriteAllText($manifest, ($metadata | ConvertTo-Json -Depth 12), (New-Object Text.UTF8Encoding($false)))
$manifest
