#Requires -Version 5.1
<#
.SYNOPSIS
  Unregisters the local agent from Azure DevOps and removes its Windows service (rollback / re-install).

.DESCRIPTION
  DESTRUCTIVE - run only after explicit user confirmation.
  Runs 'config.cmd remove' with the PAT supplied through VSTS_AGENT_INPUT_TOKEN. With -Force, if the
  server-side removal fails (agent already deleted, PAT missing), it still stops and deletes the
  local service and the local registration files. -DeleteFolder also deletes the agent folder.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Remove-AzDoAgent.ps1 -AgentDir C:\agents\BUILD01
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$AgentDir,
    [switch]$Force,
    [switch]$DeleteFolder,
    [string]$PatEnvVar,
    [string]$McpConfigPath,
    [string]$CredentialTarget,
    [string]$RunDir
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking
$RunDir = Get-AgentSetupRunDir -RunDir $RunDir
$r = New-SetupResult -Step 'remove'

try {
    if (-not (Test-IsAdministrator)) {
        Set-SetupError $r 'NOT_ELEVATED' 'Removing an agent service requires administrator rights.' -Status 'needs_user_action'
        Complete-SetupResult $r $RunDir
    }
    $local = Read-LocalAgentConfig -AgentDir $AgentDir
    if (-not $local) { throw "NOT_CONFIGURED: No configured agent in $AgentDir." }
    $r.data.local = $local

    $patInfo = Resolve-AzDoPat -OrganizationUrl $local.ServerUrl.TrimEnd('/') -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath
    $serverRemoved = $false
    if ($patInfo) {
        $env:VSTS_AGENT_INPUT_TOKEN = $patInfo.Pat
        Push-Location -LiteralPath $AgentDir
        try {
            & (Join-Path $AgentDir 'config.cmd') remove --unattended --auth pat 2>&1 | ForEach-Object { Write-SetupLog -Message ("config: " + [string]$_) }
            $serverRemoved = ($LASTEXITCODE -eq 0)
        } finally {
            Pop-Location
            Remove-Item Env:\VSTS_AGENT_INPUT_TOKEN -ErrorAction SilentlyContinue
        }
    }
    if ($serverRemoved) {
        Add-SetupCheck $r 'Unregister from Azure DevOps' 'pass' "Agent '$($local.AgentName)' removed from pool id $($local.PoolId); service removed by config.cmd."
    } elseif (-not $Force) {
        throw 'REMOVE_FAILED: config.cmd remove failed or no PAT was available. Re-run with -Force to clean up locally (the server-side registration may then need deleting in the Azure DevOps UI).'
    } else {
        Add-SetupCheck $r 'Unregister from Azure DevOps' 'warn' 'Server-side removal failed or skipped; performing local cleanup only. Delete the agent in Organization settings > Agent pools if it still appears.'
        if ($local.ServiceName -and (Get-Service -Name $local.ServiceName -ErrorAction SilentlyContinue)) {
            Stop-Service -Name $local.ServiceName -Force -ErrorAction SilentlyContinue
            & sc.exe delete $local.ServiceName | Out-Null
            Add-SetupCheck $r 'Local service' 'pass' "Deleted service $($local.ServiceName)."
        }
        foreach ($f in @('.agent', '.credentials', '.credentials_rsaparams', '.service')) {
            Remove-Item -LiteralPath (Join-Path $AgentDir $f) -Force -ErrorAction SilentlyContinue
        }
        Add-SetupCheck $r 'Local registration files' 'pass' 'Removed .agent/.credentials/.service.'
    }

    if ($DeleteFolder) {
        Start-Sleep -Seconds 2
        Remove-Item -LiteralPath $AgentDir -Recurse -Force
        Add-SetupCheck $r 'Agent folder' 'pass' "Deleted $AgentDir."
    }
    $r.message = "Agent '$($local.AgentName)' removed."
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
