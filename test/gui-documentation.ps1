param(
    [Parameter(Mandatory)] [System.Windows.Automation.AutomationElement] $CompilerWindow,
    [Parameter(Mandatory)] [int] $DesktopProcessId
)

function Wait-DocumentationElement($Root, $Scope, [string] $Name, $Type, [int] $Owner = 0) {
    $properties = @(
        [System.Windows.Automation.PropertyCondition]::new(
            [System.Windows.Automation.AutomationElement]::NameProperty, $Name)
        [System.Windows.Automation.PropertyCondition]::new(
            [System.Windows.Automation.AutomationElement]::ControlTypeProperty, $Type))
    if ($Owner) {
        $properties += [System.Windows.Automation.PropertyCondition]::new(
            [System.Windows.Automation.AutomationElement]::ProcessIdProperty, $Owner)
    }
    $condition = [System.Windows.Automation.AndCondition]::new([System.Windows.Automation.Condition[]] $properties)
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        $element = $Root.FindFirst($Scope, $condition)
        if ($element) { return $element }
        Start-Sleep -Milliseconds 250
    }
    throw "Documentation test could not find '$Name'."
}

$descendants = [System.Windows.Automation.TreeScope]::Descendants
$invoke = [System.Windows.Automation.InvokePattern]::Pattern
$button = Wait-DocumentationElement $CompilerWindow $descendants Documentation ([System.Windows.Automation.ControlType]::Button)
$button.GetCurrentPattern($invoke).Invoke()
$window = Wait-DocumentationElement ([System.Windows.Automation.AutomationElement]::RootElement) ([System.Windows.Automation.TreeScope]::Children) 'Jayess Documentation' ([System.Windows.Automation.ControlType]::Window) $DesktopProcessId
try {
    $link = [System.Windows.Automation.ControlType]::Hyperlink
    (Wait-DocumentationElement $window $descendants 'Compiler GUI' $link).GetCurrentPattern($invoke).Invoke()
    (Wait-DocumentationElement $window $descendants 'Integrated toolchain' $link).GetCurrentPattern($invoke).Invoke()
    $null = Wait-DocumentationElement $window $descendants 'Integrated Rust toolchain' ([System.Windows.Automation.ControlType]::Text)
    $null = Wait-DocumentationElement $window $descendants 'Documentation index' $link
} finally {
    $window.GetCurrentPattern([System.Windows.Automation.WindowPattern]::Pattern).Close()
}
Write-Output 'The packaged GUI opened its documentation in a second window and followed the bundled guide links.'
