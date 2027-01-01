param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$compiler = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/dv-$([guid]::NewGuid().ToString('N').Substring(0,8))")).FullName
Copy-Item (Join-Path $repo 'custom-test/dev') $work -Recurse
$entry = Join-Path $work 'dev/src/main.js'
$output = Join-Path $work output
$log = Join-Path $work stdout.log
$errors = Join-Path $work stderr.log

function Wait-ForText($file, $pattern) {
    for ($attempt = 0; $attempt -lt 240; $attempt++) {
        if ((Get-Content -LiteralPath $file -Raw) -match $pattern) { return }
        if ($runner.HasExited) { throw "Development runner exited with status $($runner.ExitCode)." }
        Start-Sleep -Milliseconds 500
    }
    throw "Expected '$pattern' in $file. Errors: $(Get-Content -LiteralPath $errors -Raw)"
}

$original = Get-Content -LiteralPath $entry -Raw
$runner = Start-Process -FilePath $compiler -ArgumentList @('dev', ('"{0}"' -f $entry), '-o', ('"{0}"' -f $output)) `
    -RedirectStandardOutput $log -RedirectStandardError $errors -NoNewWindow -PassThru
try {
    Wait-ForText $log 'Development probe'
    Set-Content -LiteralPath (Join-Path $work 'dev/ignored.txt') 'Outside watch include'
    Start-Sleep -Milliseconds 900
    if (@(Select-String -LiteralPath $log -SimpleMatch '[jayess] Building').Count -ne 1) { throw 'An excluded file triggered a build.' }

    Set-Content -LiteralPath $entry 'function main( {'
    Wait-ForText $errors 'main\.js'
    $before = @(Select-String -LiteralPath $log -SimpleMatch 'Development probe').Count
    Start-Sleep -Milliseconds 900
    if (@(Select-String -LiteralPath $log -SimpleMatch 'Development probe').Count -le $before) { throw 'The last working app stopped.' }

    Set-Content -LiteralPath $entry ($original.Replace('Development probe', 'Updated development probe'))
    Wait-ForText $log 'Updated development probe'
    $previous = @(Select-String -LiteralPath $log -Pattern '^Development probe$').Count
    Start-Sleep -Milliseconds 900
    if (@(Select-String -LiteralPath $log -Pattern '^Development probe$').Count -ne $previous) { throw 'The previous app was still running after a successful rebuild.' }
    $generated = @(Get-ChildItem -LiteralPath $output -Filter main.rs -Recurse | Where-Object DirectoryName -Match '[\\/]src$')
    if ($generated.Count -ne 2) { throw 'Expected generated Rust from both successful revisions.' }
} finally {
    if (!$runner.HasExited) { $runner.Kill($true); $runner.WaitForExit() }
    $runner.Dispose()
}
Write-Output 'Development mode rebuilt the app and kept its last working process after a syntax error.'
