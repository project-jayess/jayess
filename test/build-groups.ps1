param([Parameter(Mandatory)] [string] $Compiler, [string] $Toolchain = 'embedded')

$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$project = Join-Path $repo 'custom-test/build-groups'
$work = New-Item -ItemType Directory (Join-Path $repo "temp/groups-$([guid]::NewGuid().ToString('N').Substring(0,6))")
$defaults = New-Item -ItemType Directory (Join-Path $work.FullName 'project')
Copy-Item -LiteralPath "$project/check.js" -Destination $defaults.FullName
Set-Content -LiteralPath "$($defaults.FullName)/package.json" -Value '{"jayess":{"build":["check.js"]}}'
Push-Location $work.FullName
try {
    & $exe build --package-json project/package.json --emit-rust | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'project/build/group-1/step-1/Cargo.toml') -or (Test-Path 'project/dist')) {
        throw 'Rust-only output should use build beside the selected manifest.'
    }
    & $exe build --package-json project/package.json --emit-rust -o build | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'build/group-1/step-1/Cargo.toml')) {
        throw 'An explicit relative output should resolve from the working directory.'
    }
    Set-Content -LiteralPath 'project/package.json' -Value '{"jayess":{"build":["check.js"],"outputDir":"dist/custom"}}'
    & $exe build --package-json project/package.json --emit-rust | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'project/dist/custom/group-1/step-1/Cargo.toml') -or (Test-Path 'dist')) {
        throw 'The configured build directory should resolve from the selected manifest.'
    }
    & $exe project/check.js --emit-rust -o override | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'override/Cargo.toml')) {
        throw 'An explicit output should override the manifest setting.'
    }
    Set-Content -LiteralPath 'project/package.json' -Value '{"jayess":{"outputDir":"dist/single"}}'
    & $exe project/check.js --emit-rust | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'project/dist/single/Cargo.toml')) {
        throw 'A single-entry build should honor outputDir from its manifest.'
    }
    Set-Content -LiteralPath 'project/package.json' -Value '{"jayess":[{"entry":"check.js","outputDir":"direct","filename":"check-probe.js"}]}'
    & $exe project/check.js --emit-rust | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'project/direct/Cargo.toml')) { throw 'A direct build did not select the matching step.' }
    & $exe build --package-json project/package.json --emit-rust -o ordered | Out-Null
    if ($LASTEXITCODE -ne 0 -or !(Test-Path 'ordered/group-1/direct/Cargo.toml')) { throw 'An ordered array did not honor its step outputDir.' }
    & $exe --entries '[{"entry":"project/check.js","console":false},{"entry":"project/check.js","console":true}]' --emit-rust -o console | Out-Null
    if ($LASTEXITCODE -ne 0 -or
        !(Select-String -LiteralPath 'console/group-1/step-1/src/main.rs' -Pattern 'windows_subsystem = "windows"' -SimpleMatch -Quiet) -or
        (Select-String -LiteralPath 'console/group-1/step-2/src/main.rs' -Pattern 'windows_subsystem = "windows"' -SimpleMatch -Quiet)) {
        throw 'CLI plan entries did not use independent console settings.'
    }
    & $exe --entries '[{"entry":"project/check.js","outputDir":"worker"},{"entry":"project/check.js","outputDir":"worker/sub"}]' --emit-rust -o overlap 2> overlap.log
    if ($LASTEXITCODE -ne 1 -or (Test-Path 'overlap')) { throw 'Overlapping step output directories were accepted.' }
} finally { Pop-Location }
$output = Join-Path $work.FullName 'native'
$progress = Join-Path $work.FullName 'progress.log'
$artifacts = & $exe build "$project/package.json" --toolchain $Toolchain -o $output 2> $progress
if ($LASTEXITCODE -ne 0 -or $artifacts.Count -ne 3) { throw 'The native build plan did not produce three artifacts.' }
foreach ($message in 'Starting build group 2', 'Preparing meet.js', 'Running meet.js', 'Compiling jayess_program') {
    if (!(Select-String -LiteralPath $progress -SimpleMatch $message -Quiet)) {
        throw "The build progress log omitted '$message'."
    }
}
if (!(Select-String -LiteralPath $progress -Pattern '^Cargo \[[=-]+\] \d{1,2}%$' -Quiet) -or
    !(Select-String -LiteralPath $progress -Pattern '^Cargo \[=+\] 100%$' -Quiet)) {
    throw 'The native build did not report intermediate and complete Cargo progress.'
}
$helper = $artifacts[0]
if ($helper.StartsWith('\\?\')) { $helper = $helper.Substring(4) }
$build = Split-Path (Split-Path (Split-Path (Split-Path $helper -Parent) -Parent) -Parent) -Parent
if ([IO.Path]::GetFileNameWithoutExtension($artifacts[0]) -cne 'left' -or
    [IO.Path]::GetFileNameWithoutExtension($artifacts[1]) -cne 'check' -or
    [IO.Path]::GetFileNameWithoutExtension($artifacts[2]) -cne 'right' -or
    !(Test-Path "$build/g1/worker/Cargo.toml") -or !(Test-Path "$build/g2/worker/Cargo.toml") -or
    !(Test-Path "$build/g1/generated/checked") -or !(Test-Path "$build/g2/generated/complete") -or
    (Test-Path "$output/group-1") -or (Test-Path "$output/g1") -or
    !(Test-Path (Join-Path "$output/check" (Split-Path $artifacts[1] -Leaf))) -or
    !(Test-Path (Join-Path "$output/worker" (Split-Path $artifacts[2] -Leaf)))) {
    throw 'Concurrent groups or ordered execution failed.'
}
Push-Location $project
try {
    $emitted = & $exe --entries '["meet.js","check.js"]' --emit-rust -o "$($work.FullName)/flat"
    if ($LASTEXITCODE -ne 0 -or $emitted.Count -ne 2 -or !(Test-Path "$($work.FullName)/flat/group-1/step-2/Cargo.toml")) {
        throw 'A flat command-line build plan did not emit both entries.'
    }
    & $exe --entries '[{"entry":"check.js","run":true},"meet.js"]' --toolchain $Toolchain -o "$($work.FullName)/failed" 2> "$($work.FullName)/failed.log"
    if ($LASTEXITCODE -ne 1 -or (Get-ChildItem "$($work.FullName)/failed" -Force)) {
        throw 'An unsuccessful run step did not stop its group.'
    }
} finally { Pop-Location }
'Grouped build tests passed.'
