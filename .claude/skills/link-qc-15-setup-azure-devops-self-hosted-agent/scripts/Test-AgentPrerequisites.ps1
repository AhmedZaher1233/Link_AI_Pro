#Requires -Version 5.1
<#
.SYNOPSIS
  Inspects the local Windows machine and validates prerequisites for an Azure Pipelines agent.

.DESCRIPTION
  Read-only. Makes no changes. Checks: OS and build, CPU architecture, PowerShell version,
  elevation, execution-policy GPO overrides, free disk, target folder, existing agents on this
  machine, proxy settings, TCP/443 reachability of Azure DevOps and the agent download host,
  and (when -Organization is given) PAT discovery and validation.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-AgentPrerequisites.ps1 -Organization contoso
#>
[CmdletBinding()]
param(
    [string]$Organization,
    [string]$AgentRoot = 'C:\agents',
    [string]$AgentName = $env:COMPUTERNAME,
    [string]$PatEnvVar,
    [string]$McpConfigPath,
    [string]$CredentialTarget,
    [string]$ProxyUrl,
    [int]$MinFreeGB = 2,
    [string]$RunDir
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking
$RunDir = Get-AgentSetupRunDir -RunDir $RunDir
$r = New-SetupResult -Step 'prerequisites'
Write-SetupLog "Prerequisite check started on $env:COMPUTERNAME"

function Test-TcpPort {
    param([string]$HostName, [int]$Port = 443, [int]$TimeoutMs = 5000)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $client.BeginConnect($HostName, $Port, $null, $null)
        if (-not $iar.AsyncWaitHandle.WaitOne($TimeoutMs)) { return 'timeout' }
        $client.EndConnect($iar)
        return 'open'
    } catch {
        return ('error: ' + $_.Exception.InnerException.Message)
    } finally { $client.Close() }
}

