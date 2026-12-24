param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$work = (New-Item -ItemType Directory -Force -Path (Join-Path $repo "temp/gui-probe-$([guid]::NewGuid())")).FullName
$settings = Join-Path $repo 'compiler/package.json'
$probe = & $exe (Join-Path $repo 'custom-test/gui-compiler/main.js') --package-json $settings -o (Join-Path $work probe)
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $probe -PathType Leaf)) { throw 'GUI compiler probe build failed.' }

$originalJob = $env:JAYESS_GUI_PROBE_JOB
$originalRequest = $env:JAYESS_GUI_PROBE_REQUEST
try {
    $entry = Join-Path $repo 'custom-test/native-compiler/main.js'
    $manifest = Join-Path $work package.json
    Set-Content -LiteralPath $manifest '{"name":"gui-probe","version":"2.3.4"}'
    $icon = Join-Path $repo 'assets/jayess_logo_32x32.png'
    foreach ($job in 'emit-rust','build') {
        $env:JAYESS_GUI_PROBE_JOB = $job
        $output = Join-Path $work $job
        $env:JAYESS_GUI_PROBE_REQUEST = @{
            entry = $entry; output = $output; packageJson = $manifest; icon = $icon
            outputName = 'gui-probe'; versionedOutputDir = $true; versionedArtifacts = $false
        } | ConvertTo-Json -Compress
        $artifact = & $probe
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $artifact -PathType Leaf)) { throw "GUI request failed: $job" }
        if (!(Test-Path -LiteralPath (Join-Path $output '2.3.4/src/jayess_app_icon.png'))) {
            throw 'GUI request did not apply the version directory and icon.'
        }
        if ($job -eq 'build') {
            if ([IO.Path]::GetFileNameWithoutExtension($artifact) -ne 'gui-probe') { throw 'Unexpected GUI artifact name.' }
            $answer = & $artifact
            if ($LASTEXITCODE -ne 42 -or $answer -ne '42') { throw 'GUI build produced the wrong program result.' }
        }
    }
} finally {
    $env:JAYESS_GUI_PROBE_JOB = $originalJob
    $env:JAYESS_GUI_PROBE_REQUEST = $originalRequest
}
Write-Output 'GUI request handler passed native build and Rust emission checks.'
exit 0
