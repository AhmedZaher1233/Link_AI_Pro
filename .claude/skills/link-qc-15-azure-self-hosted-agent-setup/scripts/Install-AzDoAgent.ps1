#Requires -Version 5.1
<#
.SYNOPSIS
  Downloads, installs, registers and starts the Azure Pipelines agent as a Windows service on THIS machine.

.DESCRIPTION
  1. Verifies elevation, PAT, target pool and name conflicts (server and local).
  2. Resolves the official agent package for this architecture from the organization's
     package API (falls back to the GitHub release + official CDN), verifies SHA-256.
  3. Extracts to <AgentRoot>\<AgentName> and runs config.cmd unattended with --runAsService.
     The PAT is passed through VSTS_AGENT_INPUT_TOKEN (process env), never on the command line.
  4. Ensures the service is running and set to Automatic.

  Use -DryRun to perform every check and print the plan without changing anything.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Install-AzDoAgent.ps1 -Organization contoso -PoolName Win-SelfHosted -DryRun
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Organization,
    [Parameter(Mandatory)][string]$PoolName,
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9._\-]{0,63}$')][string]$AgentName = $env:COMPUTERNAME,
    [string]$AgentRoot = 'C:\agents',
    [string]$WorkDir = '_work',
    [string]$ServiceAccount = 'NT AUTHORITY\NETWORK SERVICE',
    [string]$ServiceAccountPasswordEnvVar,      # name of an env var holding the password for a user account
    [string]$AgentVersion,                      # pin, e.g. 4.264.2; default = what the org recommends
    [string]$PackagePath,                       # offline: a local vsts-agent-win-*.zip
    [string]$PackageSha256,                     # expected hash for -PackagePath
    [switch]$Replace,                           # replace a server-side agent with the same name
    [switch]$CleanTargetFolder,                 # empty a non-configured, non-empty target folder
    [string]$ProxyUrl,
    [string]$ProxyUser,
    [string]$ProxyPasswordEnvVar,
    [switch]$DryRun,
    [string]$PatEnvVar,
    [string]$McpConfigPath,
    [string]$CredentialTarget,
    [string]$ApiVersion = '7.1',
    [string]$RunDir
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is ~10x slower with the progress bar in PS 5.1
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking
$RunDir = Get-AgentSetupRunDir -RunDir $RunDir
$r = New-SetupResult -Step 'install'
$r.data.dryRun = [bool]$DryRun

$builtinAccounts = @('NT AUTHORITY\NETWORK SERVICE', 'NT AUTHORITY\LOCAL SERVICE', 'NT AUTHORITY\SYSTEM', 'LocalSystem')

function Get-AgentPackageInfo {
    param([string]$OrgUrl, [string]$Pat, [string]$Platform, [string]$Version)
    if ($Version) {
        return [pscustomobject]@{
            version = $Version; source = 'pinned'; hashValue = $null
            downloadUrl = "https://download.agent.dev.azure.com/agent/$Version/vsts-agent-$Platform-$Version.zip"
        }
    }
    try {
        $resp = Invoke-AzDoApi -Uri "$OrgUrl/_apis/distributedtask/packages/agent?platform=$Platform&api-version=$ApiVersion" -Pat $Pat -ProxyUrl $ProxyUrl
        $best = $resp.value |
            Where-Object { $_.platform -eq $Platform -and $_.downloadUrl } |
            Sort-Object -Descending -Property { [Version]('{0}.{1}.{2}' -f $_.version.major, $_.version.minor, $_.version.patch) } |
            Select-Object -First 1
        if ($best) {
            $hash = $null
            if ($best.PSObject.Properties['hashValue']) { $hash = $best.hashValue }
            return [pscustomobject]@{
                version = ('{0}.{1}.{2}' -f $best.version.major, $best.version.minor, $best.version.patch)
                source = 'organization package API'; downloadUrl = $best.downloadUrl; hashValue = $hash
            }
        }
    } catch {
        Write-SetupLog -Level 'WARN' -Message "Package API lookup failed, falling back to GitHub releases: $($_.Exception.Message)"
    }
    $gh = Invoke-RestMethod -Uri 'https://api.github.com/repos/microsoft/azure-pipelines-agent/releases/latest' -UseBasicParsing -Headers @{ 'User-Agent' = 'azure-self-hosted-agent-setup' }
    $v = $gh.tag_name.TrimStart('v')
    $hash = $null
    $pattern = 'vsts-agent-{0}-{1}\.zip\s*\|?\s*<?(?:td>)?\s*([A-Fa-f0-9]{{64}})' -f [Regex]::Escape($Platform), [Regex]::Escape($v)
    if ($gh.body -match $pattern) { $hash = $Matches[1] }
    return [pscustomobject]@{
        version = $v; source = 'GitHub latest release'; hashValue = $hash
        downloadUrl = "https://download.agent.dev.azure.com/agent/$v/vsts-agent-$Platform-$v.zip"
    }
}

