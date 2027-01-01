param([string] $Target = 'host', [string] $Compiler)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$gui = $Target -eq 'gui'
$hostTarget = if ([Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString() -eq 'X64') { 'win64' } else { '' }
if ($Target -in 'host', 'gui') { $Target = $hostTarget }
if ($Target -eq 'mac') { $Target = 'mac-arm64' }
$row = Get-Content (Join-Path $PSScriptRoot 'targets.txt') | Where-Object { $_.Split('|')[0] -ceq $Target }
if (!$row) { throw "Unsupported Rust target '$Target' on this build host." }
$name, $triple, $platformName = $row.Split('|')
$suffix = if ($name -eq 'win64') { '.exe' } else { '' }
$work = (New-Item -ItemType Directory -Force -Path (Join-Path $repo "temp/b-$([guid]::NewGuid().ToString('N').Substring(0,8))")).FullName
$version = (Get-Content (Join-Path $repo package.json) -Raw | ConvertFrom-Json).version
$destination = Join-Path $repo dist
$local = Join-Path $destination "jayess-$version-windows-x64.exe"
if ($hostTarget -and !(Test-Path -LiteralPath $local -PathType Leaf)) {
    $legacy = Join-Path $destination 'windows-x64'
    $local = (Get-ChildItem -LiteralPath $destination,$legacy -Filter 'jayess-*-windows-x64.exe' -File -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
}
if (!$Compiler) { $Compiler = $env:JAYESS_COMPILER }
if ($Compiler) {
    $Compiler = (Resolve-Path -LiteralPath $Compiler).Path
} elseif ($hostTarget -and $local -and (Test-Path -LiteralPath $local -PathType Leaf)) {
    $Compiler = Join-Path $work 'bootstrap.exe'
    Copy-Item -LiteralPath $local -Destination $Compiler
} elseif (Get-Command jayess.exe -CommandType Application -ErrorAction SilentlyContinue) {
    $Compiler = (Get-Command jayess.exe -CommandType Application).Source
} else {
    throw 'Provide a native bootstrap compiler with -Compiler, JAYESS_COMPILER, or PATH.'
}

$settings = & (Join-Path $PSScriptRoot 'stage-brand.ps1') -Work $work -Gui:$gui
$project = Join-Path $work project
if ($gui) {
    $guiSource = Join-Path $repo 'compiler/gui'
    $renderer = & $Compiler (Join-Path $guiSource 'build-ui.js') -o (Join-Path $work renderer)
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $renderer -PathType Leaf)) { throw 'Rino GUI renderer build failed.' }
    $entry = & $renderer $guiSource (Join-Path $work desktop)
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $entry -PathType Leaf)) { throw 'Rino GUI rendering failed.' }
    $artifact = & $Compiler $entry --package-json $settings -o $project
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $artifact -PathType Leaf)) { throw 'GUI build failed.' }
    $launcher = & $Compiler (Join-Path $repo 'compiler/gui/launcher.js') --package-json $settings -o (Join-Path $work launcher)
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $launcher -PathType Leaf)) { throw 'GUI launcher build failed.' }
    & (Join-Path $PSScriptRoot 'embed-toolchain.ps1') -Executable $artifact -Target $triple
    & (Join-Path $PSScriptRoot 'stage-gui.ps1') -Executable $artifact -Launcher $launcher -Destination (Join-Path $destination "jayess-gui-$version-$platformName") -Version $version
    return
}

$entry = Join-Path $repo 'compiler/src/main.js'
$manifest = & $Compiler $entry --package-json $settings -o $project --emit-rust
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $manifest -PathType Leaf)) { throw 'Rust generation failed.' }
$build = Join-Path $work target
& cargo build --release --target $triple --manifest-path $manifest --target-dir $build | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'Cargo build failed.' }
$artifact = Join-Path $build "$triple/release/jayess_program$suffix"
& (Join-Path $PSScriptRoot 'embed-toolchain.ps1') -Executable $artifact -Target $triple
New-Item -ItemType Directory -Path $destination -Force | Out-Null
$versioned = Join-Path $destination "jayess-$version-$platformName$suffix"
Copy-Item -LiteralPath $artifact -Destination $versioned -Force
if ($platformName.StartsWith('linux-')) {
    Copy-Item -LiteralPath (Join-Path $work 'jayess_logo_256x256.png') -Destination (Join-Path $destination 'jayess.png') -Force
}
$versioned
