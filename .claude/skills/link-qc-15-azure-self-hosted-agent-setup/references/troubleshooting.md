# Troubleshooting the Azure Pipelines agent on Windows

Read this when a script returns `status: error`, when `Get-AzDoAgentDiagnostics.ps1` reports a finding, or when the agent is offline after installation. Scope is limited to PowerShell and the agent itself; a pipeline that fails because a tool such as Node.js or Git is missing is a workload problem and out of scope (say so, briefly).

## Contents
1. Error codes returned by the skill scripts
2. Known log signatures (matches `Get-AzDoAgentDiagnostics.ps1`)
3. Agent installed but offline
4. Where to look

## 1. Script error codes

| Code | Meaning | What to do |
|---|---|---|
| `PAT_NOT_FOUND` | No PAT in `.mcp.json`, env vars (Process/User/Machine), Credential Manager, or SecretManagement | Ask the user to run skill 1's `set-azure-devops-pat.ps1` (or this skill's `Set-AzDoPat.ps1`) in their own terminal, or to fix the token `.mcp.json` references. Never ask them to paste the PAT in chat. |
| `AUTH_FAILED` | 401, a redirect, or HTTP 203 with an HTML sign-in page | PAT expired/revoked/typo, or it belongs to a different organization. Also check the organization URL spelling. |
| `FORBIDDEN` | 403 | PAT scope too narrow (needs Agent Pools Read & manage) or the user lacks pool permissions. |
| `NETWORK` | No HTTP response at all | DNS, firewall, proxy or TLS. Run the prerequisite script and read the reachability checks. |
| `NOT_ELEVATED` | Install/remove without admin rights | User must restart Claude Code from an elevated terminal. Do not attempt UAC bypasses or scheduled-task tricks. |
| `POOL_NOT_FOUND` | Pool name not found | List pools; names are exact. Offer to create the pool (confirmation required). |
| `POOL_IS_HOSTED` | Target is a Microsoft-hosted pool | Pick or create a self-hosted pool. |
| `AGENT_NAME_EXISTS` | Same agent name already registered in the pool | Ask: different name, or replace (`-Replace`). Replacing disconnects whichever machine currently uses that name. |
| `LOCAL_AGENT_EXISTS` | Target folder already holds a configured agent | Ask whether to remove it (`Remove-AzDoAgent.ps1`) or use another name/folder. |
| `TARGET_NOT_EMPTY` | Folder has leftovers but no configured agent (usually an aborted earlier attempt) | With confirmation, re-run with `-CleanTargetFolder`. |
| `HASH_MISMATCH` | Download does not match the published SHA-256 | Do not proceed. Retry once; if it persists, suspect a proxy rewriting downloads and stop. |
| `CONFIG_FAILED` | `config.cmd` returned non-zero | Read `data.diagnostics.tail` in the result, then run the diagnostics script. |
| `SERVICE_NOT_FOUND` | Registered but no service | Usually not elevated during config. Remove and re-install elevated. |
| `UNSUPPORTED_OS` / `UNSUPPORTED_ARCH` | Not Windows x64/ARM64 build 14393+ | Stop; explain the requirement. |
| `PREREQUISITES_FAILED` | One or more blocking checks failed | Fix each failed check before installing. |
| `VERIFY_FAILED` | Service stopped or server reports offline | See section 3. |

## 2. Known log signatures

| Finding id | Typical evidence | Cause | Fix |
|---|---|---|---|
| `PAT_INVALID` | `VS30063`, `TF400813`, `VssUnauthorizedException` | Bad PAT at configure time, or the registration was deleted server-side | Re-store PAT; if deleted, remove and re-install |
| `POOL_PERMISSION` | `needs Manage permissions` | User cannot register into the pool | Pool > Security: grant Administrator; PAT scope Agent Pools (Read & manage) |
| `POOL_NOT_FOUND` | `No agent pool found` | Wrong name | Use exact name from the pool list |
| `AGENT_EXISTS` | `already contains an agent with name` | Name collision | New name or `-Replace` |
| `AGENT_DELETED` | `TaskAgentNotFoundException` | Agent removed in the portal | `Remove-AzDoAgent.ps1 -Force`, then install |
| `DNS` | `No such host is known` | DNS/VPN | Fix name resolution |
| `TLS` | `SSL connection could not be established`, `RemoteCertificate...` | TLS inspection proxy, untrusted root | Import corporate root CA into **Local Machine** Trusted Root store (services do not use the user store) |
| `PROXY_AUTH` | `407` | Authenticating proxy | Re-install with `-ProxyUrl -ProxyUser -ProxyPasswordEnvVar` |
| `TIMEOUT` | `did not properly respond`, `TaskCanceledException` | Outbound 443 blocked | Allow-list Azure DevOps endpoints or use a proxy |
| `ACCESS_DENIED_PATH` | `Access to the path ... is denied` | Not elevated, or protected folder | Elevated session; use `C:\agents` rather than Program Files |
| `SERVICE_LOGON` | event 7000/7038, error 1069 | Wrong/expired service-account password or no "Log on as a service" right | Use NETWORK SERVICE, or fix the password/right and re-install |
| `VERSION_UNSUPPORTED` | `TaskAgentVersionNotSupportedException` | Pinned version too old | Re-install without `-AgentVersion` |
| `CLOCK_SKEW` | `IDX10222`, `not yet valid` | Clock drift | `w32tm /resync` (elevated) |

## 3. Installed but offline

Work through these in order and stop at the first that explains it:

1. **Service stopped?** `Get-Service vstsagent.*`. If it will not start, check the System event log (the diagnostics script collects Service Control Manager events).
2. **Agent disabled?** `enabled: false` in the verify result. The user can enable it in the pool's Agents tab; do not change it without asking.
3. **Proxy not given to the agent.** The service runs as NETWORK SERVICE and does not see the logged-in user's IE/WinINet proxy. Re-install with `-ProxyUrl`, or check `<agent>\.proxy` exists.
4. **Network change after install.** Re-run the prerequisite script for current reachability.
5. **Registration deleted in the portal.** Look for `AGENT_DELETED`; reinstall.

Note: after registration the agent authenticates with its own key pair (`.credentials`, `.credentials_rsaparams`), not the PAT. An expired or revoked PAT does **not** take a running agent offline; it only matters for configure, remove and the skill's API checks. Tell users this so they do not create a long-lived PAT unnecessarily.

## 4. Where to look

- Skill log: `%LOCALAPPDATA%\AzureSelfHostedAgentSetup\run\setup.log` (PAT redacted)
- Step results: `%LOCALAPPDATA%\AzureSelfHostedAgentSetup\run\<step>.json`
- Agent listener logs: `<AgentDir>\_diag\Agent_*.log`
- Job worker logs: `<AgentDir>\_diag\Worker_*.log` (only after a job has run)
- Service events: Event Viewer > Windows Logs > System, source *Service Control Manager*