function Get-DiagTail {
    param([string]$AgentDir, [int]$Lines = 40)
    $diag = Join-Path $AgentDir '_diag'
    if (-not (Test-Path -LiteralPath $diag)) { return $null }
    $f = Get-ChildItem -LiteralPath $diag -Filter 'Agent_*.log' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $f) { return $null }
    return [ordered]@{ file = $f.FullName; tail = (Protect-Text ((Get-Content -LiteralPath $f.FullName -Tail $Lines) -join "`n")) }
}

try {
    # ---- Preconditions ----------------------------------------------------------------
    $platform = Get-AgentPlatform
    if ($platform -ne 'win-x64' -and $platform -ne 'win-arm64') { throw "UNSUPPORTED_ARCH: Architecture '$platform' is not supported." }
    $r.data.platform = $platform

    $isAdmin = Test-IsAdministrator
    if (-not $isAdmin -and -not $DryRun) {
        [void]$r.nextSteps.Add('Close Claude Code, open Windows Terminal/PowerShell with "Run as administrator", start Claude Code again from there, then re-run the install step.')
        Set-SetupError $r 'NOT_ELEVATED' 'Registering the agent as a Windows service requires administrator rights.' -Status 'needs_user_action'
        Complete-SetupResult $r $RunDir
    }
    Add-SetupCheck $r 'Administrator rights' $(if ($isAdmin) { 'pass' } else { 'warn' }) $(if ($isAdmin) { 'Elevated.' } else { 'Not elevated (allowed only for -DryRun).' })

    $orgUrl = Resolve-OrganizationUrl -Organization $Organization
    $r.data.organizationUrl = $orgUrl
    $patInfo = Resolve-AzDoPat -OrganizationUrl $orgUrl -PatEnvVar $PatEnvVar -CredentialTarget $CredentialTarget -McpConfigPath $McpConfigPath -ProxyUrl $ProxyUrl
    if (-not $patInfo) {
        foreach ($g in (Get-PatNotFoundGuidance -ScriptRoot $PSScriptRoot)) { [void]$r.nextSteps.Add($g) }
        Set-SetupError $r 'PAT_NOT_FOUND' 'No Azure DevOps PAT could be found.' -Status 'needs_user_action'
        Complete-SetupResult $r $RunDir
    }
    $pat = $patInfo.Pat
    $r.data.patSource = $patInfo.Source
    $who = Test-AzDoPat -OrganizationUrl $orgUrl -Pat $pat -ProxyUrl $ProxyUrl
    Add-SetupCheck $r 'PAT' 'pass' "From $($patInfo.Source); authenticated as $who."

    $pool = Get-AzDoPool -OrganizationUrl $orgUrl -Pat $pat -PoolName $PoolName -ApiVersion $ApiVersion -ProxyUrl $ProxyUrl
    if (-not $pool) { throw "POOL_NOT_FOUND: Agent pool '$PoolName' does not exist in $orgUrl. Create it first (New-AzDoAgentPool.ps1) or pick an existing one." }
    if ($pool.isHosted) { throw "POOL_IS_HOSTED: '$PoolName' is Microsoft-hosted; choose a self-hosted pool." }
    $r.data.pool = [ordered]@{ id = $pool.id; name = $pool.name }
    Add-SetupCheck $r 'Target pool' 'pass' "'$PoolName' (id $($pool.id))"

    $serverAgent = Get-AzDoAgentByName -OrganizationUrl $orgUrl -Pat $pat -PoolId $pool.id -AgentName $AgentName -ApiVersion $ApiVersion -ProxyUrl $ProxyUrl
    if ($serverAgent) {
        $detail = "An agent named '$AgentName' already exists in '$PoolName' (id $($serverAgent.id), status $($serverAgent.status), version $($serverAgent.version))."
        if (-not $Replace) {
            [void]$r.nextSteps.Add('Choose a different -AgentName, or confirm with the user that the existing registration may be replaced and re-run with -Replace.')
            Set-SetupError $r 'AGENT_NAME_EXISTS' $detail -Status 'needs_user_action'
            Complete-SetupResult $r $RunDir
        }
        Add-SetupCheck $r 'Agent name' 'warn' "$detail It will be replaced (-Replace)."
    } else {
        Add-SetupCheck $r 'Agent name' 'pass' "'$AgentName' is free in '$PoolName'."
    }

    $agentDir = Join-Path $AgentRoot $AgentName
    $r.data.agentDir = $agentDir
    if (Test-Path -LiteralPath $agentDir) {
        $local = Read-LocalAgentConfig -AgentDir $agentDir
        if ($local) {
            [void]$r.nextSteps.Add("Unregister the existing local agent first with Remove-AzDoAgent.ps1 -AgentDir `"$agentDir`" (after user confirmation), or use a different -AgentName / -AgentRoot.")
            Set-SetupError $r 'LOCAL_AGENT_EXISTS' "$agentDir already contains a configured agent ('$($local.AgentName)' for $($local.ServerUrl))." -Status 'needs_user_action'
            Complete-SetupResult $r $RunDir
        }
        $items = @(Get-ChildItem -LiteralPath $agentDir -Force)
        if ($items.Count -gt 0) {
            if (-not $CleanTargetFolder) {
                [void]$r.nextSteps.Add("Confirm with the user that $agentDir may be emptied, then re-run with -CleanTargetFolder; or choose another -AgentRoot.")
                Set-SetupError $r 'TARGET_NOT_EMPTY' "$agentDir is not empty ($($items.Count) items) but holds no configured agent." -Status 'needs_user_action'
                Complete-SetupResult $r $RunDir
            }
            Add-SetupCheck $r 'Target folder' 'warn' "$agentDir will be emptied (-CleanTargetFolder)."
        }
    }

    $isBuiltin = $builtinAccounts -contains $ServiceAccount
    $svcPassword = $null
    if (-not $isBuiltin) {
        if (-not $ServiceAccountPasswordEnvVar) { throw "INVALID_INPUT: Service account '$ServiceAccount' is not a built-in account; supply -ServiceAccountPasswordEnvVar naming an environment variable that holds its password." }
        $svcPassword = [Environment]::GetEnvironmentVariable($ServiceAccountPasswordEnvVar, 'Process')
        if (-not $svcPassword) { $svcPassword = [Environment]::GetEnvironmentVariable($ServiceAccountPasswordEnvVar, 'User') }
        if (-not $svcPassword) { throw "INVALID_INPUT: Environment variable '$ServiceAccountPasswordEnvVar' is empty." }
    }
    if ($ServiceAccount -in @('NT AUTHORITY\SYSTEM', 'LocalSystem')) {
        Add-SetupCheck $r 'Service account' 'warn' 'LocalSystem gives pipeline jobs full control of this machine. NETWORK SERVICE is the safer default.'
    } else {
        Add-SetupCheck $r 'Service account' 'pass' $ServiceAccount
    }
    $proxyPassword = $null
    if ($ProxyPasswordEnvVar) { $proxyPassword = [Environment]::GetEnvironmentVariable($ProxyPasswordEnvVar, 'Process') }

    # ---- Package resolution -----------------------------------------------------------
    if ($PackagePath) {
        if (-not (Test-Path -LiteralPath $PackagePath)) { throw "INVALID_INPUT: Package not found at $PackagePath." }
        $pkg = [pscustomobject]@{ version = '(local package)'; source = 'local file'; downloadUrl = $PackagePath; hashValue = $PackageSha256 }
    } else {
        $pkg = Get-AgentPackageInfo -OrgUrl $orgUrl -Pat $pat -Platform $platform -Version $AgentVersion
    }
    $r.data.package = [ordered]@{ version = $pkg.version; source = $pkg.source; url = $pkg.downloadUrl; expectedSha256 = $pkg.hashValue }
    Add-SetupCheck $r 'Agent package' 'pass' "v$($pkg.version) from $($pkg.source)"

    $configArgs = @('--unattended', '--url', $orgUrl, '--auth', 'pat', '--pool', $PoolName, '--agent', $AgentName,
                    '--work', $WorkDir, '--runAsService', '--windowsLogonAccount', $ServiceAccount)
    if ($Replace)  { $configArgs += '--replace' }
    if ($ProxyUrl) { $configArgs += @('--proxyurl', $ProxyUrl) }
    if ($ProxyUser) { $configArgs += @('--proxyusername', $ProxyUser) }
    $r.data.configCommand = 'config.cmd ' + ($configArgs -join ' ') + '   (token via VSTS_AGENT_INPUT_TOKEN)'

    if ($DryRun) {
        $r.message = "Dry run complete. Would install agent v$($pkg.version) to $agentDir and register '$AgentName' in pool '$PoolName' as a service running as '$ServiceAccount'."
        Complete-SetupResult $r $RunDir
    }

    # ---- Download, verify, extract -------------------------------------------------
    if ($CleanTargetFolder -and (Test-Path -LiteralPath $agentDir)) {
        Get-ChildItem -LiteralPath $agentDir -Force | Remove-Item -Recurse -Force
    }
    New-Item -ItemType Directory -Path $agentDir -Force | Out-Null

    $zip = $PackagePath
    if (-not $PackagePath) {
        $zip = Join-Path $env:TEMP ("vsts-agent-{0}-{1}.zip" -f $platform, $pkg.version)
        Write-SetupLog "Downloading $($pkg.downloadUrl)"
        $dl = @{ Uri = $pkg.downloadUrl; OutFile = $zip; UseBasicParsing = $true }
        if ($ProxyUrl) { $dl['Proxy'] = $ProxyUrl; $dl['ProxyUseDefaultCredentials'] = $true }
        Invoke-WebRequest @dl
    }
    $actual = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    $r.data.package.actualSha256 = $actual
    if ($pkg.hashValue) {
        if ($actual -ne $pkg.hashValue.ToUpperInvariant()) {
            Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
            throw "HASH_MISMATCH: SHA-256 $actual does not match expected $($pkg.hashValue). The download was discarded."
        }
        Add-SetupCheck $r 'Package integrity' 'pass' "SHA-256 verified ($actual)."
    } else {
        Add-SetupCheck $r 'Package integrity' 'warn' "No published hash available to compare; SHA-256 is $actual. Compare it with the release notes at github.com/microsoft/azure-pipelines-agent/releases."
    }

    Write-SetupLog "Extracting to $agentDir"
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $agentDir)
    Get-ChildItem -LiteralPath $agentDir -Recurse -File | Unblock-File -ErrorAction SilentlyContinue

    $listener = Join-Path $agentDir 'bin\Agent.Listener.exe'
    if (Test-Path -LiteralPath $listener) {
        $s = Get-AuthenticodeSignature -LiteralPath $listener
        if ($s.Status -eq 'Valid' -and $s.SignerCertificate.Subject -match 'Microsoft') {
            Add-SetupCheck $r 'Binary signature' 'pass' "Agent.Listener.exe signed by $($s.SignerCertificate.Subject)"
        } else {
            Add-SetupCheck $r 'Binary signature' 'warn' "Agent.Listener.exe signature status: $($s.Status)"
        }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $agentDir 'config.cmd'))) { throw 'EXTRACT_FAILED: config.cmd not found after extraction.' }

    # ---- Configure --------------------------------------------------------------------
    $env:VSTS_AGENT_INPUT_TOKEN = $pat
    if ($svcPassword)   { Add-RedactionSecret $svcPassword; $env:VSTS_AGENT_INPUT_WINDOWSLOGONPASSWORD = $svcPassword }
    if ($proxyPassword) { Add-RedactionSecret $proxyPassword; $env:VSTS_AGENT_INPUT_PROXYPASSWORD = $proxyPassword }
    $exit = $null
    Push-Location -LiteralPath $agentDir
    try {
        Write-SetupLog "Running config.cmd (unattended)"
        & (Join-Path $agentDir 'config.cmd') @configArgs 2>&1 | ForEach-Object { Write-SetupLog -Message ("config: " + [string]$_) }
        $exit = $LASTEXITCODE
    } finally {
        Pop-Location
        Remove-Item Env:\VSTS_AGENT_INPUT_TOKEN -ErrorAction SilentlyContinue
        Remove-Item Env:\VSTS_AGENT_INPUT_WINDOWSLOGONPASSWORD -ErrorAction SilentlyContinue
        Remove-Item Env:\VSTS_AGENT_INPUT_PROXYPASSWORD -ErrorAction SilentlyContinue
        $svcPassword = $null; $proxyPassword = $null
    }
    $r.data.configExitCode = $exit
    if ($exit -ne 0) {
        $r.data.diagnostics = Get-DiagTail -AgentDir $agentDir
        [void]$r.nextSteps.Add('Run Get-AzDoAgentDiagnostics.ps1 against the agent folder and consult references/troubleshooting.md.')
        throw "CONFIG_FAILED: config.cmd exited with code $exit. See setup.log and the _diag folder."
    }
    Add-SetupCheck $r 'Agent registration' 'pass' "config.cmd completed for '$AgentName'."

    # ---- Service ----------------------------------------------------------------------
    $local = Read-LocalAgentConfig -AgentDir $agentDir
    $svcName = $null
    if ($local) { $svcName = $local.ServiceName; $r.data.agentId = $local.AgentId }
    if (-not $svcName) {
        $svcName = @(Get-CimInstance Win32_Service | Where-Object { $_.PathName -like "*$agentDir*" } | Select-Object -ExpandProperty Name)[0]
    }
    if (-not $svcName) { throw 'SERVICE_NOT_FOUND: Registration succeeded but no Windows service was created.' }
    $r.data.serviceName = $svcName
    $svc = Get-Service -Name $svcName
    if ($svc.StartType -ne 'Automatic') { Set-Service -Name $svcName -StartupType Automatic }
    if ($svc.Status -ne 'Running') {
        Start-Service -Name $svcName
        $svc.WaitForStatus('Running', [TimeSpan]::FromSeconds(60))
    }
    $svc.Refresh()
    Add-SetupCheck $r 'Windows service' 'pass' "$svcName is $($svc.Status) (startup: $((Get-Service -Name $svcName).StartType))."

    # Clean up the downloaded archive (keep user-supplied offline packages).
    if (-not $PackagePath) { Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue }

    $r.message = "Agent '$AgentName' installed in $agentDir, registered in pool '$PoolName', service '$svcName' running."
} catch {
    $code = Get-ErrorCodeFromMessage $_.Exception.Message
    Set-SetupError $r $code $_.Exception.Message
}
Complete-SetupResult $r $RunDir
