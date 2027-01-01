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

$log = Join-Path $work stdout.log
$errors = Join-Path $work stderr.log
$runner = Start-Process -FilePath $compilerPath -ArgumentList @('dev', '--package-json', ('"{0}"' -f $manifest)) -RedirectStandardOutput $log -RedirectStandardError $errors -NoNewWindow -PassThru
try {
    for ($attempt = 0; $attempt -lt 240; $attempt++) {
        $output = Get-Content -LiteralPath $log -Raw
        if ($output -match 'WebGUI plan ready' -and $output -match 'Concurrent plan ready') { break }
        if ($runner.HasExited) { throw "Development exited with status $($runner.ExitCode)." }
        Start-Sleep -Milliseconds 500
    }
    if ($output -notmatch 'WebGUI plan ready' -or $output -notmatch 'Concurrent plan ready') {
        throw "The package plan did not start both apps. $(Get-Content -LiteralPath $errors -Raw)"
    }
    $assets = Join-Path $work 'temp/*/revision-1/build/g1/generated/www/index.html'
    if (@(Get-Item -Path $assets -ErrorAction SilentlyContinue).Count -ne 1) {
        throw 'Development assets were not generated in the manifest-relative revision workspace.'
    }
} finally {
    if (!$runner.HasExited) { $runner.Kill($true); $runner.WaitForExit() }
    $runner.Dispose()
}
Write-Output 'Package input transpiled the WebGUI plan and started both development apps.'
