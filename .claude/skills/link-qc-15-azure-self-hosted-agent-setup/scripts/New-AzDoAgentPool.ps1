#Requires -Version 5.1
<#
.SYNOPSIS
  Creates an organization-level self-hosted agent pool (idempotent).

.DESCRIPTION
  If a pool with the name already exists it is returned unchanged. Otherwise a new
  'automation' pool is created. Optionally links the pool to specific projects
  (creates a project-scoped queue) instead of, or in addition to, auto-provisioning.

  Requires PAT scope Agent Pools (Read & manage) and the PAT owner must be an
  Administrator (or Creator) on organization-level agent pool security.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\New-AzDoAgentPool.ps1 -Organization contoso -PoolName Win-SelfHosted -Project WebApp
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Organization,
    [Parameter(Mandatory)][ValidateLength(1, 256)][string]$PoolName,
    [switch]$AutoProvision,           # add the pool to every project
    [switch]$AuthorizePipelines,      # grant all pipelines access (convenient but broad)
    [string[]]$Project = @(),         # link the pool to these projects only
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
$r = New-SetupResult -Step 'pool-create'

try {
    if ($PoolName -match '[\\/:*?"<>|]') { throw "INVALID_INPUT: Pool name '$PoolName' contains characters that are not allowed." }
    $orgUrl = Resolve-OrganizationUrl -Organization $Organization
    $r.data.organizationUrl = $orgUrl
    $patInfo = Resolve-AzDoPat -OrganizationUrl $orgUrl -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath -ProxyUrl $ProxyUrl
    if (-not $patInfo) {
        foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
        Set-SetupError $r 'PAT_NOT_FOUND' 'No Azure DevOps PAT could be found.' -Status 'needs_user_action'
        Complete-SetupResult $r $RunDir
    }
    $pat = $patInfo.Pat

    $pool = Get-AzDoPool -OrganizationUrl $orgUrl -Pat $pat -PoolName $PoolName -ApiVersion $ApiVersion -ProxyUrl $ProxyUrl
    if ($pool) {
        if ($pool.isHosted) { throw "POOL_IS_HOSTED: '$PoolName' is a Microsoft-hosted pool; self-hosted agents cannot join it." }
        $r.data.created = $false
        Add-SetupCheck $r 'Agent pool' 'info' "Pool '$PoolName' already exists (id $($pool.id)); nothing created."
    } else {
        $body = @{ name = $PoolName; autoProvision = [bool]$AutoProvision; isHosted = $false; poolType = 'automation' }
        $auth = ([bool]$AuthorizePipelines).ToString().ToLowerInvariant()
        $pool = Invoke-AzDoApi -Method POST -Uri "$orgUrl/_apis/distributedtask/pools?authorizePipelines=$auth&api-version=$ApiVersion" -Pat $pat -Body $body -ProxyUrl $ProxyUrl
        $r.data.created = $true
        Add-SetupCheck $r 'Agent pool' 'pass' "Created pool '$PoolName' (id $($pool.id), autoProvision=$([bool]$AutoProvision), authorizePipelines=$auth)."
    }
    $r.data.pool = [ordered]@{ id = $pool.id; name = $pool.name; autoProvision = $pool.autoProvision; poolType = $pool.poolType }

    # Link to specific projects by creating a queue that points at the pool.
    $links = New-Object System.Collections.ArrayList
    foreach ($proj in $Project) {
        if ([string]::IsNullOrWhiteSpace($proj)) { continue }
        $pEnc = [Uri]::EscapeDataString($proj)
        $nEnc = [Uri]::EscapeDataString($PoolName)
        try {
            $q = Invoke-AzDoApi -Uri "$orgUrl/$pEnc/_apis/distributedtask/queues?queueName=$nEnc&api-version=$ApiVersion" -Pat $pat -ProxyUrl $ProxyUrl
            $existing = $null
            if ($q -and $q.count -gt 0) { $existing = @($q.value | Where-Object { $_.pool.id -eq $pool.id })[0] }
            if ($existing) {
                Add-SetupCheck $r "Link to project '$proj'" 'info' "Already linked (queue id $($existing.id))."
                [void]$links.Add([ordered]@{ project = $proj; queueId = $existing.id; created = $false })
            } else {
                $auth = ([bool]$AuthorizePipelines).ToString().ToLowerInvariant()
                $nq = Invoke-AzDoApi -Method POST -Uri "$orgUrl/$pEnc/_apis/distributedtask/queues?authorizePipelines=$auth&api-version=$ApiVersion" -Pat $pat -Body @{ name = $PoolName; pool = @{ id = $pool.id } } -ProxyUrl $ProxyUrl
                Add-SetupCheck $r "Link to project '$proj'" 'pass' "Created queue id $($nq.id)."
                [void]$links.Add([ordered]@{ project = $proj; queueId = $nq.id; created = $true })
            }
        } catch {
            Add-SetupCheck $r "Link to project '$proj'" 'warn' $_.Exception.Message
        }
    }
    $r.data.projectLinks = $links
    $r.message = "Pool '$PoolName' is ready (id $($pool.id))."
} catch {
    $code = Get-ErrorCodeFromMessage $_.Exception.Message
    if ($code -eq 'FORBIDDEN') {
        [void]$r.nextSteps.Add('The PAT needs scope "Agent Pools (Read & manage)" and its owner must be Administrator or Creator under Organization settings > Agent pools > Security.')
    }
    Set-SetupError $r $code $_.Exception.Message
}
Complete-SetupResult $r $RunDir
