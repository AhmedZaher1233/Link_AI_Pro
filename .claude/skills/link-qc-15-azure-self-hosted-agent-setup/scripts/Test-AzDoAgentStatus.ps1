#Requires -Version 5.1
<#
.SYNOPSIS
  Verifies that the local agent is configured, its service is running, and Azure DevOps sees it online.

.DESCRIPTION
  Read-only. Reads <AgentDir>\.agent and .service, checks the Windows service, then queries
  the pool for the agent's server-side status, enabled flag and version, polling until it is
  online or -WaitSeconds elapses.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-AzDoAgentStatus.ps1 -AgentDir C:\agents\BUILD01 -WaitSeconds 90
#>
[CmdletBinding()]
param(
    [string]$AgentDir = (Join-Path 'C:\agents' $env:COMPUTERNAME),
    [int]$WaitSeconds = 60,
    [string]$PatEnvVar,
    [string]$McpConfigPath,
    [string]$CredentialTarget,
    [string]$ProxyUrl,
    [string]$ApiVersion = '7.1',
    [string]$RunDir
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking
$RunDir = Get-AgentSetupRunDir -RunDir $RunDir
$r = New-SetupResult -Step 'verify'

try {
    $local = Read-LocalAgentConfig -AgentDir $AgentDir
    if (-not $local) { throw "NOT_CONFIGURED: No configured agent found in $AgentDir (.agent file missing)." }
    $r.data.local = $local
    Add-SetupCheck $r 'Local configuration' 'pass' "Agent '$($local.AgentName)' (id $($local.AgentId)) -> $($local.ServerUrl), pool id $($local.PoolId)"

    # ---- Service --------------------------------------------------------------------
    if (-not $local.ServiceName) {
        Add-SetupCheck $r 'Windows service' 'fail' 'No .service file: the agent was configured interactively, not as a service.'
    } else {
        $svc = Get-Service -Name $local.ServiceName -ErrorAction SilentlyContinue
        if (-not $svc) {
            Add-SetupCheck $r 'Windows service' 'fail' "Service '$($local.ServiceName)' does not exist."
        } else {
            $cim = Get-CimInstance Win32_Service -Filter ("Name='{0}'" -f $local.ServiceName)
            $r.data.service = [ordered]@{ name = $svc.Name; status = [string]$svc.Status; startType = [string]$svc.StartType; account = $cim.StartName; pid = $cim.ProcessId }
            if ($svc.Status -eq 'Running') { Add-SetupCheck $r 'Windows service' 'pass' "$($svc.Name) running as $($cim.StartName)" }
            else { Add-SetupCheck $r 'Windows service' 'fail' "$($svc.Name) is $($svc.Status)" }
            if ([string]$svc.StartType -ne 'Automatic') { Add-SetupCheck $r 'Service startup type' 'warn' "$($svc.StartType); the agent will not start after a reboot." }
            else { Add-SetupCheck $r 'Service startup type' 'pass' 'Automatic' }
        }
    }

    # ---- Server side ------------------------------------------------------------------
    $orgUrl = $local.ServerUrl.TrimEnd('/')
    $patInfo = Resolve-AzDoPat -OrganizationUrl $orgUrl -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath -ProxyUrl $ProxyUrl
    if (-not $patInfo) {
        foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
        Add-SetupCheck $r 'Server-side status' 'skip' 'No PAT available; cannot query Azure DevOps.'
    } else {
        $deadline = (Get-Date).AddSeconds([math]::Max(0, $WaitSeconds))
        $agent = $null
        do {
            $agent = Invoke-AzDoApi -Uri "$orgUrl/_apis/distributedtask/pools/$($local.PoolId)/agents/$($local.AgentId)?includeAssignedRequest=true&api-version=$ApiVersion" -Pat $patInfo.Pat -ProxyUrl $ProxyUrl
            if ($agent.status -eq 'online') { break }
            Write-SetupLog "Agent status is '$($agent.status)'; waiting..."
            Start-Sleep -Seconds 5
        } while ((Get-Date) -lt $deadline)

        $assigned = $null
        try { if ($agent.assignedRequest) { $assigned = $agent.assignedRequest.requestId } } catch { }
        $r.data.server = [ordered]@{
            id = $agent.id; name = $agent.name; status = $agent.status; enabled = $agent.enabled
            version = $agent.version; osDescription = $agent.osDescription; assignedRequestId = $assigned
        }
        if ($agent.status -eq 'online') { Add-SetupCheck $r 'Server-side status' 'pass' "online (agent v$($agent.version))" }
        else { Add-SetupCheck $r 'Server-side status' 'fail' "Azure DevOps reports '$($agent.status)' after waiting $WaitSeconds s." }
        if ($agent.enabled) { Add-SetupCheck $r 'Agent enabled' 'pass' 'Enabled for jobs.' }
        else { Add-SetupCheck $r 'Agent enabled' 'warn' 'The agent is disabled in the pool and will not receive jobs.' }
    }

    $fails = @($r.checks | Where-Object { $_.outcome -eq 'fail' })
    if ($fails.Count -gt 0) {
        [void]$r.nextSteps.Add('Run Get-AzDoAgentDiagnostics.ps1 for this agent folder.')
        Set-SetupError $r 'VERIFY_FAILED' ("{0} verification check(s) failed." -f $fails.Count)
    } else {
        $r.message = "Agent '$($local.AgentName)' is configured, running and online."
    }
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
