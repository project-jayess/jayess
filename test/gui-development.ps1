param($Root, $Fields, [string] $Work)

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Copy-Item (Join-Path $repo 'custom-test/dev') $Work -Recurse
$manifest = Join-Path $Work 'dev/package.json'
$package = Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json -AsHashtable
$package.jayess['entry'] = 'src/main.js'
$package | ConvertTo-Json -Depth 5 -Compress | Set-Content -LiteralPath $manifest
$entry = Join-Path $Work 'dev/src/main.js'
$heartbeat = Join-Path $Work 'dev/heartbeat.txt'
$output = Join-Path $Work 'development'
$value = [System.Windows.Automation.ValuePattern]::Pattern
$invoke = [System.Windows.Automation.InvokePattern]::Pattern

function Wait-Button([string] $name) {
    $condition = [System.Windows.Automation.AndCondition]::new(
        [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::NameProperty, $name),
        [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button))
    for ($attempt = 0; $attempt -lt 80; $attempt++) {
        $button = $Root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $condition)
        if ($button -and $button.Current.IsEnabled) { return $button }
        Start-Sleep -Milliseconds 250
    }
    throw "The GUI did not make '$name' available."
}

function Wait-Heartbeat([string] $message) {
    for ($attempt = 0; $attempt -lt 240; $attempt++) {
        if ((Test-Path -LiteralPath $heartbeat) -and (Select-String -LiteralPath $heartbeat -SimpleMatch $message -Quiet)) { return }
        Start-Sleep -Milliseconds 500
    }
    throw "The development application did not report '$message'."
}

$Fields['Entry file'].GetCurrentPattern($value).SetValue('')
$Fields['Package manifest'].GetCurrentPattern($value).SetValue($manifest)
$Fields['Output directory'].GetCurrentPattern($value).SetValue($output)
(Wait-Button 'Start development').GetCurrentPattern($invoke).Invoke()
Wait-Heartbeat 'Development probe'
$source = Get-Content -LiteralPath $entry -Raw
Set-Content -LiteralPath $entry ($source.Replace('Development probe', 'Updated GUI probe'))
Wait-Heartbeat 'Updated GUI probe'
if (@(Get-ChildItem -LiteralPath $output -Recurse -File -Filter main.rs).Count -ne 2) {
    throw 'The GUI did not retain both generated Rust revisions.'
}
(Wait-Button 'Stop development').GetCurrentPattern($invoke).Invoke()
$null = Wait-Button 'Start development'
$length = (Get-Item -LiteralPath $heartbeat).Length
Start-Sleep -Milliseconds 900
if ((Get-Item -LiteralPath $heartbeat).Length -ne $length) { throw 'The app kept running after Stop development.' }
Write-Output 'The GUI started development, rebuilt after an edit, and stopped the app.'
