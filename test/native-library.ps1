param([Parameter(Mandatory)] [string] $Compiler)

$ErrorActionPreference = 'Stop'
$compilerPath = (Resolve-Path -LiteralPath $Compiler).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$work = Join-Path $repo "temp/lib-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
Copy-Item -LiteralPath (Join-Path $repo 'custom-test/native-library') -Destination $work -Recurse
$name = if ($IsWindows) { 'math.dll' } elseif ($IsMacOS) { 'libmath.dylib' } else { 'libmath.so' }
& rustc --edition=2024 --crate-type cdylib (Join-Path $work 'native/math.rs') -o (Join-Path $work "native/$name")
if ($LASTEXITCODE -ne 0) { throw 'The fixture library failed to build.' }

$app = & $compilerPath (Join-Path $work 'src/main.js')
if ($LASTEXITCODE -ne 0) { throw 'The lib: probe failed to compile.' }
$dist = Join-Path $work dist
$packaged = @(Get-ChildItem -LiteralPath (Join-Path $dist native-libraries) -Recurse -File)
if ($packaged.Count -ne 1 -or $packaged[0].Name -cne $name) { throw 'Expected exactly one packaged native library.' }
$moved = Join-Path $work moved
Move-Item -LiteralPath $dist -Destination $moved
Rename-Item -LiteralPath (Join-Path $work "native/$name") -NewName "$name.original"
$movedApp = Join-Path $moved (Split-Path $app -Leaf)
$answer = & $movedApp
if ($LASTEXITCODE -ne 0 -or $answer -ne '42') { throw 'The relocated executable failed its native calls.' }

$relativeLibrary = Join-Path $moved "native-libraries/$($packaged[0].Directory.Name)/$name"
Rename-Item -LiteralPath $relativeLibrary -NewName "$name.missing"
$PSNativeCommandUseErrorActionPreference = $false
$failure = & $movedApp 2>&1 | Out-String
if ($LASTEXITCODE -eq 0 -or $failure -notmatch 'Cannot load native library') { throw 'Expected a missing-library diagnostic.' }
Write-Output 'Native library calls, artifact relocation, and loader diagnostics passed.'
