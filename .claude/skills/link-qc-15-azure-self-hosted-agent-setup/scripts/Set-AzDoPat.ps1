#Requires -Version 5.1
<#
.SYNOPSIS
  Stores (or removes) an Azure DevOps PAT in Windows Credential Manager for the agent-setup skill.

.DESCRIPTION
  RUN THIS YOURSELF in an interactive PowerShell window - not through Claude.
  The PAT is read with a masked prompt, validated against the organization, and saved as a
  generic credential named "AzDoAgentSetup:<host><path>" (e.g. AzDoAgentSetup:dev.azure.com/contoso).
  The other skill scripts read it from there, so the PAT never appears in the chat.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Set-AzDoPat.ps1 -Organization contoso

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Set-AzDoPat.ps1 -Organization contoso -Remove
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Organization,
    [switch]$Remove,
    [switch]$SkipValidation,
    [string]$ProxyUrl
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'AzDoAgent.Common.psm1') -Force -DisableNameChecking

$orgUrl = Resolve-OrganizationUrl -Organization $Organization
$u = [Uri]$orgUrl
$target = 'AzDoAgentSetup:{0}{1}' -f $u.Host, $u.AbsolutePath.TrimEnd('/')
Initialize-CredManType

if ($Remove) {
    if ([AzDoAgentSetup.CredMan]::Delete($target)) { Write-Host "Removed credential '$target'." -ForegroundColor Green }
    else { Write-Host "No credential named '$target' was found." -ForegroundColor Yellow }
    return
}

if (-not [Environment]::UserInteractive -or [Console]::IsInputRedirected) {
    throw 'This helper must be run interactively by you, in your own PowerShell window.'
}

Write-Host "Organization : $orgUrl"
Write-Host 'Required scope: Agent Pools (Read & manage). Optional: Build (Read & execute) for the smoke test.'
$secure = Read-Host -Prompt 'Paste the PAT (input is hidden)' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $pat = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr).Trim()
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
if ([string]::IsNullOrWhiteSpace($pat)) { throw 'No PAT entered.' }

if (-not $SkipValidation) {
    try {
        $who = Test-AzDoPat -OrganizationUrl $orgUrl -Pat $pat -ProxyUrl $ProxyUrl
        Write-Host "PAT accepted. Authenticated as: $who" -ForegroundColor Green
    } catch {
        throw "PAT validation failed - nothing was stored. $($_.Exception.Message)"
    }
}

[AzDoAgentSetup.CredMan]::Write($target, 'pat', $pat)
$pat = $null
Write-Host "Stored in Windows Credential Manager as '$target'." -ForegroundColor Green
Write-Host 'You can now return to Claude and continue the agent setup.'
