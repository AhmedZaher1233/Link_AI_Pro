#Requires -Version 5.1
<#
.SYNOPSIS
  Shared helpers for the link-qc-15-setup-azure-devops-self-hosted-agent skill.

.DESCRIPTION
  Compatible with Windows PowerShell 5.1 and PowerShell 7+.
  - Structured JSON results (the last thing every script writes to stdout).
  - Logging with PAT redaction.
  - Secure PAT resolution (MCP config .mcp.json -> env vars (Process/User/Machine) ->
    Windows Credential Manager -> SecretManagement), each candidate validated and skipped if rejected.
  - Azure DevOps REST helper that detects the "203 + HTML sign-in page" failure mode.

  The PAT is never written to stdout, logs, result files, or command lines.
#>

Set-StrictMode -Version 2.0

# --------------------------------------------------------------------------------------
# Constants
# --------------------------------------------------------------------------------------
$script:DefaultCredentialTarget = 'AzDoAgentSetup'
# AZURE_DEVOPS_PAT (raw) and AZURE_DEVOPS_PAT_B64 (base64 of ":" + PAT) are the two variables the Link QC suite's
# set-azure-devops-pat script stores; they are tried first.
$script:DefaultPatEnvVars       = @('AZURE_DEVOPS_PAT', 'AZURE_DEVOPS_PAT_B64', 'AZDO_PAT', 'AZURE_DEVOPS_EXT_PAT', 'PERSONAL_ACCESS_TOKEN')
# MCP entries that never carry a PAT of their own.
$script:McpServersToSkip        = @('azure-devops-attachments')
# Keys looked up in the "env" block of an Azure DevOps MCP server entry.
$script:McpPatEnvKeys           = @('PERSONAL_ACCESS_TOKEN', 'AZURE_DEVOPS_PAT', 'AZURE_DEVOPS_EXT_PAT', 'AZDO_PAT', 'ADO_PAT', 'AZURE_DEVOPS_TOKEN')
$script:McpConfigFileNames      = @('.mcp.json', 'mcp.json', '.vscode\mcp.json', '.cursor\mcp.json')
$script:SecretsToRedact         = New-Object System.Collections.Generic.List[string]
$script:LogFile                 = $null

# TLS 1.2 is required by dev.azure.com and the agent CDN; PS 5.1 may default to TLS 1.0.
try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
} catch { }

# --------------------------------------------------------------------------------------
# Run directory, logging and results
# --------------------------------------------------------------------------------------
function Get-AgentSetupRunDir {
    param([string]$RunDir)
    if ([string]::IsNullOrWhiteSpace($RunDir)) {
        $base = $env:LOCALAPPDATA
        if ([string]::IsNullOrWhiteSpace($base)) { $base = $env:TEMP }
        $RunDir = Join-Path $base 'AzureSelfHostedAgentSetup\run'
    }
    if (-not (Test-Path -LiteralPath $RunDir)) {
        New-Item -ItemType Directory -Path $RunDir -Force | Out-Null
    }
    $script:LogFile = Join-Path $RunDir 'setup.log'
    return (Resolve-Path -LiteralPath $RunDir).Path
}

function Protect-Text {
    param([AllowNull()][string]$Text)
    if ($null -eq $Text) { return $null }
    $out = $Text
    foreach ($s in $script:SecretsToRedact) {
        if (-not [string]::IsNullOrEmpty($s) -and $s.Length -ge 8) {
            $out = $out.Replace($s, '***REDACTED***')
        }
    }
    return $out
}

function Add-RedactionSecret {
    param([AllowNull()][string]$Secret)
    if (-not [string]::IsNullOrEmpty($Secret)) { $script:SecretsToRedact.Add($Secret) }
}

function Write-SetupLog {
    param(
        [Parameter(Mandatory)][string]$Message,
        [ValidateSet('INFO', 'WARN', 'ERROR', 'DEBUG')][string]$Level = 'INFO'
    )
    $line = '{0} [{1}] {2}' -f (Get-Date -Format 'yyyy-MM-ddTHH:mm:ss'), $Level, (Protect-Text $Message)
    # Progress goes to stderr so stdout stays clean for the JSON result.
    [Console]::Error.WriteLine($line)
    if ($script:LogFile) {
        try { Add-Content -LiteralPath $script:LogFile -Value $line -Encoding UTF8 } catch { }
    }
}

