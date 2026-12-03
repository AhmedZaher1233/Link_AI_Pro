#Requires -Version 5.1
<#
.SYNOPSIS
  OPTIONAL. Queues an existing minimal pipeline and confirms this agent picked up and completed the job.

.DESCRIPTION
  The pipeline must already exist and target the agent's pool (see references/smoke-test-pipeline.yml).
  Requires PAT scope Build (Read & execute) in addition to Agent Pools.
  Queuing a run is a visible action in the project, so get user confirmation first.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Invoke-AgentSmokeTest.ps1 -Organization contoso -Project WebApp -PipelineName agent-smoke-test -AgentName BUILD01
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Organization,
    [Parameter(Mandatory)][string]$Project,
    [int]$PipelineId,
    [string]$PipelineName,
    [string]$AgentName = $env:COMPUTERNAME,
    [int]$TimeoutMinutes = 10,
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
$r = New-SetupResult -Step 'smoke-test'

try {
    if (-not $PipelineId -and -not $PipelineName) { throw 'INVALID_INPUT: Supply -PipelineId or -PipelineName.' }
    $orgUrl = Resolve-OrganizationUrl -Organization $Organization
    $patInfo = Resolve-AzDoPat -OrganizationUrl $orgUrl -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath -ProxyUrl $ProxyUrl
    if (-not $patInfo) {
        foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
        Set-SetupError $r 'PAT_NOT_FOUND' 'No Azure DevOps PAT could be found.' -Status 'needs_user_action'
        Complete-SetupResult $r $RunDir
    }
    $pat = $patInfo.Pat
    $proj = [Uri]::EscapeDataString($Project)

    if (-not $PipelineId) {
        $list = Invoke-AzDoApi -Uri "$orgUrl/$proj/_apis/pipelines?api-version=$ApiVersion" -Pat $pat -ProxyUrl $ProxyUrl
        $match = @($list.value | Where-Object { $_.name -eq $PipelineName })
        if ($match.Count -eq 0) { throw "NOT_FOUND: Pipeline '$PipelineName' not found in project '$Project'." }
        $PipelineId = $match[0].id
    }
    $r.data.pipelineId = $PipelineId

    $run = Invoke-AzDoApi -Method POST -Uri "$orgUrl/$proj/_apis/pipelines/$PipelineId/runs?api-version=$ApiVersion" -Pat $pat -Body @{} -ProxyUrl $ProxyUrl
    $r.data.runId = $run.id
    try { $r.data.runUrl = $run._links.web.href } catch { }
    Add-SetupCheck $r 'Queue run' 'pass' "Run $($run.id) queued."

    $deadline = (Get-Date).AddMinutes($TimeoutMinutes)
    do {
        Start-Sleep -Seconds 10
        $run = Invoke-AzDoApi -Uri "$orgUrl/$proj/_apis/pipelines/$PipelineId/runs/$($run.id)?api-version=$ApiVersion" -Pat $pat -ProxyUrl $ProxyUrl
        Write-SetupLog "Run $($run.id) state: $($run.state)"
    } while ($run.state -ne 'completed' -and (Get-Date) -lt $deadline)

    if ($run.state -ne 'completed') {
        [void]$r.nextSteps.Add('If the run is waiting for permission, authorize the pipeline to use the pool (open the run in the browser). If it waits for an agent, check the agent is online and matches the pool/demands.')
        throw "SMOKE_TIMEOUT: Run did not complete within $TimeoutMinutes minute(s) (state: $($run.state))."
    }
    $r.data.result = $run.result

    $tl = Invoke-AzDoApi -Uri "$orgUrl/$proj/_apis/build/builds/$($run.id)/timeline?api-version=$ApiVersion" -Pat $pat -ProxyUrl $ProxyUrl
    $workers = @($tl.records | Where-Object { $_.type -eq 'Job' -and $_.workerName } | Select-Object -ExpandProperty workerName -Unique)
    $r.data.workers = $workers
    if ($workers -contains $AgentName) { Add-SetupCheck $r 'Executed on this agent' 'pass' "Job ran on '$AgentName'." }
    else { Add-SetupCheck $r 'Executed on this agent' 'fail' ("Job ran on: {0}" -f ($workers -join ', ')) }

    if ($run.result -eq 'succeeded') { Add-SetupCheck $r 'Run result' 'pass' 'succeeded' }
    else { Add-SetupCheck $r 'Run result' 'fail' $run.result }

    $fails = @($r.checks | Where-Object { $_.outcome -eq 'fail' })
    if ($fails.Count -gt 0) { Set-SetupError $r 'SMOKE_FAILED' 'The smoke-test run did not succeed on this agent.' }
    else { $r.message = "Smoke test passed: run $($run.id) succeeded on '$AgentName'." }
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
