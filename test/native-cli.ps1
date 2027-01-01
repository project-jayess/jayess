param(
    [Parameter(Mandatory)] [string] $Compiler,
    [switch] $Gui
)

$ErrorActionPreference = 'Stop'
$repository = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$work = (New-Item -ItemType Directory -Path (Join-Path $repository ('temp/native-cli-' + [guid]::NewGuid())) -Force).FullName

function Invoke-Compiler {
    param([string[]] $Arguments)
    $output = & $compilerPath @Arguments
    if ($LASTEXITCODE) { throw "Compiler failed for $Arguments" }
    return $output
}

function Assert-Rejected {
    param([string[]] $Arguments, [string] $Diagnostic)
    $stdout = Join-Path $work 'error.stdout'
    $stderr = Join-Path $work 'error.stderr'
    & $compilerPath @Arguments > $stdout 2> $stderr
    if ($LASTEXITCODE -ne 1 -or (Get-Item $stdout).Length -or !(Select-String -Path $stderr -SimpleMatch $Diagnostic)) {
        throw "Expected rejection for $Arguments with diagnostic '$Diagnostic'."
    }
}

$package = Get-Content -LiteralPath (Join-Path $repository package.json) -Raw | ConvertFrom-Json
if ((Invoke-Compiler @('-v')) -ne $package.version) { throw 'Version mismatch.' }
if ($IsWindows -and (Split-Path -Leaf $compilerPath) -cin @(
    "jayess-$($package.version)-windows-x64.exe", "jayess-gui-$($package.version)-windows-x64.exe"
)) {
    $metadata = (Get-Item -LiteralPath $compilerPath).VersionInfo
    if ($metadata.FileVersion -cne $package.version -or $metadata.ProductVersion -cne $package.version) {
        throw 'The Windows release file metadata does not match the package version.'
    }
}
$versionDirectory = New-Item -ItemType Directory -Path (Join-Path $work 'version-check')
Set-Content -LiteralPath (Join-Path $versionDirectory.FullName package.json) '{"version":"99.0.0"}'
Push-Location $versionDirectory.FullName
try {
    if ((Invoke-Compiler @('--version')) -ne $package.version) { throw 'Application manifest changed the compiler version.' }
} finally {
    Pop-Location
}
$help = (Invoke-Compiler @('-h')) -join "`n"
if ($help -notlike 'Usage: jayess*') { throw 'Missing help.' }
if ($help -match 'jayess dev\b|--include\b|--exclude\b') { throw 'Removed development options remain in help.' }
Assert-Rejected @('--unknown') 'Unknown option'
Assert-Rejected @('--out-dir=') 'requires a nonempty path'
Assert-Rejected @('--package-json') 'requires a nonempty path'
if (!$Gui) { Assert-Rejected @() 'Provide a Jayess entry file' }

$entry = Join-Path $repository 'custom-test/native-compiler/main.js'
Assert-Rejected @('dev', $entry) 'Provide one Jayess entry file or package.json'
$first = Join-Path $work 'first output'
$second = Join-Path $work second
$manifest = Invoke-Compiler @('--emit-rust', "--out-dir=$first", '--', $entry)
$secondManifest = Invoke-Compiler @($entry, '--emit-rust', '-o', $second)
foreach ($file in 'Cargo.toml', 'src/main.rs') {
    $firstHash = (Get-FileHash -LiteralPath (Join-Path $first $file)).Hash
    if ($firstHash -ne (Get-FileHash -LiteralPath (Join-Path $second $file)).Hash) {
        throw "Non-deterministic output in $file."
    }
}
if (!(Test-Path -LiteralPath $manifest) -or !(Test-Path -LiteralPath $secondManifest)) {
    throw 'Expected Cargo manifest paths.'
}
$original = (Get-FileHash -LiteralPath $manifest).Hash
Assert-Rejected @($entry, '--emit-rust', '-o', $first) 'directory must be empty'
if ($original -ne (Get-FileHash -LiteralPath $manifest).Hash) { throw 'Existing manifest was modified.' }

$invalid = Join-Path $work invalid.js
Set-Content -LiteralPath $invalid 'function main( {'
Assert-Rejected @($invalid, '--emit-rust', '-o', (Join-Path $work rejected)) 'invalid.js'
if (Test-Path -LiteralPath (Join-Path $work rejected)) { throw 'Syntax error wrote output.' }
Write-Output 'Native CLI, diagnostics, and output checks passed.'
