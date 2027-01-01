param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$fixture = Join-Path $repo 'custom-test/webserver-rino'
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/wr-$([guid]::NewGuid().ToString('N').Substring(0,6))")).FullName
$project = (New-Item -ItemType Directory (Join-Path $work project)).FullName
Copy-Item -LiteralPath "$fixture/package.json", "$fixture/src", "$fixture/rino" -Destination $project -Recurse
$output = Join-Path $project dist
$program = & $exe build --package-json "$project/package.json" -o $output
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $program -PathType Leaf)) { throw 'Rino server build failed.' }

$start = [Diagnostics.ProcessStartInfo]::new($program)
$start.UseShellExecute = $false
$start.WorkingDirectory = Split-Path -Parent $program
$start.RedirectStandardOutput = $true
$start.RedirectStandardError = $true
$server = [Diagnostics.Process]::Start($start)
try {
    $address = $server.StandardOutput.ReadLineAsync().WaitAsync([TimeSpan]::FromSeconds(20)).GetAwaiter().GetResult()
    if ($address -notmatch '^http://127\.0\.0\.1:\d+$') { throw "Unexpected Rino server address '$address'." }
    if (!(Invoke-RestMethod "$address/health" -NoProxy).ok) { throw 'The Express health route was not served.' }
    $page = (Invoke-WebRequest "$address/" -NoProxy).Content
    $script = (Invoke-WebRequest "$address/scripts/counter.js" -NoProxy).Content
    if ($page -notmatch 'Hello from the Rino web server' -or $page -notmatch '_jayess_rino_reload' -or
        $script -notmatch 'addEventListener' -or $script -match 'HTMLButtonElement|count\s*:\s*number') {
        throw 'The server did not render the component and browser TypeScript.'
    }
    $reload = "$address/_jayess_rino_reload"
    $revision = (Invoke-WebRequest $reload -NoProxy).Content
    Set-Content -LiteralPath "$project/rino/components/heading.html" '<h1>Rino reloaded the web server component</h1>'
    $changed = $false
    for ($attempt = 0; $attempt -lt 40 -and !$changed; $attempt++) {
        Start-Sleep -Milliseconds 250
        $changed = (Invoke-WebRequest $reload -NoProxy).Content -ne $revision
    }
    if (!$changed -or (Invoke-WebRequest "$address/" -NoProxy).Content -notmatch 'Rino reloaded the web server component') {
        throw 'The server did not update the page and reload revision after the edit.'
    }
    if (!(Invoke-RestMethod "$address/health" -NoProxy).ok) { throw 'The Express health route stopped responding after a reload.' }
    if ((Test-Path "$project/www") -or (Get-ChildItem "$project/build" -Recurse -Directory -Filter www)) {
        throw 'The Rino server wrote a disk site instead of using its in-memory snapshot.'
    }
    if ((Split-Path (Split-Path -Parent $program) -Leaf) -cne 'dist' -or (Test-Path "$output/Cargo.toml")) {
        throw 'The web server executable was not staged directly in dist.'
    }
} finally {
    if (!$server.HasExited) { $server.Kill($true); $server.WaitForExit() }
    $server.Dispose()
}
"Express served its health route alongside live Rino pages and TypeScript. Executable at $program"
