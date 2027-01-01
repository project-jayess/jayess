param([Parameter(Mandatory)] [string] $Program)

$ErrorActionPreference = 'Stop'
$programPath = (Resolve-Path -LiteralPath $Program).ProviderPath
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$id = [guid]::NewGuid().ToString('N').Substring(0,8)
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/rino-packages-$id")).FullName
Copy-Item -LiteralPath (Join-Path $repo 'custom-test/rino-packages') -Destination $work -Recurse
$project = Join-Path $work 'rino-packages'
$missing = Join-Path $work 'missing'
$errors = Join-Path $work 'missing.stderr'

& $programPath build $project $missing 2> $errors | Out-Null
if ($LASTEXITCODE -eq 0 -or (Test-Path -LiteralPath $missing) -or
    !(Select-String -LiteralPath $errors -Pattern 'rino-greeting|rino-message' -Quiet)) {
    throw 'The build did not diagnose the missing frontend package.'
}

$npm = if ($IsWindows) { 'npm.cmd' } else { 'npm' }
& $npm --prefix (Join-Path $project scripts) install --offline --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Could not install the local fixture packages.' }

$site = & $programPath build $project (Join-Path $work site)
if ($LASTEXITCODE) { throw 'The installed frontend did not build.' }
$script = Get-Content -Raw -LiteralPath (Join-Path $site 'scripts/main.js')
$chunks = Get-ChildItem -LiteralPath (Join-Path $site 'scripts/_rino') -Filter '*.js' -File
if ($script -notmatch 'Hello from the browser export' -or $script -notmatch 'and CommonJS' -or
    $script -match 'Wrong package condition' -or !(Select-String -LiteralPath $chunks.FullName -Pattern 'Lazy module loaded' -Quiet) -or
    (Test-Path -LiteralPath (Join-Path $site 'scripts/node_modules')) -or
    (Test-Path -LiteralPath (Join-Path $site 'scripts/package.json'))) {
    throw 'Unexpected frontend bundle contents.'
}

$workspaceModules = Join-Path $work node_modules
Move-Item -LiteralPath (Join-Path $project 'scripts/node_modules') -Destination $workspaceModules
$workspaceSite = & $programPath build $project (Join-Path $work 'workspace-site')
if ($LASTEXITCODE -or !(Test-Path -LiteralPath (Join-Path $workspaceSite 'scripts/main.js'))) {
    throw 'The frontend did not resolve packages from a parent workspace.'
}

$start = [Diagnostics.ProcessStartInfo]::new($programPath)
$start.UseShellExecute = $false
$start.RedirectStandardOutput = $true
$start.RedirectStandardError = $true
$start.ArgumentList.Add('preview')
$start.ArgumentList.Add($project)
$preview = [Diagnostics.Process]::Start($start)
try {
    $url = $preview.StandardOutput.ReadLineAsync().WaitAsync([TimeSpan]::FromSeconds(30)).GetAwaiter().GetResult()
    if ($url -notmatch '^http://127\.0\.0\.1:\d+$') { throw "Unexpected preview URL '$url'." }
    $reload = "$url/_jayess_rino_reload"
    $before = (Invoke-WebRequest $reload -NoProxy).Content
    $dependency = Join-Path $workspaceModules 'rino-greeting/browser.js'
    Set-Content -LiteralPath $dependency 'export const greeting = "Updated installed package";'
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        if ((Invoke-WebRequest $reload -NoProxy).Content -ne $before) { break }
        Start-Sleep -Milliseconds 250
    }
    if ((Invoke-WebRequest "$url/scripts/main.js" -NoProxy).Content -notmatch 'Updated installed package') {
        throw 'Editing an installed dependency did not refresh the browser bundle.'
    }
} finally {
    if (!$preview.HasExited) { $preview.Kill($true); $preview.WaitForExit() }
    $preview.Dispose()
}
Write-Output 'Rino resolved installed frontend dependencies and rebuilt the preview after a dependency edit.'
