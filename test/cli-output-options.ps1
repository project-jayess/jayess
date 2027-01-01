param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$work = (New-Item -ItemType Directory -Force -Path (Join-Path $repo "temp/cli-options-$([guid]::NewGuid())")).FullName
$entry = Join-Path $repo 'custom-test/native-compiler/main.js'
$icon = Join-Path $repo 'assets/jayess_logo_32x32.png'
$settings = Join-Path $work package.json
Set-Content -LiteralPath $settings '{"version":"1.2.3","jayess":{"versionedArtifacts":false}}'

$output = Join-Path $work build
$app = & $exe $entry -o $output "--package-json=$settings" --output-name example --icon $icon --versioned-output-dir --versioned-artifacts
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $app -PathType Leaf)) { throw 'CLI build failed.' }
$name = Split-Path -Leaf $app
if ($name -notin 'example-1.2.3', 'example-1.2.3.exe') { throw "Unexpected native artifact: $name" }
$artifactDirectory = Split-Path -Parent $app
foreach ($stem in 'jayess_program', 'example') {
    if (Test-Path -LiteralPath (Join-Path $artifactDirectory "$stem$([IO.Path]::GetExtension($app))")) {
        throw "Unexpected unversioned executable: $stem"
    }
}
$workspace = Get-ChildItem -LiteralPath (Join-Path $work 'build-rust') -Directory | Select-Object -First 1
if ((Split-Path $artifactDirectory -Leaf) -cne '1.2.3' -or (Test-Path (Join-Path $artifactDirectory 'Cargo.toml')) -or
    !(Test-Path -LiteralPath (Join-Path $workspace.FullName 'src/jayess_app_icon.png'))) {
    throw 'The versioned artifact or generated workspace icon is missing.'
}
$answer = & $app
if ($LASTEXITCODE -ne 42 -or $answer -ne '42') { throw 'Versioned program returned the wrong result.' }

$rejected = Join-Path $work rejected
& $exe $entry -o $rejected --output-name=../unsafe --emit-rust 2> (Join-Path $work rejected.stderr)
if ($LASTEXITCODE -ne 1 -or (Test-Path -LiteralPath $rejected)) { throw 'Invalid output name was accepted.' }
Write-Output 'CLI output options passed.'
exit 0
