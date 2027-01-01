param([Parameter(Mandatory)] [string] $Executable)

$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'This window test uses Windows UI Automation.' }
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$exe = (Resolve-Path -LiteralPath $Executable).Path
$id = [guid]::NewGuid().ToString('N').Substring(0, 8)
$work = (New-Item -ItemType Directory -Force -Path (Join-Path $repo "temp/gv-$id")).FullName
$destination = Join-Path $work out
$version = (Get-Content -Raw -LiteralPath (Join-Path $repo package.json) | ConvertFrom-Json).version
$package = Join-Path $work package.json
Copy-Item -LiteralPath (Join-Path $repo 'custom-test/native-compiler/main.js') -Destination $work
@{ name = 'gui-probe'; version = $version; jayess = @('main.js') } |
    ConvertTo-Json -Compress | Set-Content -LiteralPath $package
$paths = @{
    'Entry file' = ''
    'Package manifest' = $package
    'Output directory' = $destination
    'Project name' = 'gui-starter'
    'Parent directory' = $work
}
$original = @{ Path = $env:Path; RUSTC = $env:RUSTC; CARGO_HOME = $env:CARGO_HOME; JAYESS_TOOLCHAIN_CACHE = $env:JAYESS_TOOLCHAIN_CACHE }
$launcher = $null
$app = $null
try {
    $tools = 'cargo.exe', 'rustc.exe', 'node.exe'
    $env:Path = ($original.Path.Split(';') | Where-Object {
        $directory = $_
        $directory -and !($tools | Where-Object { Test-Path (Join-Path $directory $_) })
    }) -join ';'
    if (Get-Command $tools -CommandType Application -ErrorAction SilentlyContinue) { throw 'Unexpected build tool on PATH.' }
    $env:RUSTC = Join-Path $work nonexistent-rustc
    $env:CARGO_HOME = Join-Path $work cargo
    $env:JAYESS_TOOLCHAIN_CACHE = Join-Path $work rust
    $launcher = Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -WindowStyle Hidden -PassThru
    $fields = @{}
    $build = $null
    $transpile = $null
    $create = $null
    for ($attempt = 0; $attempt -lt 45; $attempt++) {
        if ($launcher.HasExited) { throw "The GUI launcher exited with status $($launcher.ExitCode)." }
        if (!$app) {
            $desktop = Get-CimInstance Win32_Process -Filter "ParentProcessId = $($launcher.Id) AND Name = 'jayess-desktop.exe'"
            if ($desktop) { $app = Get-Process -Id $desktop.ProcessId -ErrorAction SilentlyContinue }
        }
        if (!$app) {
            Start-Sleep -Milliseconds 400
            continue
        }
        $app.Refresh()
        if ($app.HasExited) { throw "The GUI exited with status $($app.ExitCode)." }
        if ($app.MainWindowHandle -ne 0) {
            $root = [System.Windows.Automation.AutomationElement]::FromHandle($app.MainWindowHandle)
            $nodes = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
            foreach ($node in $nodes) {
                $name = $node.Current.Name
                $type = $node.Current.ControlType
                if ($type -eq [System.Windows.Automation.ControlType]::Button -and
                    $name -in 'Start development', 'Stop development') { throw 'A removed development control is visible.' }
                if ($paths.ContainsKey($name) -and $type -eq [System.Windows.Automation.ControlType]::Edit) { $fields[$name] = $node }
                if ($name -eq 'Build native' -and $type -eq [System.Windows.Automation.ControlType]::Button) { $build = $node }
                if ($name -eq 'Transpile into Rust' -and $type -eq [System.Windows.Automation.ControlType]::Button) { $transpile = $node }
                if ($name -eq 'Create project' -and $type -eq [System.Windows.Automation.ControlType]::Button) { $create = $node }
            }
            if ($build -and $transpile -and $create -and $fields.Count -eq $paths.Count) { break }
        }
        Start-Sleep -Milliseconds 400
    }
    if (!$build -or !$transpile -or !$create -or $fields.Count -ne $paths.Count) { throw 'The compiler window is missing its build or project controls.' }
    $manifestTop = $fields['Package manifest'].Current.BoundingRectangle.Top
    if ($manifestTop -le $fields['Entry file'].Current.BoundingRectangle.Top -or
        $manifestTop -ge $fields['Output directory'].Current.BoundingRectangle.Top) {
        throw 'Package manifest should appear immediately below Entry file and above Output directory.'
    }
    & (Join-Path $PSScriptRoot 'gui-documentation.ps1') -CompilerWindow $root -DesktopProcessId $app.Id
    foreach ($item in $paths.GetEnumerator()) {
        $fields[$item.Key].GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($item.Value)
    }
    $build.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    $program = Join-Path $destination "jayess_program-$version.exe"
    $showedProgress = $false
    for ($attempt = 0; $attempt -lt 360 -and !(Test-Path -LiteralPath $program); $attempt++) {
        if ($app.HasExited) { throw 'The GUI exited during the build.' }
        if (!$showedProgress) {
            $nodes = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
            foreach ($node in $nodes) {
                if ($node.Current.Name -like '*Preparing main.js*') { $showedProgress = $true; break }
            }
        }
        Start-Sleep -Milliseconds 500
    }
    if (!(Test-Path -LiteralPath $program -PathType Leaf)) { throw "No executable produced at $program." }
    if (!$showedProgress) { throw 'The compiler window did not show the active build step.' }
    for ($attempt = 0; $attempt -lt 20 -and !$build.Current.IsEnabled; $attempt++) {
        Start-Sleep -Milliseconds 250
    }
    $nodes = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
    if (!($nodes | Where-Object { $_.Current.Name -eq 'Cargo compilation 100%' })) {
        throw 'The compiler window did not show a completed Cargo progress bar.'
    }
    $answer = & $program
    if ($LASTEXITCODE -ne 42 -or $answer -ne '42') { throw 'The GUI-built program returned the wrong result.' }
    if (Test-Path -LiteralPath (Join-Path $destination 'jayess_program.exe')) {
        throw 'The GUI build left an unversioned executable beside the versioned output.'
    }
    if (!(Get-ChildItem $env:JAYESS_TOOLCHAIN_CACHE -Directory | Where-Object { Test-Path (Join-Path $_.FullName '.complete') })) {
        throw 'The GUI did not initialize its embedded toolchain.'
    }
    Write-Output 'The packaged GUI built and ran the manual probe with Cargo, rustc, and Node.js off PATH.'
    $rust = Join-Path $work emitted
    $fields['Output directory'].GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($rust)
    for ($attempt = 0; $attempt -lt 40 -and !$transpile.Current.IsEnabled; $attempt++) {
        Start-Sleep -Milliseconds 250
    }
    $transpile.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    $cargoManifest = Join-Path $rust 'group-1/step-1/Cargo.toml'
    for ($attempt = 0; $attempt -lt 40 -and (!(Test-Path -LiteralPath $cargoManifest) -or !$create.Current.IsEnabled); $attempt++) {
        Start-Sleep -Milliseconds 250
    }
    if (!(Test-Path -LiteralPath $cargoManifest)) { throw 'The GUI did not transpile the selected package plan.' }
    $create.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    $manifest = Join-Path $work 'gui-starter/package.json'
    $site = Join-Path $work 'gui-starter/src/www/index.html'
    for ($attempt = 0; $attempt -lt 30 -and !(Test-Path -LiteralPath $site); $attempt++) {
        Start-Sleep -Milliseconds 400
    }
    if (!(Test-Path -LiteralPath $site -PathType Leaf) -or
        (Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).name -cne 'gui-starter') {
        throw 'The GUI did not create the named starter project.'
    }
    Write-Output 'The packaged GUI created a project from its embedded CEF boilerplate.'
} finally {
    if ($app -and !$app.HasExited) {
        if (!$app.CloseMainWindow() -or !$app.WaitForExit(5000)) { Stop-Process -Id $app.Id -ErrorAction SilentlyContinue }
    }
    if ($launcher -and !$launcher.WaitForExit(5000)) { Stop-Process -Id $launcher.Id -ErrorAction SilentlyContinue }
    foreach ($name in $original.Keys) { [Environment]::SetEnvironmentVariable($name, $original[$name]) }
}
exit 0
