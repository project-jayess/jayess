param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$compiler = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/ri-$([guid]::NewGuid().ToString('N').Substring(0,8))")).FullName
Copy-Item (Join-Path $repo 'custom-test/rino') $work -Recurse
$project = Join-Path $work rino
$program = & $compiler (Join-Path $project 'main.js') -o (Join-Path $work bin)
if ($LASTEXITCODE -or !(Test-Path -LiteralPath $program -PathType Leaf)) { throw 'Rino fixture did not build.' }
$site = & $program build $project (Join-Path $work site)
if ($LASTEXITCODE) { throw 'Rino site generation failed.' }
$html = Get-Content -LiteralPath (Join-Path $site 'index.html') -Raw
if ($html -notmatch 'Hello from Rino' -or $html -notmatch '<h2>Edit this heading</h2>' -or
    $html -match 'rino-import|_jayess_rino_reload' -or !(Test-Path -LiteralPath (Join-Path $site 'styles/site.css')) -or
    !(Test-Path -LiteralPath (Join-Path $site 'robots.txt'))) { throw 'Generated site is incomplete.' }
& $program build $project $site 2> (Join-Path $work 'overwrite.stderr') | Out-Null
if ($LASTEXITCODE -eq 0 -or (Get-Content -LiteralPath (Join-Path $site 'index.html') -Raw) -cne $html) {
    throw 'Static generation did not protect the existing site.'
}

$start = [Diagnostics.ProcessStartInfo]::new($program)
$start.UseShellExecute = $false
$start.RedirectStandardOutput = $true
$start.RedirectStandardError = $true
$start.ArgumentList.Add('preview')
$start.ArgumentList.Add($project)
$preview = [Diagnostics.Process]::Start($start)
try {
    $address = $preview.StandardOutput.ReadLineAsync().WaitAsync([TimeSpan]::FromSeconds(20)).GetAwaiter().GetResult()
    if ($address -notmatch '^http://127\.0\.0\.1:\d+$') { throw "Unexpected preview URL '$address'." }
    $route = "$address/_jayess_rino_reload"
    $first = (Invoke-WebRequest "$address/" -NoProxy).Content
    $original = (Invoke-WebRequest $route -NoProxy).Content
    if ($first -notmatch 'Hello from Rino' -or $first -notmatch '_jayess_rino_reload' -or
        (Invoke-WebRequest "$address/about/" -NoProxy).Content -notmatch 'About this preview') { throw 'The preview did not serve its routes.' }
    $component = Join-Path $project 'components/banner.html'
    Set-Content -LiteralPath $component '<component rino-import="banner" />'
    $failure = $preview.StandardError.ReadLineAsync().WaitAsync([TimeSpan]::FromSeconds(20)).GetAwaiter().GetResult()
    if ($failure -notmatch 'recursive component' -or (Invoke-WebRequest $route -NoProxy).Content -ne $original -or
        (Invoke-WebRequest "$address/" -NoProxy).Content -notmatch 'Hello from Rino') { throw 'A broken edit replaced the previous site.' }
    Set-Content -LiteralPath $component '<h1>Updated component</h1>'
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        $changed = (Invoke-WebRequest $route -NoProxy).Content -ne $original
        if ($changed) { break }
        Start-Sleep -Milliseconds 250
    }
    if (!$changed -or (Invoke-WebRequest "$address/" -NoProxy).Content -notmatch 'Updated component') {
        throw 'The browser reload revision or the new HTML was missing.'
    }
} finally {
    if (!$preview.HasExited) { $preview.Kill($true); $preview.WaitForExit() }
    $preview.Dispose()
}
Write-Output 'Rino generated static files and refreshed its preview after a valid edit.'
