param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'This test checks Windows executable resources.' }
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$id = [guid]::NewGuid().ToString('N').Substring(0,8)
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/wm-$id")).FullName
$version = '1.2.3-rc.1'

foreach ($starter in 'webgui','cef') {
    $settings = @{ name = "jayess-$starter-probe"; version = $version }
    $display = $settings.name
    if ($starter -eq 'webgui') {
        $display = 'Jayess WebGUI Viewer'
        $settings.productName = $display
        Copy-Item -LiteralPath (Join-Path $repo 'assets/jayess_logo_256x256.png') -Destination (Join-Path $work 'icon.png')
        $settings.jayess = @{ icon = 'icon.png' }
    }
    $manifest = Join-Path $work "$starter.json"
    $settings | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $manifest -Encoding utf8
    $entry = Join-Path $repo "compiler/boilerplates/$starter/src/main.js"
    $exe = & $compilerPath $entry --package-json $manifest --no-versioned-artifacts -o (Join-Path $work $starter)
    if ($LASTEXITCODE -or !(Test-Path -LiteralPath $exe -PathType Leaf)) { throw "$starter did not build." }
    $info = [Diagnostics.FileVersionInfo]::GetVersionInfo($exe)
    if ($info.FileDescription -cne $display -or $info.ProductName -cne $display -or
        $info.FileVersion -cne $version -or $info.ProductVersion -cne $version -or
        $info.FileMajorPart -ne 1 -or $info.FileMinorPart -ne 2 -or $info.FileBuildPart -ne 3) {
        throw "$starter reported '$($info.FileDescription)' and '$($info.FileVersion)'. Expected '$display' and '$version'."
    }
    Write-Output "$starter reports '$display' ($version) in Windows executable details."
}