try {
    # ---- Operating system ------------------------------------------------------------
    $isWin = $true
    if ($PSVersionTable.PSObject.Properties['Platform'] -and $PSVersionTable.Platform -eq 'Unix') { $isWin = $false }
    if (-not $isWin) {
        Add-SetupCheck $r 'Operating system' 'fail' 'This skill supports Windows only.'
        Set-SetupError $r 'UNSUPPORTED_OS' 'The local machine is not running Windows.'
        Complete-SetupResult $r $RunDir
    }
    $os = Get-CimInstance -ClassName Win32_OperatingSystem
    $build = [int]$os.BuildNumber
    $r.data.os = [ordered]@{ caption = $os.Caption; version = $os.Version; build = $build; productType = [int]$os.ProductType }
    if ($build -lt 14393) {
        Add-SetupCheck $r 'Operating system' 'fail' "$($os.Caption) build $build. Agent v4 needs Windows 10 1607 / Server 2016 (build 14393) or later."
    } else {
        Add-SetupCheck $r 'Operating system' 'pass' "$($os.Caption) (build $build)"
    }

    # ---- Architecture ----------------------------------------------------------------
    $platform = Get-AgentPlatform
    $r.data.platform = $platform
    if ($platform -eq 'win-x64' -or $platform -eq 'win-arm64') {
        Add-SetupCheck $r 'CPU architecture' 'pass' $platform
    } elseif ($platform -eq 'win-x86') {
        Add-SetupCheck $r 'CPU architecture' 'fail' '32-bit Windows is not supported by current agent releases.'
    } else {
        Add-SetupCheck $r 'CPU architecture' 'fail' "Unknown architecture '$env:PROCESSOR_ARCHITECTURE'."
    }

    # ---- PowerShell ------------------------------------------------------------------
    $psv = $PSVersionTable.PSVersion
    $r.data.powershell = [ordered]@{ version = $psv.ToString(); edition = $PSVersionTable.PSEdition; is64BitProcess = [Environment]::Is64BitProcess }
    if ($psv -lt [Version]'5.1') {
        Add-SetupCheck $r 'PowerShell version' 'fail' "PowerShell $psv found; 5.1 or later is required."
    } else {
        Add-SetupCheck $r 'PowerShell version' 'pass' "$($PSVersionTable.PSEdition) $psv"
    }
    if (-not [Environment]::Is64BitProcess -and [Environment]::Is64BitOperatingSystem) {
        Add-SetupCheck $r 'PowerShell bitness' 'warn' '32-bit PowerShell on 64-bit Windows. Use the 64-bit powershell.exe (System32) for installation.'
    }

    # ---- Execution policy (GPO can override -ExecutionPolicy Bypass) -----------------
    $gpoBlock = $false
    foreach ($scope in @('MachinePolicy', 'UserPolicy')) {
        $p = Get-ExecutionPolicy -Scope $scope
        if ($p -in @('Restricted', 'AllSigned')) {
            $gpoBlock = $true
            Add-SetupCheck $r "Execution policy ($scope)" 'fail' "Group Policy enforces '$p', which overrides -ExecutionPolicy Bypass. Unsigned skill scripts cannot run."
        }
    }
    if (-not $gpoBlock) { Add-SetupCheck $r 'Execution policy' 'pass' "Effective: $(Get-ExecutionPolicy); no blocking Group Policy." }

    # ---- Elevation -------------------------------------------------------------------
    $isAdmin = Test-IsAdministrator
    $r.data.isAdministrator = $isAdmin
    if ($isAdmin) {
        Add-SetupCheck $r 'Administrator rights' 'pass' 'Running elevated.'
    } else {
        Add-SetupCheck $r 'Administrator rights' 'warn' 'Not elevated. Installing the agent as a Windows service requires an elevated session (restart Claude Code from an "Run as administrator" terminal before the install step).'
    }

    # ---- Disk and target folder ------------------------------------------------------
    $qualifier = Split-Path -Path $AgentRoot -Qualifier
    $drive = Get-CimInstance -ClassName Win32_LogicalDisk -Filter ("DeviceID='{0}'" -f $qualifier)
    if (-not $drive) {
        Add-SetupCheck $r 'Target drive' 'fail' "Drive $qualifier does not exist."
    } else {
        $freeGB = [math]::Round($drive.FreeSpace / 1GB, 1)
        $r.data.freeDiskGB = $freeGB
        if ($freeGB -lt $MinFreeGB) { Add-SetupCheck $r 'Free disk space' 'fail' "$freeGB GB free on $qualifier (minimum $MinFreeGB GB)." }
        elseif ($freeGB -lt 10)     { Add-SetupCheck $r 'Free disk space' 'warn' "$freeGB GB free on $qualifier. Agent itself needs ~1 GB but pipeline work folders grow; 10+ GB recommended." }
        else                        { Add-SetupCheck $r 'Free disk space' 'pass' "$freeGB GB free on $qualifier" }
    }
    $agentDir = Join-Path $AgentRoot $AgentName
    $r.data.agentDir = $agentDir
    if ($agentDir.Length -gt 60) {
        Add-SetupCheck $r 'Agent folder path length' 'warn' "$agentDir is long; pipeline paths beneath _work may exceed MAX_PATH. Prefer a short root such as C:\agents."
    }
    if ($agentDir -match '\s') {
        Add-SetupCheck $r 'Agent folder path' 'warn' 'The path contains spaces; some tasks mishandle this. A path without spaces is recommended.'
    }
    $existingLocal = $null
    if (Test-Path -LiteralPath $agentDir) {
        $existingLocal = Read-LocalAgentConfig -AgentDir $agentDir
        if ($existingLocal) {
            Add-SetupCheck $r 'Agent folder' 'warn' "$agentDir already holds a configured agent ('$($existingLocal.AgentName)' -> $($existingLocal.ServerUrl), pool id $($existingLocal.PoolId))."
        } elseif ((Get-ChildItem -LiteralPath $agentDir -Force | Measure-Object).Count -gt 0) {
            Add-SetupCheck $r 'Agent folder' 'warn' "$agentDir exists and is not empty but holds no configured agent."
        } else {
            Add-SetupCheck $r 'Agent folder' 'pass' "$agentDir exists and is empty."
        }
    } else {
        Add-SetupCheck $r 'Agent folder' 'pass' "$agentDir will be created."
    }

    # ---- Existing agent services on this machine -------------------------------------
    $svcs = @(Get-CimInstance -ClassName Win32_Service | Where-Object { $_.PathName -match 'AgentService\.exe' })
    $list = New-Object System.Collections.ArrayList
    foreach ($s in $svcs) {
        [void]$list.Add([ordered]@{ name = $s.Name; state = $s.State; startMode = $s.StartMode; account = $s.StartName; path = $s.PathName })
    }
    $r.data.existingAgentServices = $list
    if ($svcs.Count -gt 0) {
        Add-SetupCheck $r 'Existing agent services' 'info' ("{0} agent service(s) already on this machine: {1}" -f $svcs.Count, (($svcs | ForEach-Object { $_.Name }) -join ', '))
    } else {
        Add-SetupCheck $r 'Existing agent services' 'pass' 'None.'
    }

    # ---- Proxy -----------------------------------------------------------------------
    $proxy = [ordered]@{ explicit = $ProxyUrl; httpsProxyEnv = $env:HTTPS_PROXY; httpProxyEnv = $env:HTTP_PROXY; winhttp = $null; system = $null }
    try {
        $wh = (& netsh.exe winhttp show proxy) -join ' '
        if ($wh -match 'Proxy Server\(s\)\s*:\s*(\S+)') { $proxy.winhttp = $Matches[1] }
    } catch { }
    try {
        $probe = [Uri]'https://dev.azure.com'
        $sys = [System.Net.WebRequest]::GetSystemWebProxy().GetProxy($probe)
        if ($sys -and $sys.AbsoluteUri -ne $probe.AbsoluteUri) { $proxy.system = $sys.AbsoluteUri }
    } catch { }
    $r.data.proxy = $proxy
    if ($proxy.winhttp -or $proxy.system -or $proxy.httpsProxyEnv) {
        Add-SetupCheck $r 'Proxy' 'warn' ("A proxy is configured (WinHTTP: {0}; user: {1}; env: {2}). The agent service will not inherit user proxy settings - pass -ProxyUrl to the install script." -f $proxy.winhttp, $proxy.system, $proxy.httpsProxyEnv)
    } else {
        Add-SetupCheck $r 'Proxy' 'pass' 'No proxy detected.'
    }

    # ---- Network reachability --------------------------------------------------------
    $orgUrl = $null
    if ($Organization) { $orgUrl = Resolve-OrganizationUrl -Organization $Organization; $r.data.organizationUrl = $orgUrl }
    $hosts = New-Object System.Collections.Generic.List[string]
    if ($orgUrl) { $hosts.Add(([Uri]$orgUrl).Host) } else { $hosts.Add('dev.azure.com') }
    $hosts.Add('download.agent.dev.azure.com')
    $hosts.Add('vssps.dev.azure.com')
    foreach ($h in ($hosts | Select-Object -Unique)) {
        if ($ProxyUrl -or $proxy.winhttp -or $proxy.system) {
            Add-SetupCheck $r "Reach $h`:443" 'skip' 'Direct TCP test skipped because traffic goes through a proxy.'
            continue
        }
        try { [void][System.Net.Dns]::GetHostAddresses($h) } catch {
            Add-SetupCheck $r "DNS $h" 'fail' $_.Exception.InnerException.Message
            continue
        }
        $t = Test-TcpPort -HostName $h
        if ($t -eq 'open') { Add-SetupCheck $r "Reach $h`:443" 'pass' 'TCP connection succeeded.' }
        else { Add-SetupCheck $r "Reach $h`:443" 'fail' $t }
    }

    # ---- PAT (optional) ----------------------------------------------------------------
    if ($orgUrl) {
        $patInfo = Resolve-AzDoPat -OrganizationUrl $orgUrl -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath -ProxyUrl $ProxyUrl
        if (-not $patInfo) {
            Add-SetupCheck $r 'Azure DevOps PAT' 'fail' 'No PAT found in .mcp.json, environment variables (Process/User/Machine), Windows Credential Manager, or SecretManagement.'
            foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
        } else {
            $r.data.patSource = $patInfo.Source
            if ($patInfo.Rejected -and @($patInfo.Rejected).Count -gt 0) {
                $r.data.patRejectedSources = @($patInfo.Rejected)
                $outcome = 'warn'
                if ($patInfo.Validated -eq $false) { $outcome = 'info' }
                Add-SetupCheck $r 'Rejected PAT sources' $outcome (@($patInfo.Rejected) -join ' | ')
            }
            if ($patInfo.Validated -eq $false -and $patInfo.Rejected -and @($patInfo.Rejected).Count -gt 0) {
                foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
            }
            try {
                $who = Test-AzDoPat -OrganizationUrl $orgUrl -Pat $patInfo.Pat -ProxyUrl $ProxyUrl
                $r.data.authenticatedAs = $who
                Add-SetupCheck $r 'Azure DevOps PAT' 'pass' "Found in $($patInfo.Source); authenticated as $who."
                try {
                    [void](Invoke-AzDoApi -Uri "$orgUrl/_apis/distributedtask/pools?`$top=1&api-version=7.1" -Pat $patInfo.Pat -ProxyUrl $ProxyUrl)
                    Add-SetupCheck $r 'PAT scope: Agent Pools (read)' 'pass' 'Agent pools can be listed.'
                } catch {
                    Add-SetupCheck $r 'PAT scope: Agent Pools (read)' 'fail' $_.Exception.Message
                }
            } catch {
                Add-SetupCheck $r 'Azure DevOps PAT' 'fail' "Found in $($patInfo.Source) but rejected: $($_.Exception.Message)"
            }
        }
    }

    # ---- Summary -----------------------------------------------------------------------
    $fails = @($r.checks | Where-Object { $_.outcome -eq 'fail' })
    if ($fails.Count -gt 0) {
        Set-SetupError $r 'PREREQUISITES_FAILED' ("{0} prerequisite check(s) failed: {1}" -f $fails.Count, (($fails | ForEach-Object { $_.name }) -join '; '))
    } else {
        $r.message = 'All blocking prerequisites passed.'
    }
} catch {
    Set-SetupError $r (Get-ErrorCodeFromMessage $_.Exception.Message) $_.Exception.Message
}
Complete-SetupResult $r $RunDir