function New-SetupResult {
    param([Parameter(Mandatory)][string]$Step)
    return [ordered]@{
        step      = $Step
        status    = 'ok'          # ok | warning | error | needs_user_action
        errorCode = $null
        message   = $null
        timestamp = (Get-Date).ToString('o')
        computer  = $env:COMPUTERNAME
        checks    = New-Object System.Collections.ArrayList
        data      = [ordered]@{}
        nextSteps = New-Object System.Collections.ArrayList
    }
}

function Add-SetupCheck {
    param(
        [Parameter(Mandatory)]$Result,
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][ValidateSet('pass', 'warn', 'fail', 'info', 'skip')][string]$Outcome,
        [string]$Detail = ''
    )
    [void]$Result.checks.Add([ordered]@{ name = $Name; outcome = $Outcome; detail = (Protect-Text $Detail) })
    $lvl = 'INFO'
    if ($Outcome -eq 'warn') { $lvl = 'WARN' }
    if ($Outcome -eq 'fail') { $lvl = 'ERROR' }
    Write-SetupLog -Level $lvl -Message ("[{0}] {1} {2}" -f $Outcome.ToUpper(), $Name, $Detail)
}

function Set-SetupError {
    param(
        [Parameter(Mandatory)]$Result,
        [Parameter(Mandatory)][string]$Code,
        [Parameter(Mandatory)][string]$Message,
        [ValidateSet('error', 'needs_user_action')][string]$Status = 'error'
    )
    $Result.status    = $Status
    $Result.errorCode = $Code
    $Result.message   = (Protect-Text $Message)
    Write-SetupLog -Level 'ERROR' -Message ("{0}: {1}" -f $Code, $Message)
}

function Complete-SetupResult {
    <#
      Writes the result as JSON to <RunDir>\<step>.json and to stdout, then exits.
      Exit codes: 0 ok/warning, 1 error, 2 needs_user_action.
    #>
    param(
        [Parameter(Mandatory)]$Result,
        [Parameter(Mandatory)][string]$RunDir
    )
    if ($Result.status -eq 'ok') {
        foreach ($c in $Result.checks) { if ($c.outcome -eq 'warn') { $Result.status = 'warning'; break } }
    }
    $json = Protect-Text ($Result | ConvertTo-Json -Depth 8)
    $file = Join-Path $RunDir ('{0}.json' -f $Result.step)
    try { Set-Content -LiteralPath $file -Value $json -Encoding UTF8 } catch { }
    Write-Output $json
    $code = 0
    if ($Result.status -eq 'error') { $code = 1 }
    if ($Result.status -eq 'needs_user_action') { $code = 2 }
    exit $code
}

