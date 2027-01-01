param([Parameter(Mandatory)] [string] $Program)

$ErrorActionPreference = 'Stop'
$programPath = (Resolve-Path -LiteralPath $Program).ProviderPath
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$work = (New-Item -ItemType Directory (Join-Path $repo "temp/rino-layout-$([guid]::NewGuid().ToString('N').Substring(0,8))")).FullName
Copy-Item -LiteralPath (Join-Path $repo 'custom-test/rino-site') -Destination $work -Recurse
$project = Join-Path $work 'rino-site'
$collection = New-Item -ItemType Directory (Join-Path $project 'contents/en/blog') -Force
$themes = New-Item -ItemType Directory (Join-Path $project 'content-theme/en') -Force
Set-Content -LiteralPath (Join-Path $collection.FullName '1-legacy.md') '<!-- { invalid collection metadata } -->'
Set-Content -LiteralPath (Join-Path $themes.FullName 'content.html') '<h1>Legacy collection</h1>'
& $programPath generate $project | Out-Null
if ($LASTEXITCODE) { throw 'Rino site generation failed.' }

$dist = Join-Path $project dist
function Assert-Output([string] $Name, [string] $Pattern) {
    $body = Get-Content -Raw -LiteralPath (Join-Path $dist $Name)
    if ($body -notmatch $Pattern) { throw "Unexpected generated output in $Name." }
}

Assert-Output index.html 'Hello from Rino'
Assert-Output ko/index.html '안녕하세요'
Assert-Output ko/index.html 'Default item'
Assert-Output ko/index.html '<lang>missing</lang>'
Assert-Output ko/index.html '<lang>heading.title</lang>'
Assert-Output scripts/site.js 'var site ='
Assert-Output scripts/site.js 'The classic bundle works'
Assert-Output scripts/module.mjs 'The TypeScript module works'
if ((Get-Content -Raw -LiteralPath (Join-Path $dist 'scripts/module.mjs')) -match '\blabel\s*:\s*string') {
    throw 'TypeScript annotations were published to the browser.'
}
Assert-Output styles/site.css 'body\{color:(?:#639|rebeccapurple)\}'
Assert-Output sitemap.xml 'https://example.com/ko'
Assert-Output sitemap.xml 'https://example.com/custom-page'
foreach ($name in 'scripts/ignored.js', 'scripts/label.js', 'scripts/types.d.js', 'scripts/module.mts',
    'scripts/export/site.ts', 'styles/shared/tokens.css', 'styles/export/site.css', 'contents', 'contents-list', 'rss.xml', 'atom.xml') {
    if (Test-Path -LiteralPath (Join-Path $dist $name)) { throw "Unexpected frontend source in the output at $name." }
}

$start = [Diagnostics.ProcessStartInfo]::new($programPath)
$start.UseShellExecute = $false
$start.RedirectStandardOutput = $true
$start.ArgumentList.Add('preview-config')
$start.ArgumentList.Add($project)
$preview = [Diagnostics.Process]::Start($start)
try {
    $address = $preview.StandardOutput.ReadLineAsync().WaitAsync([TimeSpan]::FromSeconds(20)).GetAwaiter().GetResult()
    if ($address -notmatch '^http://127\.0\.0\.1:\d+$') { throw "Unexpected preview URL: $address" }
    $sitemap = Invoke-WebRequest "$address/sitemap.xml" -NoProxy
    $module = Invoke-WebRequest "$address/scripts/module.mjs" -NoProxy
    if ((Invoke-WebRequest "$address/ko/" -NoProxy).Content -notmatch '안녕하세요' -or
        $sitemap.Headers['Content-Type'] -notmatch 'application/xml' -or $sitemap.Content -notmatch '<urlset' -or
        $module.Headers['Content-Type'] -notmatch 'text/javascript' -or $module.Content -notmatch 'The TypeScript module works') {
        throw 'The preview did not serve the configured site.'
    }
    Set-Content -LiteralPath (Join-Path $project 'i18n/ko/index.json') '{"heading":{"title":"Updated translation"}}'
    Set-Content -LiteralPath (Join-Path $project 'scripts/label.ts') 'export function label(): string { return "Updated TypeScript"; }'
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        $content = (Invoke-WebRequest "$address/ko/" -NoProxy).Content
        $script = (Invoke-WebRequest "$address/scripts/site.js" -NoProxy).Content
        if ($content -match 'Updated translation' -and $script -match 'Updated TypeScript') { break }
        Start-Sleep -Milliseconds 250
    }
    if ($content -notmatch 'Updated translation' -or $script -notmatch 'Updated TypeScript') {
        throw 'Editing a translation or TypeScript helper did not refresh the preview.'
    }
} finally {
    if (!$preview.HasExited) { $preview.Kill($true); $preview.WaitForExit() }
    $preview.Dispose()
}

foreach ($language in 'js', 'jayess', 'ts') {
    Set-Content -LiteralPath (Join-Path $project 'pages/legacy.html') "<p>Still present</p><script rino-type='$language'>invalid and ignored source</script>"
    $plain = & $programPath build $project (Join-Path $work "ignored-$language")
    if ($LASTEXITCODE) { throw "Rino tried to process a build-time $language template." }
    $body = Get-Content -LiteralPath (Join-Path $plain 'legacy.html') -Raw
    if ($body -notmatch 'Still present' -or $body -match 'rino-type|ignored source') { throw "Unexpected output for build-time $language." }
}
Write-Output 'Rino compiled and previewed browser TypeScript, localized pages, CSS, and the sitemap.'
