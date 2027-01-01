param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$id = [guid]::NewGuid().ToString('N').Substring(0, 8)
$work = (New-Item -ItemType Directory -Force (Join-Path $repo "temp/bp-$id")).FullName
$cache = Join-Path $work tc
$oldCache = $env:JAYESS_TOOLCHAIN_CACHE
$env:JAYESS_TOOLCHAIN_CACHE = $cache
Push-Location $work
try {
    $help = & $exe boilerplate --help
    $templates = 'cef', 'cef-rino', 'general', 'package', 'webgui', 'webgui-rino', 'webserver', 'webserver-rino'
    if ($LASTEXITCODE -ne 0 -or $templates.Where({ $_ -notin $help }).Count) {
        throw 'Boilerplate help did not list the embedded starters.'
    }
    foreach ($name in 'cef', 'webgui') {
        & $exe boilerplate $name | Out-Null
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath "$name/src/www/index.html" -PathType Leaf) -or
            (Test-Path -LiteralPath "$name/src/site")) {
            throw "The $name starter did not bundle src/www."
        }
    }
    foreach ($name in 'cef-rino', 'webgui-rino', 'webserver-rino') {
        $starter = "$name-app"
        & $exe boilerplate $name $starter | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "The $name starter was not created." }
        $settings = Get-Content -LiteralPath "$starter/package.json" -Raw | ConvertFrom-Json
        $script = if ($name -eq 'webserver-rino') { 'app.ts' } else { 'app.js' }
        if ($settings.jayess -isnot [array] -or (Test-Path -LiteralPath "$starter/tools") -or
            (Test-Path -LiteralPath "$starter/www") -or
            !(Test-Path -LiteralPath "$starter/rino/pages/index.html" -PathType Leaf) -or
            !(Test-Path -LiteralPath "$starter/rino/components/header.html" -PathType Leaf) -or
            !(Test-Path -LiteralPath "$starter/rino/public/robots.txt" -PathType Leaf) -or
            !(Test-Path -LiteralPath "$starter/rino/mds/about.md" -PathType Leaf) -or
            !(Test-Path -LiteralPath "$starter/rino/i18n/en/index.json" -PathType Leaf) -or
            !(Test-Path -LiteralPath "$starter/rino/scripts/export/$script" -PathType Leaf) -or
            !(Test-Path -LiteralPath "$starter/rino/styles/export/app.css" -PathType Leaf)) {
            throw "The $name starter did not use the root manifest and rino source directory."
        }
        $plan = $settings.jayess
        if ($name -eq 'webserver-rino') {
            if ($plan.Count -ne 1 -or $plan[0].entry -cne 'src/main.js') { throw 'The Rino server should build one entry.' }
            & $exe build --package-json "$starter/package.json" --emit-rust -o "$starter/build" | Out-Null
            if ($LASTEXITCODE -ne 0 -or (Test-Path "$starter/build/group-1/generated/www")) {
                throw 'The Rino server should render when it runs.'
            }
        } elseif ($plan.Count -ne 2 -or $plan[0].entry -cne 'rino/rino.js' -or !$plan[0].run -or
            $plan[1].entry -cne 'src/main.js' -or $plan[1].console -ne $false -or !(Test-Path "$starter/rino/rino.js" -PathType Leaf)) {
            throw "The $name starter should run its renderer before compiling the app."
        }
    }
    $created = & $exe boilerplate package my-library './project space/nested'
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $created -PathType Container)) { throw 'The named project was not created.' }
    $manifest = Join-Path 'project space/nested/my-library' package.json
    $package = Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json
    if ($package.name -cne 'my-library' -or $package.exports.'.'.jayess -cne './src/index.js' -or
        !(Test-Path -LiteralPath 'project space/nested/my-library/.gitignore' -PathType Leaf)) {
        throw 'The generated library did not retain its source export and starter files.'
    }
    $original = (Get-FileHash -LiteralPath $manifest).Hash
    foreach ($arguments in @(
        ,@('boilerplate', 'webgui', 'my-library', './project space/nested')
        ,@('boilerplate', 'webserver', '../escape', './rejected')
        ,@('boilerplate', 'unknown', 'unused', './rejected')
    )) {
        & $exe @arguments 2> (Join-Path $work rejected.stderr) | Out-Null
        if ($LASTEXITCODE -ne 1) { throw "Expected rejection for $arguments." }
    }
    if ((Get-FileHash -LiteralPath $manifest).Hash -ne $original -or
        (Test-Path -LiteralPath rejected) -or (Test-Path -LiteralPath $cache)) {
        throw 'Project creation wrote unexpected output.'
    }
    & $exe boilerplate general hello-app | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'The general starter was not created.' }
    $general = Get-Content -LiteralPath hello-app/package.json -Raw | ConvertFrom-Json
    if ($general.name -cne 'hello-app' -or !$general.private -or $general.exports -or (Test-Path -LiteralPath hello-app/src/index.js)) {
        throw 'The general starter manifest is not an executable project.'
    }
    $program = & $exe hello-app/src/main.js -o hello-app/build
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $program -PathType Leaf)) { throw 'The general starter did not build.' }
    $greeting = & $program
    if ($LASTEXITCODE -ne 0 -or $greeting -cne 'Hello from Jayess!') { throw 'The general starter executable did not run.' }
} finally {
    Pop-Location
    $env:JAYESS_TOOLCHAIN_CACHE = $oldCache
}
Write-Output 'Embedded boilerplates passed defaults, custom paths, overwrite checks, and native execution.'
