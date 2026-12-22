#Requires -Version 5.1
<#
.SYNOPSIS
  Collects agent diagnostics on this machine and maps known errors to fixes.

.DESCRIPTION
  Read-only. Scans the newest _diag\Agent_*.log files, setup.log from the run directory and
  Service Control Manager events for the agent service, matches them against a catalog of
  known failure signatures, and returns findings with recommended fixes.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Get-AzDoAgentDiagnostics.ps1 -AgentDir C:\agents\BUILD01
#>
[CmdletBinding()]
param(
    [string]$AgentDir = (Join-Path 'C:\agents' $env:COMPUTERNAME),
    [int]$LogFiles = 3,
    [int]$TailLines = 400,
    [int]$EventHours = 24,
    [string]$RunDir
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking
$RunDir = Get-AgentSetupRunDir -RunDir $RunDir
$r = New-SetupResult -Step 'diagnostics'

# Signature catalog: id, regex, cause, fix. Keep in sync with references/troubleshooting.md.
$catalog = @(
    @{ id = 'PAT_INVALID'; rx = 'VS30063|TF400813|401 \(Unauthorized\)|VssUnauthorizedException|not authorized to access this resource'
       cause = 'The PAT used for configuration is invalid/expired, or (for a running agent) its registration was deleted server-side.'
       fix = 'Re-store a valid PAT with Set-AzDoPat.ps1. If the agent was deleted in Azure DevOps, remove and re-install it.' }
    @{ id = 'POOL_PERMISSION'; rx = 'needs Manage permissions|Access denied.*pool|does not have permission to.*pool'
       cause = 'The PAT owner cannot register agents in this pool.'
       fix = 'Grant the user Administrator on the pool (Organization settings > Agent pools > <pool> > Security) and ensure the PAT has Agent Pools (Read & manage).' }
    @{ id = 'POOL_NOT_FOUND'; rx = 'No agent pool found|Agent pool .* not found|TaskAgentPoolNotFoundException'
       cause = 'The pool name does not exist or is not visible to the PAT owner.'
       fix = 'List pools with Get-AzDoAgentPools.ps1 and use the exact name, or create it with New-AzDoAgentPool.ps1.' }
    @{ id = 'AGENT_EXISTS'; rx = 'already contains an agent with name|TaskAgentExistsException'
       cause = 'An agent with the same name is already registered in the pool.'
       fix = 'Use a different -AgentName, or (with user confirmation) re-run Install-AzDoAgent.ps1 with -Replace.' }
    @{ id = 'AGENT_DELETED'; rx = 'TaskAgentNotFoundException|Agent .* not found in pool'
       cause = 'The agent registration was removed in Azure DevOps while the local install remains.'
       fix = 'Run Remove-AzDoAgent.ps1 -Force (local cleanup) and install again.' }
    @{ id = 'DNS'; rx = 'No such host is known|remote name could not be resolved|Name or service not known'
       cause = 'DNS cannot resolve Azure DevOps hosts.'
       fix = 'Check DNS/VPN. Required hosts include dev.azure.com, *.dev.azure.com, vssps.dev.azure.com, download.agent.dev.azure.com.' }
    @{ id = 'TLS'; rx = 'SSL connection could not be established|RemoteCertificate|certificate chain|The remote certificate is invalid|AuthenticationException'
       cause = 'TLS failure, typically a TLS-inspecting proxy whose root CA is not trusted machine-wide.'
       fix = 'Import the corporate root CA into Local Machine > Trusted Root Certification Authorities (the service account does not use the user store).' }
    @{ id = 'PROXY_AUTH'; rx = '407|Proxy Authentication Required'
       cause = 'The proxy requires credentials.'
       fix = 'Re-install with -ProxyUrl, -ProxyUser and -ProxyPasswordEnvVar, or ask for the agent host to be allow-listed.' }
    @{ id = 'TIMEOUT'; rx = 'A connection attempt failed because the connected party did not properly respond|TaskCanceledException|timed out'
       cause = 'Outbound HTTPS is blocked or very slow.'
       fix = 'Allow outbound TCP 443 to Azure DevOps (see Microsoft "allowed IP addresses and domain URLs" for Azure DevOps). If a proxy is required, pass -ProxyUrl.' }
    @{ id = 'ACCESS_DENIED_PATH'; rx = 'Access to the path .* is denied|UnauthorizedAccessException'
       cause = 'File-system permissions: not elevated, or the service account cannot write to the agent folder.'
       fix = 'Run the install from an elevated session; avoid protected folders such as C:\Program Files; ensure the service account has Modify on the agent folder.' }
    @{ id = 'SERVICE_LOGON'; rx = '1069|logon failure|The service did not start due to a logon failure'
       cause = 'The Windows service account password is wrong/expired or lacks "Log on as a service".'
       fix = 'Use NETWORK SERVICE, or re-install supplying the correct password; grant SeServiceLogonRight to the account.' }
    @{ id = 'VERSION_UNSUPPORTED'; rx = 'TaskAgentVersionNotSupportedException|agent version .* is not supported|minimum agent version'
       cause = 'The installed agent version is too old for the organization.'
       fix = 'Remove the agent and re-install without -AgentVersion so the organization-recommended version is used.' }
    @{ id = 'CLOCK_SKEW'; rx = 'clock skew|token is not yet valid|IDX10222|not valid before'
       cause = 'The system clock is out of sync.'
       fix = 'Resync time: w32tm /resync (elevated), and confirm the time zone is correct.' }
)

try {
    $findings = New-Object System.Collections.ArrayList
    $sources = New-Object System.Collections.ArrayList
    $texts = @{}

    # ---- Agent _diag logs -------------------------------------------------------------
    $diag = Join-Path $AgentDir '_diag'
    if (Test-Path -LiteralPath $diag) {
        $files = Get-ChildItem -LiteralPath $diag -Filter 'Agent_*.log' | Sort-Object LastWriteTime -Descending | Select-Object -First $LogFiles
        foreach ($f in $files) {
            $texts[$f.FullName] = (Get-Content -LiteralPath $f.FullName -Tail $TailLines) -join "`n"
            [void]$sources.Add($f.FullName)
        }
        Add-SetupCheck $r 'Agent diagnostic logs' 'info' ("{0} log file(s) scanned from {1}" -f @($files).Count, $diag)
    } else {
        Add-SetupCheck $r 'Agent diagnostic logs' 'info' "No _diag folder at $diag."
    }

    # ---- Skill setup log ------------------------------------------------------------
    $setupLog = Join-Path $RunDir 'setup.log'
    if (Test-Path -LiteralPath $setupLog) {
        $texts[$setupLog] = (Get-Content -LiteralPath $setupLog -Tail $TailLines) -join "`n"
        [void]$sources.Add($setupLog)
    }

    # ---- Service + SCM events ---------------------------------------------------------
    $local = Read-LocalAgentConfig -AgentDir $AgentDir
    if ($local) { $r.data.local = $local }
    $svcName = $null
    if ($local) { $svcName = $local.ServiceName }
    if ($svcName) {
        $svc = Get-Service -Name $svcName -ErrorAction SilentlyContinue
        if ($svc) { $r.data.serviceStatus = [string]$svc.Status; Add-SetupCheck $r 'Service state' 'info' "$svcName is $($svc.Status)" }
        try {
            $ev = Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Service Control Manager'; StartTime = (Get-Date).AddHours(-$EventHours) } -ErrorAction Stop |
                  Where-Object { $_.Message -match [Regex]::Escape($svcName) -and $_.Level -le 3 } | Select-Object -First 20
            $evList = New-Object System.Collections.ArrayList
            foreach ($e in $ev) { [void]$evList.Add([ordered]@{ time = $e.TimeCreated.ToString('o'); id = $e.Id; message = $e.Message }) }
            $r.data.serviceEvents = $evList
            if ($evList.Count -gt 0) { $texts['System event log'] = ($evList | ForEach-Object { "$($_.id) $($_.message)" }) -join "`n"; [void]$sources.Add('System event log') }
        } catch {
            Write-SetupLog -Level 'DEBUG' -Message "No matching SCM events: $($_.Exception.Message)"
        }
    }

    # ---- Match signatures -----------------------------------------------------------
    foreach ($sig in $catalog) {
        foreach ($k in $texts.Keys) {
            $m = [Regex]::Match($texts[$k], ".{0,160}(?:$($sig.rx)).{0,160}", 'IgnoreCase')
            if ($m.Success) {
                [void]$findings.Add([ordered]@{ id = $sig.id; source = $k; evidence = (Protect-Text $m.Value.Trim()); cause = $sig.cause; fix = $sig.fix })
                break
            }
        }
    }
    $r.data.sources = $sources
    $r.data.findings = $findings
    if ($findings.Count -gt 0) {
        foreach ($f in $findings) { Add-SetupCheck $r "Known issue: $($f.id)" 'warn' $f.cause; [void]$r.nextSteps.Add($f.fix) }
        $r.message = "{0} known issue signature(s) found." -f $findings.Count
    } else {
        $r.message = 'No known failure signatures found. Review the evidence in the listed logs manually.'
        $lastErr = $null
        foreach ($k in $texts.Keys) {
            $m = [Regex]::Matches($texts[$k], '.*\b(ERR|ERROR|Exception)\b.*')
            if ($m.Count -gt 0) { $lastErr = Protect-Text $m[$m.Count - 1].Value; break }
        }
        $r.data.lastErrorLine = $lastErr
    }
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
