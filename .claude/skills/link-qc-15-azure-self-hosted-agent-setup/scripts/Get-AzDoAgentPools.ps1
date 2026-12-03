#Requires -Version 5.1
<#
.SYNOPSIS
  Lists the agent pools in an Azure DevOps organization (read-only).

.DESCRIPTION
  Returns self-hosted and Microsoft-hosted pools with agent counts so the user can choose
  where to register this machine. Requires PAT scope Agent Pools (Read).

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Get-AzDoAgentPools.ps1 -Organization contoso
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Organization,
    [switch]$IncludeHosted,
    [switch]$IncludeAgentCounts = $true,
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
$r = New-SetupResult -Step 'pools'

try {
    $orgUrl = Resolve-OrganizationUrl -Organization $Organization
    $r.data.organizationUrl = $orgUrl
    $patInfo = Resolve-AzDoPat -OrganizationUrl $orgUrl -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath -ProxyUrl $ProxyUrl
    if (-not $patInfo) {
        foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
        Set-SetupError $r 'PAT_NOT_FOUND' 'No Azure DevOps PAT could be found.' -Status 'needs_user_action'
        Complete-SetupResult $r $RunDir
    }
    $r.data.patSource = $patInfo.Source

    $resp = Invoke-AzDoApi -Uri "$orgUrl/_apis/distributedtask/pools?api-version=$ApiVersion" -Pat $patInfo.Pat -ProxyUrl $ProxyUrl
    $pools = New-Object System.Collections.ArrayList
    foreach ($p in $resp.value) {
        if ($p.isHosted -and -not $IncludeHosted) { continue }
        $entry = [ordered]@{
            id = $p.id; name = $p.name; isHosted = [bool]$p.isHosted; poolType = $p.poolType
            autoProvision = $p.autoProvision; size = $p.size; owner = $null
            agentsTotal = $null; agentsOnline = $null
        }
        try { $entry.owner = $p.owner.displayName } catch { }
        if ($IncludeAgentCounts -and -not $p.isHosted -and $p.poolType -eq 'automation') {
            try {
                $agents = Invoke-AzDoApi -Uri "$orgUrl/_apis/distributedtask/pools/$($p.id)/agents?api-version=$ApiVersion" -Pat $patInfo.Pat -ProxyUrl $ProxyUrl
                $entry.agentsTotal  = [int]$agents.count
                $entry.agentsOnline = @($agents.value | Where-Object { $_.status -eq 'online' }).Count
            } catch {
                Write-SetupLog -Level 'WARN' -Message "Could not list agents for pool $($p.name): $($_.Exception.Message)"
            }
        }
        [void]$pools.Add($entry)
    }
    $r.data.pools = $pools
    $r.message = "{0} pool(s) returned." -f $pools.Count
    Add-SetupCheck $r 'List agent pools' 'pass' $r.message
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
