#Requires -Version 5.1
<#
.SYNOPSIS
  Builds the final Markdown configuration report from the step results in the run directory.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\New-AgentSetupReport.ps1
#>
[CmdletBinding()]
param(
    [string]$RunDir,
    [string]$OutFile
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking
$RunDir = Get-AgentSetupRunDir -RunDir $RunDir
$r = New-SetupResult -Step 'report'

function Get-Val { param($Obj, [string]$Path)
    $cur = $Obj
    foreach ($p in $Path.Split('.')) {
        if ($null -eq $cur) { return $null }
        if ($cur.PSObject.Properties[$p]) { $cur = $cur.$p } else { return $null }
    }
    return $cur
}

try {
    $order = @('prerequisites', 'pools', 'pool-create', 'install', 'verify', 'smoke-test', 'diagnostics', 'remove')
    $steps = [ordered]@{}
    foreach ($s in $order) {
        $f = Join-Path $RunDir "$s.json"
        if (Test-Path -LiteralPath $f) { $steps[$s] = Get-Content -LiteralPath $f -Raw | ConvertFrom-Json }
    }
    if ($steps.Count -eq 0) { throw "NO_RESULTS: No step results found in $RunDir." }

    $inst = $steps['install']; $ver = $steps['verify']; $pre = $steps['prerequisites']
    $overall = 'NOT COMPLETED'
    if ($ver -and $ver.status -in @('ok', 'warning') -and (Get-Val $ver 'data.server.status') -eq 'online') { $overall = 'SUCCESS - agent online' }
    elseif ($inst -and $inst.status -eq 'error') { $overall = 'FAILED during installation' }
    elseif ($ver -and $ver.status -eq 'error') { $overall = 'INSTALLED but verification failed' }

    $sb = New-Object System.Text.StringBuilder
    $line = { param($t) [void]$sb.AppendLine($t) }
    & $line '# Azure DevOps Self-Hosted Agent - Configuration Report'
    & $line ''
    & $line ("Generated: {0}  |  Machine: {1}  |  Result: **{2}**" -f (Get-Date -Format 'yyyy-MM-dd HH:mm'), $env:COMPUTERNAME, $overall)
    & $line ''
    & $line '## Summary'
    & $line ''
    & $line '| Item | Value |'
    & $line '|---|---|'
    $rows = [ordered]@{
        'Organization'     = (Get-Val $inst 'data.organizationUrl')
        'Agent pool'       = (Get-Val $inst 'data.pool.name')
        'Agent name'       = (Get-Val $ver 'data.local.AgentName')
        'Agent ID'         = (Get-Val $ver 'data.local.AgentId')
        'Agent version'    = (Get-Val $ver 'data.server.version')
        'Install folder'   = (Get-Val $inst 'data.agentDir')
        'Windows service'  = (Get-Val $ver 'data.service.name')
        'Service account'  = (Get-Val $ver 'data.service.account')
        'Service status'   = (Get-Val $ver 'data.service.status')
        'Startup type'     = (Get-Val $ver 'data.service.startType')
        'Server status'    = (Get-Val $ver 'data.server.status')
        'Enabled'          = (Get-Val $ver 'data.server.enabled')
        'OS'               = (Get-Val $pre 'data.os.caption')
        'Platform'         = (Get-Val $pre 'data.platform')
        'PowerShell'       = (Get-Val $pre 'data.powershell.version')
        'PAT source'       = (Get-Val $inst 'data.patSource')
        'Package SHA-256'  = (Get-Val $inst 'data.package.actualSha256')
    }
    foreach ($fallback in @(@($pre, 'data.organizationUrl'), @($steps['pools'], 'data.organizationUrl'), @($ver, 'data.local.ServerUrl'))) {
        if (-not $rows['Organization']) { $rows['Organization'] = Get-Val $fallback[0] $fallback[1] }
    }
    if (-not $rows['Agent pool']) { $rows['Agent pool'] = Get-Val $steps['pool-create'] 'data.pool.name' }
    foreach ($k in $rows.Keys) { if ($null -ne $rows[$k] -and "$($rows[$k])" -ne '') { & $line ("| {0} | {1} |" -f $k, $rows[$k]) } }
    & $line ''

    foreach ($s in $steps.Keys) {
        $st = $steps[$s]
        & $line ("## Step: {0} - {1}" -f $s, $st.status.ToUpper())
        & $line ''
        if ($st.message) { & $line $st.message; & $line '' }
        if ($st.errorCode) { & $line ("**Error code:** ``{0}``" -f $st.errorCode); & $line '' }
        if ($st.checks -and @($st.checks).Count -gt 0) {
            & $line '| Check | Outcome | Detail |'
            & $line '|---|---|---|'
            foreach ($c in $st.checks) { & $line ("| {0} | {1} | {2} |" -f $c.name, $c.outcome.ToUpper(), ($c.detail -replace '\|', '/' -replace "`r?`n", ' ')) }
            & $line ''
        }
        if ($st.nextSteps -and @($st.nextSteps).Count -gt 0) {
            & $line '**Next steps:**'
            foreach ($n in $st.nextSteps) { & $line "- $n" }
            & $line ''
        }
    }
    & $line '## Scope note'
    & $line ''
    & $line 'This setup covers PowerShell and the Azure Pipelines agent only. Pipeline workload tools (Node.js, Git, .NET, Java, Python, browsers, Docker, build tools) are intentionally not installed; add them separately if your pipelines need them, then restart the agent service so it re-detects capabilities.'
    & $line ''
    & $line ("Logs: ``{0}``" -f (Join-Path $RunDir 'setup.log'))

    if (-not $OutFile) { $OutFile = Join-Path $RunDir 'AgentSetupReport.md' }
    Set-Content -LiteralPath $OutFile -Value $sb.ToString() -Encoding UTF8
    $r.data.reportPath = $OutFile
    $r.data.overall = $overall
    $r.message = "Report written to $OutFile"
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