# --------------------------------------------------------------------------------------
# Environment helpers
# --------------------------------------------------------------------------------------
function Test-IsAdministrator {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    $p  = New-Object Security.Principal.WindowsPrincipal($id)
    return $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Get-AgentPlatform {
    # Prefer the OS architecture over the process architecture (32-bit PowerShell on x64 Windows).
    $arch = $env:PROCESSOR_ARCHITEW6432
    if ([string]::IsNullOrWhiteSpace($arch)) { $arch = $env:PROCESSOR_ARCHITECTURE }
    switch ($arch.ToUpperInvariant()) {
        'AMD64' { return 'win-x64' }
        'ARM64' { return 'win-arm64' }
        'X86'   { return 'win-x86' }
        default { return $null }
    }
}

function Resolve-OrganizationUrl {
    <# Accepts 'contoso', 'https://dev.azure.com/contoso', 'https://contoso.visualstudio.com',
       or an Azure DevOps Server collection URL. Returns a URL without a trailing slash. #>
    param([Parameter(Mandatory)][string]$Organization)
    $o = $Organization.Trim()
    if ($o -notmatch '^https?://') {
        if ($o -match '^[A-Za-z0-9][A-Za-z0-9\-]*$') { $o = "https://dev.azure.com/$o" }
        else { throw "Cannot interpret '$Organization' as an Azure DevOps organization name or URL." }
    }
    return $o.TrimEnd('/')
}

# --------------------------------------------------------------------------------------
# Windows Credential Manager (generic credentials) via P/Invoke - no extra modules needed
# --------------------------------------------------------------------------------------
function Initialize-CredManType {
    if ('AzDoAgentSetup.CredMan' -as [type]) { return }
    $src = @'
using System;
using System.Runtime.InteropServices;
namespace AzDoAgentSetup {
  public static class CredMan {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct CREDENTIAL {
      public int Flags; public int Type; public string TargetName; public string Comment;
      public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
      public int CredentialBlobSize; public IntPtr CredentialBlob; public int Persist;
      public int AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName;
    }
    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CredRead(string target, int type, int flags, out IntPtr cred);
    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CredWrite(ref CREDENTIAL cred, int flags);
    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CredDelete(string target, int type, int flags);
    [DllImport("advapi32.dll")]
    private static extern void CredFree(IntPtr cred);
    private const int CRED_TYPE_GENERIC = 1;
    private const int CRED_PERSIST_LOCAL_MACHINE = 2;

    public static string Read(string target) {
      IntPtr p;
      if (!CredRead(target, CRED_TYPE_GENERIC, 0, out p)) return null;
      try {
        CREDENTIAL c = (CREDENTIAL)Marshal.PtrToStructure(p, typeof(CREDENTIAL));
        if (c.CredentialBlobSize == 0 || c.CredentialBlob == IntPtr.Zero) return null;
        return Marshal.PtrToStringUni(c.CredentialBlob, c.CredentialBlobSize / 2);
      } finally { CredFree(p); }
    }
    public static void Write(string target, string user, string secret) {
      byte[] bytes = System.Text.Encoding.Unicode.GetBytes(secret);
      CREDENTIAL c = new CREDENTIAL();
      c.Type = CRED_TYPE_GENERIC; c.TargetName = target; c.UserName = user;
      c.Persist = CRED_PERSIST_LOCAL_MACHINE; c.CredentialBlobSize = bytes.Length;
      c.CredentialBlob = Marshal.AllocCoTaskMem(bytes.Length);
      try {
        Marshal.Copy(bytes, 0, c.CredentialBlob, bytes.Length);
        if (!CredWrite(ref c, 0)) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      } finally { Marshal.FreeCoTaskMem(c.CredentialBlob); }
    }
    public static bool Delete(string target) { return CredDelete(target, CRED_TYPE_GENERIC, 0); }
  }
}
'@
    Add-Type -TypeDefinition $src -Language CSharp
}

function Get-CredentialTargets {
    param([string]$OrganizationUrl, [string]$CredentialTarget)
    $targets = New-Object System.Collections.Generic.List[string]
    if (-not [string]::IsNullOrWhiteSpace($CredentialTarget)) { $targets.Add($CredentialTarget) }
    if (-not [string]::IsNullOrWhiteSpace($OrganizationUrl)) {
        $u = [Uri]$OrganizationUrl
        $targets.Add(('{0}:{1}{2}' -f $script:DefaultCredentialTarget, $u.Host, $u.AbsolutePath.TrimEnd('/')))
    }
    $targets.Add($script:DefaultCredentialTarget)
    return $targets
}

# --------------------------------------------------------------------------------------
# PAT resolution
# --------------------------------------------------------------------------------------
function Find-McpConfigFiles {
    <#
      Returns the MCP configuration files to inspect, most specific first:
        1. -McpConfigPath (explicit file), then the AZDO_MCP_CONFIG environment variable.
        2. .mcp.json / mcp.json / .vscode\mcp.json / .cursor\mcp.json in the current
           directory and each parent directory.
        3. The same names in the folders above this skill (the project that contains it).
    #>
    param([string]$McpConfigPath)
    $files = New-Object System.Collections.Generic.List[string]
    $add = {
        param([string]$p)
        if ([string]::IsNullOrWhiteSpace($p)) { return }
        if (Test-Path -LiteralPath $p -PathType Leaf) {
            $full = (Resolve-Path -LiteralPath $p).ProviderPath
            if (-not $files.Contains($full)) { $files.Add($full) }
        }
    }
    & $add $McpConfigPath
    & $add ([Environment]::GetEnvironmentVariable('AZDO_MCP_CONFIG', 'Process'))
    & $add ([Environment]::GetEnvironmentVariable('AZDO_MCP_CONFIG', 'User'))

    $starts = New-Object System.Collections.Generic.List[string]
    try { $starts.Add((Get-Location).ProviderPath) } catch { }
    if ($PSScriptRoot) { $starts.Add($PSScriptRoot) }
    foreach ($start in $starts) {
        $d = $start
        while (-not [string]::IsNullOrWhiteSpace($d)) {
            foreach ($name in $script:McpConfigFileNames) { & $add (Join-Path $d $name) }
            $parent = Split-Path -Path $d -Parent
            if ($parent -eq $d) { break }
            $d = $parent
        }
    }
    return ,$files
}

function ConvertFrom-EncodedPat {
    <#
      The Link QC suite stores the PAT twice: raw (AZURE_DEVOPS_PAT) and as base64(":" + PAT)
      (AZURE_DEVOPS_PAT_B64 - the form the cloud MCP server reads as PERSONAL_ACCESS_TOKEN).
      Returns the PAT behind the encoded form; any other value is returned unchanged (trimmed).
      Encoded = valid base64 that decodes to printable ASCII starting with ":" and at least one more character.
    #>
    param([string]$Value)
    if ([string]::IsNullOrWhiteSpace($Value)) { return $Value }
    $v = $Value.Trim()
    if (($v.Length % 4) -ne 0 -or $v -cnotmatch '^[A-Za-z0-9+/]+={0,2}$') { return $v }
    try {
        $dec = [System.Text.Encoding]::GetEncoding(28591).GetString([System.Convert]::FromBase64String($v))
    } catch {
        return $v
    }
    if ($dec.Length -gt 1 -and $dec.StartsWith(':') -and $dec -cmatch '^[\x21-\x7e]+$') { return $dec.Substring(1) }
    return $v
}

function Get-McpPatCandidates {
    <#
      Reads Azure DevOps PATs from the env blocks of MCP server entries
      ("mcpServers" in .mcp.json, "servers" in VS Code mcp.json) whose name, command
      or args refer to Azure DevOps. ${NAME}, ${NAME:-default} and ${env:NAME} references
      are resolved from the environment (Process/User/Machine); other placeholders
      (e.g. VS Code ${input:...}) are skipped.
      Returns a list of @{ Pat; Source }. Values are registered for redaction.
    #>
    param([string]$McpConfigPath)
    $out = New-Object System.Collections.Generic.List[object]
    foreach ($file in (Find-McpConfigFiles -McpConfigPath $McpConfigPath)) {
        try {
            # Drop whole-line // comments (VS Code mcp.json is JSONC) before parsing.
            $lines = Get-Content -LiteralPath $file -ErrorAction Stop | Where-Object { $_ -notmatch '^\s*//' }
            $json = ($lines -join "`n") | ConvertFrom-Json -ErrorAction Stop
        } catch {
            Write-SetupLog -Level 'WARN' -Message "Could not parse MCP config $file`: $($_.Exception.Message)"
            continue
        }
        if ($null -eq $json) { continue }
        $servers = $null
        foreach ($prop in @('mcpServers', 'servers')) {
            if ($json.PSObject.Properties[$prop]) { $servers = $json.$prop; break }
        }
        if ($null -eq $servers) { continue }

        foreach ($s in $servers.PSObject.Properties) {
            $cfg = $s.Value
            if ($script:McpServersToSkip -contains $s.Name) { continue }
            if ($null -eq $cfg -or -not $cfg.PSObject.Properties['env'] -or $null -eq $cfg.env) { continue }
            $text = $s.Name
            if ($cfg.PSObject.Properties['command']) { $text += ' ' + [string]$cfg.command }
            if ($cfg.PSObject.Properties['args'])    { $text += ' ' + (@($cfg.args) -join ' ') }
            if ($text -notmatch '(?i)azure[-_ ]?devops|\bado\b|azdo') { continue }

            foreach ($key in $script:McpPatEnvKeys) {
                if (-not $cfg.env.PSObject.Properties[$key]) { continue }
                $v = [string]$cfg.env.$key
                if ([string]::IsNullOrWhiteSpace($v)) { continue }
                $v = $v.Trim()
                $refSource = ''
                # ${VAR} / ${VAR:-default} (Claude Code .mcp.json) and ${env:VAR} (VS Code mcp.json).
                if ($v -match '^\$\{(?:env:)?([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}$') {
                    $ref = $Matches[1]; $default = $Matches[2]; $v = $null
                    foreach ($scope in @('Process', 'User', 'Machine')) {
                        $e = [Environment]::GetEnvironmentVariable($ref, $scope)
                        if (-not [string]::IsNullOrWhiteSpace($e)) { $v = $e.Trim(); $refSource = " -> `${$ref} ($scope)"; break }
                    }
                    if (-not $v -and -not [string]::IsNullOrWhiteSpace($default)) { $v = $default.Trim(); $refSource = ' -> default' }
                    if (-not $v) {
                        Write-SetupLog -Level 'DEBUG' -Message "$key in $file ($($s.Name)) references `${$ref}, which is not set."
                        continue
                    }
                } elseif ($v -match '\$\{') {
                    Write-SetupLog -Level 'DEBUG' -Message "Skipping placeholder value for $key in $file ($($s.Name))."
                    continue
                }
                $script:SecretsToRedact.Add($v)
                $out.Add(@{ Pat = $v; Source = "McpConfig:$file ($($s.Name).env.$key$refSource)" })
            }
        }
    }
    return ,$out
}

function Resolve-AzDoPat {
    <#
      Returns @{ Pat; Source; Validated; AuthenticatedAs; Rejected } or $null.

      Order:
        1. MCP config (.mcp.json etc., see Find-McpConfigFiles) - Azure DevOps server env block.
        2. Environment variables: -PatEnvVar, then AZURE_DEVOPS_PAT, AZURE_DEVOPS_PAT_B64 (the Link QC suite's),
           AZDO_PAT, AZURE_DEVOPS_EXT_PAT, PERSONAL_ACCESS_TOKEN - each at Process, User and Machine (system) scope.
        3. Windows Credential Manager.
        4. Microsoft.PowerShell.SecretManagement.

      When -OrganizationUrl is given (and -SkipValidation is not), each candidate is validated
      against the organization; a candidate rejected with AUTH_FAILED (invalid, expired, revoked,
      other organization) is skipped and the next source is tried. If validation cannot be
      performed (network error), the candidate is returned unvalidated so the caller surfaces
      that error. If every candidate is rejected, the first one is returned with Validated=$false
      and the list of rejections, so the caller reports AUTH_FAILED as before.
      Every PAT is registered for redaction as soon as it is read. A candidate in the suite's encoded
      form (base64 of ":" + PAT) is decoded first, so it is never sent encoded twice.
    #>
    param(
        [string]$OrganizationUrl,
        [string]$PatEnvVar,
        [string]$CredentialTarget,
        [string]$SecretName = 'AzDoAgentSetupPat',
        [string]$McpConfigPath,
        [string]$ProxyUrl,
        [switch]$SkipValidation
    )
    $rejected = New-Object System.Collections.Generic.List[string]
    $seen     = New-Object System.Collections.Generic.HashSet[string]
    $state    = @{ First = $null }

    # Returns the result hashtable when the candidate should be used, $null to keep looking.
    function Test-Candidate([string]$Pat, [string]$Source) {
        $script:SecretsToRedact.Add($Pat)
        $Pat = ConvertFrom-EncodedPat $Pat
        $script:SecretsToRedact.Add($Pat)
        if (-not $seen.Add($Pat)) {
            Write-SetupLog -Level 'DEBUG' -Message "PAT from $Source is identical to one already tried; skipped."
            return $null
        }
        $res = @{ Pat = $Pat; Source = $Source; Validated = $null; AuthenticatedAs = $null; Rejected = @() }
        if ($SkipValidation -or [string]::IsNullOrWhiteSpace($OrganizationUrl)) { return $res }
        try {
            $res.AuthenticatedAs = Test-AzDoPat -OrganizationUrl $OrganizationUrl -Pat $Pat -ProxyUrl $ProxyUrl
            $res.Validated = $true
            Write-SetupLog -Level 'INFO' -Message "Using PAT from $Source (authenticated as $($res.AuthenticatedAs))."
            return $res
        } catch {
            $msg  = Protect-Text $_.Exception.Message
            $code = Get-ErrorCodeFromMessage $msg
            if ($code -eq 'AUTH_FAILED') {
                $rejected.Add("$Source - $msg")
                Write-SetupLog -Level 'WARN' -Message "PAT from $Source was rejected; trying the next source. $msg"
                if ($null -eq $state.First) { $res.Validated = $false; $state.First = $res }
                return $null
            }
            Write-SetupLog -Level 'WARN' -Message "Could not validate PAT from $Source ($code); using it unvalidated. $msg"
            $res.Validated = $false
            return $res
        }
    }
    function Complete-Result($res) {
        if ($res) { $res.Rejected = @($rejected) }
        return $res
    }

    # 1. MCP configuration
    foreach ($c in (Get-McpPatCandidates -McpConfigPath $McpConfigPath)) {
        $r = Test-Candidate $c.Pat $c.Source
        if ($r) { return (Complete-Result $r) }
    }

    # 2. Environment variables (Process, User, Machine/system)
    $names = New-Object System.Collections.Generic.List[string]
    if (-not [string]::IsNullOrWhiteSpace($PatEnvVar)) { $names.Add($PatEnvVar) }
    foreach ($n in $script:DefaultPatEnvVars) { if (-not $names.Contains($n)) { $names.Add($n) } }
    foreach ($n in $names) {
        foreach ($scope in @('Process', 'User', 'Machine')) {
            $v = [Environment]::GetEnvironmentVariable($n, $scope)
            if (-not [string]::IsNullOrWhiteSpace($v)) {
                $r = Test-Candidate $v.Trim() "EnvironmentVariable:$n ($scope)"
                if ($r) { return (Complete-Result $r) }
            }
        }
    }

    # 3. Windows Credential Manager
    try {
        Initialize-CredManType
        foreach ($t in (Get-CredentialTargets -OrganizationUrl $OrganizationUrl -CredentialTarget $CredentialTarget)) {
            $v = [AzDoAgentSetup.CredMan]::Read($t)
            if (-not [string]::IsNullOrWhiteSpace($v)) {
                $r = Test-Candidate $v.Trim() "WindowsCredentialManager:$t"
                if ($r) { return (Complete-Result $r) }
            }
        }
    } catch {
        Write-SetupLog -Level 'WARN' -Message "Credential Manager lookup failed: $($_.Exception.Message)"
    }

    # 4. SecretManagement
    if (Get-Command -Name Get-Secret -ErrorAction SilentlyContinue) {
        try {
            $v = Get-Secret -Name $SecretName -AsPlainText -ErrorAction Stop
            if (-not [string]::IsNullOrWhiteSpace($v)) {
                $r = Test-Candidate $v.Trim() "SecretManagement:$SecretName"
                if ($r) { return (Complete-Result $r) }
            }
        } catch {
            Write-SetupLog -Level 'DEBUG' -Message "SecretManagement lookup skipped: $($_.Exception.Message)"
        }
    }

    # Nothing valid: hand back the first rejected PAT so the caller reports AUTH_FAILED.
    return (Complete-Result $state.First)
}

function Get-PatNotFoundGuidance {
    param([string]$ScriptRoot)
    $helper = Join-Path $ScriptRoot 'Set-AzDoPat.ps1'
    # The Link QC suite's own script (skill 0), a sibling skill folder when the suite is installed.
    $suite  = $null
    try {
        $skillsDir = Split-Path -Parent (Split-Path -Parent $ScriptRoot)
        # A project copy keeps the suite prefix; the plugin ships the folder without it.
        # The last two names are the folder before the 2026-12-23 renumbering (a project not synced since).
        foreach ($folder in @('link-qc-0-setup-qa-project-foundation', '0-setup-qa-project-foundation', 'link-qc-1-setup-qa-project-foundation', '1-setup-qa-project-foundation')) {
            $candidate = Join-Path $skillsDir (Join-Path $folder 'scripts\set-azure-devops-pat.ps1')
            if (Test-Path -LiteralPath $candidate -PathType Leaf) { $suite = $candidate; break }
        }
    } catch { }
    $lines = New-Object System.Collections.Generic.List[string]
    $lines.Add('No valid Azure DevOps PAT was found (checked .mcp.json, environment variables, Credential Manager, SecretManagement). Do NOT paste the PAT into the chat.')
    if ($suite) {
        $lines.Add("Store it yourself in a separate PowerShell window with the suite's script (one hidden prompt saves AZURE_DEVOPS_PAT_B64 and AZURE_DEVOPS_PAT for every Link QC skill):  powershell -NoProfile -ExecutionPolicy Bypass -File `"$suite`"")
        $lines.Add("Or, for this skill only (Windows Credential Manager):  powershell -NoProfile -ExecutionPolicy Bypass -File `"$helper`" -Organization <org>")
    } else {
        $lines.Add("Store it yourself in a separate PowerShell window:  powershell -NoProfile -ExecutionPolicy Bypass -File `"$helper`" -Organization <org>")
        $lines.Add('Or set a user-level environment variable AZURE_DEVOPS_PAT yourself (System Properties > Environment Variables).')
    }
    $lines.Add('These scripts read user-level variables directly, so nothing has to be restarted for them; the Azure DevOps MCP server sees a new variable only after VS Code is fully quit and relaunched.')
    $lines.Add('Required PAT scope: Agent Pools (Read & manage). Add Build (Read & execute) only if you want the optional smoke test.')
    return @($lines)
}

# --------------------------------------------------------------------------------------
# REST
# --------------------------------------------------------------------------------------
function Invoke-AzDoApi {
    <#
      Calls an Azure DevOps REST endpoint with PAT basic auth.
      Throws a terminating error with a classified code in the message:
        AUTH_FAILED (401 / 203 HTML sign-in page), FORBIDDEN (403), NOT_FOUND (404),
        CONFLICT (409), NETWORK (DNS/TLS/proxy), HTTP_<code>.
    #>
    param(
        [Parameter(Mandatory)][string]$Uri,
        [Parameter(Mandatory)][string]$Pat,
        [ValidateSet('GET', 'POST', 'PATCH', 'PUT', 'DELETE')][string]$Method = 'GET',
        $Body,
        [string]$ProxyUrl
    )
    $auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$Pat"))
    $headers = @{ Authorization = "Basic $auth"; Accept = 'application/json' }
    $params = @{
        Uri = $Uri; Method = $Method; Headers = $headers; UseBasicParsing = $true
        MaximumRedirection = 0; ErrorAction = 'Stop'
    }
    if ($ProxyUrl) { $params['Proxy'] = $ProxyUrl; $params['ProxyUseDefaultCredentials'] = $true }
    if ($null -ne $Body) {
        $params['ContentType'] = 'application/json'
        if ($Body -is [string]) { $params['Body'] = $Body } else { $params['Body'] = ($Body | ConvertTo-Json -Depth 8) }
    }
    try {
        $resp = Invoke-WebRequest @params
    } catch {
        # Capture now: in PS 5.1 an inner try/catch below overwrites $_.
        $err = $_
        $status = $null
        try { $status = [int]$err.Exception.Response.StatusCode } catch { }
        $detail = $err.Exception.Message
        try {
            if ($err.ErrorDetails -and $err.ErrorDetails.Message) { $detail = $err.ErrorDetails.Message }
        } catch { }
        $detail = Protect-Text $detail
        # PS 5.1 throws "maximum redirection count has been exceeded" (no response object)
        # when Azure DevOps redirects an invalid PAT to the sign-in page.
        # The text may sit in ErrorDetails while Exception.Message is a generic InvalidOperation.
        if ((-not $status) -and ("$($err.Exception.Message) $detail" -match '(?i)redirect')) { $status = 302 }
        if ($status -eq 0) { $status = $null }
        switch ($status) {
            401     { throw "AUTH_FAILED: 401 Unauthorized calling $Uri. The PAT is invalid, expired, or revoked." }
            302     { throw "AUTH_FAILED: Redirected to sign-in calling $Uri. The PAT is invalid or the organization URL is wrong." }
            403     { throw "FORBIDDEN: 403 calling $Uri. The PAT lacks the required scope or the user lacks permission. $detail" }
            404     { throw "NOT_FOUND: 404 calling $Uri. $detail" }
            409     { throw "CONFLICT: 409 calling $Uri. $detail" }
            $null   { throw "NETWORK: Could not reach $Uri. Check DNS, proxy, firewall and TLS. $detail" }
            default { throw "HTTP_$($status): calling $Uri. $detail" }
        }
    }
    # PS 5.1 returns 3xx without throwing when MaximumRedirection is 0.
    if ([int]$resp.StatusCode -ge 300 -and [int]$resp.StatusCode -lt 400) {
        throw "AUTH_FAILED: Redirected (HTTP $($resp.StatusCode)) calling $Uri. The PAT is invalid or the organization URL is wrong."
    }
    # Azure DevOps answers an invalid PAT with 203 Non-Authoritative + the HTML sign-in page.
    $ctype = ''
    try { $ctype = [string]$resp.Headers['Content-Type'] } catch { }
    if ($resp.StatusCode -eq 203 -or ($ctype -and $ctype -notmatch 'json')) {
        throw "AUTH_FAILED: Azure DevOps returned a sign-in page (HTTP $($resp.StatusCode)) for $Uri. The PAT is invalid, expired, or for a different organization."
    }
    if ([string]::IsNullOrWhiteSpace($resp.Content)) { return $null }
    return ($resp.Content | ConvertFrom-Json)
}

function Get-ErrorCodeFromMessage {
    param([string]$Message, [string]$Default = 'UNEXPECTED')
    if ($Message -match '^([A-Z_0-9]+):') { return $Matches[1] }
    return $Default
}

function Test-AzDoPat {
    <# Validates the PAT and returns the authenticated identity's display name. #>
    param([Parameter(Mandatory)][string]$OrganizationUrl, [Parameter(Mandatory)][string]$Pat, [string]$ProxyUrl)
    $cd = Invoke-AzDoApi -Uri "$OrganizationUrl/_apis/connectionData" -Pat $Pat -ProxyUrl $ProxyUrl
    $name = $null
    try { $name = $cd.authenticatedUser.providerDisplayName } catch { }
    if (-not $name) { try { $name = $cd.authenticatedUser.customDisplayName } catch { } }
    if (-not $name -or $name -eq 'Anonymous') {
        throw 'AUTH_FAILED: connectionData returned an anonymous identity. The PAT was not accepted.'
    }
    return $name
}

function Get-AzDoPool {
    param([string]$OrganizationUrl, [string]$Pat, [string]$PoolName, [string]$ApiVersion = '7.1', [string]$ProxyUrl)
    $enc = [Uri]::EscapeDataString($PoolName)
    $r = Invoke-AzDoApi -Uri "$OrganizationUrl/_apis/distributedtask/pools?poolName=$enc&api-version=$ApiVersion" -Pat $Pat -ProxyUrl $ProxyUrl
    if ($r -and $r.count -gt 0) {
        foreach ($p in $r.value) { if ($p.name -eq $PoolName) { return $p } }
    }
    return $null
}

function Get-AzDoAgentByName {
    param([string]$OrganizationUrl, [string]$Pat, [int]$PoolId, [string]$AgentName, [string]$ApiVersion = '7.1', [string]$ProxyUrl)
    $enc = [Uri]::EscapeDataString($AgentName)
    $r = Invoke-AzDoApi -Uri "$OrganizationUrl/_apis/distributedtask/pools/$PoolId/agents?agentName=$enc&includeAssignedRequest=true&api-version=$ApiVersion" -Pat $Pat -ProxyUrl $ProxyUrl
    if ($r -and $r.count -gt 0) {
        foreach ($a in $r.value) { if ($a.name -eq $AgentName) { return $a } }
    }
    return $null
}

function Read-LocalAgentConfig {
    <# Reads the .agent and .service files written by config.cmd. Returns $null if not configured. #>
    param([Parameter(Mandatory)][string]$AgentDir)
    $agentFile = Join-Path $AgentDir '.agent'
    if (-not (Test-Path -LiteralPath $agentFile)) { return $null }
    $cfg = Get-Content -LiteralPath $agentFile -Raw | ConvertFrom-Json
    $svc = $null
    $svcFile = Join-Path $AgentDir '.service'
    if (Test-Path -LiteralPath $svcFile) { $svc = (Get-Content -LiteralPath $svcFile -Raw).Trim() }
    return [pscustomobject]@{
        AgentId     = $cfg.agentId
        AgentName   = $cfg.agentName
        PoolId      = $cfg.poolId
        PoolName    = $(if ($cfg.PSObject.Properties['poolName']) { $cfg.poolName } else { $null })
        ServerUrl   = $cfg.serverUrl
        WorkFolder  = $cfg.workFolder
        ServiceName = $svc
    }
}

Export-ModuleMember -Function *
