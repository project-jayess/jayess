param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$fixture = Join-Path $repo 'custom-test/cef-rino-vue'
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/cv-$([guid]::NewGuid().ToString('N').Substring(0,4))")).FullName
$npm = if ($IsWindows) { 'npm.cmd' } else { 'npm' }
& $npm --prefix $fixture ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Vue installation failed.' }

$artifacts = & $compilerPath build --package-json (Join-Path $fixture package.json) -o $work
if ($LASTEXITCODE -or $artifacts.Count -ne 2 -or
    [IO.Path]::GetFileNameWithoutExtension($artifacts[0]) -cne 'render-rino-0.1.0' -or
    [IO.Path]::GetFileNameWithoutExtension($artifacts[1]) -cne 'cef-rino-vue-0.1.0') {
    throw 'The grouped Rino and CEF build failed or ignored per-step names.'
}
$executable = $artifacts[-1]
$renderer = $artifacts[0]
if ($renderer.StartsWith('\\?\')) { $renderer = $renderer.Substring(4) }
$group = Split-Path (Split-Path (Split-Path $renderer -Parent) -Parent) -Parent
$www = Join-Path $group 'generated/www'
if ((Split-Path $executable -Parent).TrimStart('\','?') -cne $work -or
    (Test-Path "$work/Cargo.toml") -or (Test-Path "$work/target") -or (Test-Path "$work/g1")) {
    throw 'The CEF distribution contains the Rust workspace or the executable is nested.'
}
$page = Get-Content -Raw -LiteralPath (Join-Path $www index.html)
$style = Get-Content -Raw -LiteralPath (Join-Path $www 'styles/site.css')
$scripts = Get-ChildItem -LiteralPath (Join-Path $www scripts) -Recurse -File -Filter '*.js'
if ($page -match 'rino-export|const resultId' -or
    [regex]::Matches($style, '#inline-vue').Count -ne 1 -or
    $style -notmatch 'font-family:\s*system-ui' -or
    !$scripts -or (Select-String -LiteralPath $scripts.FullName -Pattern 'from "vue"|const resultId:|initialCount:|ref<number>' -Quiet) -or
    (Test-Path -LiteralPath (Join-Path $www 'scripts/node_modules'))) {
    throw 'The rendered site contains an unbundled import or an unexpected inline export.'
}

$report = Join-Path $work 'cef-rendered.txt'
$processInfo = [Diagnostics.ProcessStartInfo]::new($executable)
$processInfo.UseShellExecute = $false
$processInfo.WorkingDirectory = Split-Path -Parent $executable
$processInfo.ArgumentList.Add($report)
$app = [Diagnostics.Process]::Start($processInfo)
try {
    for ($attempt = 0; $attempt -lt 100; $attempt++) {
        if ((Test-Path -LiteralPath $report) -or $app.HasExited) { break }
        Start-Sleep -Milliseconds 250
    }
    $expected = 'Vue count: 1 | Inline Vue import works | rgb(26, 98, 61)'
    if (!(Test-Path -LiteralPath $report) -or (Get-Content -LiteralPath $report -Raw) -ne $expected) {
        throw "CEF did not report the expected Vue output. Check $work."
    }
} finally {
    if (!$app.HasExited) { $app.Kill($true); $app.WaitForExit() }
    $app.Dispose()
}
Write-Output "CEF rendered both Vue imports and applied inline CSS. Executable at $executable"
