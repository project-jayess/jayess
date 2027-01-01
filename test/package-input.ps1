param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$work = Join-Path $repo "temp/pi-$([guid]::NewGuid().ToString('N').Substring(0, 6))"
Copy-Item -LiteralPath (Join-Path $repo 'custom-test/project-plan') -Destination $work -Recurse
$manifest = Join-Path $work package.json
$rust = Join-Path $work emitted
$projects = & $compilerPath $manifest --emit-rust -o $rust
if ($LASTEXITCODE -ne 0 -or $projects.Count -ne 3 -or
    !(Test-Path -LiteralPath (Join-Path $rust 'group-1/generated/www/index.html'))) {
    throw 'Manifest-driven transpilation failed to render the WebGUI assets.'
}

$artifacts = & $compilerPath build --package-json $manifest
if ($LASTEXITCODE -ne 0 -or $artifacts.Count -ne 3 -or !(Test-Path -LiteralPath (Join-Path $work dist))) {
    throw 'Manifest-driven build did not stage both applications.'
}
$expected = 'WebGUI plan ready', 'Concurrent plan ready'
for ($index = 0; $index -lt $expected.Count; $index++) {
    $answer = & $artifacts[$index + 1]
    if ($LASTEXITCODE -ne 0 -or $answer -cne $expected[$index]) {
        throw "Unexpected output from package plan app $($index + 1)."
    }
}
Write-Output 'The package plan generated frontend assets, transpiled the project, and built both apps.'
