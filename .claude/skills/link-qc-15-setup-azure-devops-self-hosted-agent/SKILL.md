---
name: link-qc-15-setup-azure-devops-self-hosted-agent
description: Configures the local Windows machine that Claude Code is running on as an Azure DevOps self-hosted pipeline agent - inspects the machine, validates prerequisites, finds the PAT securely, lists or creates agent pools, downloads and verifies the official Azure Pipelines agent, registers it as a Windows service, verifies it is online, troubleshoots failures and writes a configuration report. Use this skill whenever the user wants to make "this machine", "my PC", "this server" or "this box" an Azure DevOps / Azure Pipelines / VSTS / TFS build or release agent, set up or re-register a self-hosted agent, add this machine to an agent pool, create a self-hosted agent pool, fix an offline or failing self-hosted agent on this machine, or remove/unregister the local agent - even if they only say "set up an ADO agent here" or "why is my agent offline". Windows only; local machine only.
metadata:
  version: "2.0.0"
---

# Azure DevOps self-hosted agent setup (local Windows machine)

This skill turns the Windows machine Claude Code is running on into a working Azure Pipelines agent. It does the work with the PowerShell scripts in `scripts/`; it is not a how-to guide. Every script is safe to re-run, prints a JSON result on stdout, progress on stderr, and saves its result to the run directory so the final report can be assembled.

This is skill 15 of the Link QC suite, beside the chain: it gates nothing and no other skill needs it. Its usual follow-up is `link-qc-16-create-azure-classic-playwright-pipeline` (skill 16), which builds the Classic pipeline that runs the Playwright automation on the pool this agent joins.

## Scope

**In scope - and only these:**
1. **PowerShell** - used to inspect the machine and run the configuration. Windows PowerShell 5.1 (built into every supported Windows) is sufficient; the scripts are written for 5.1 and also run in PowerShell 7.
2. **Azure Pipelines agent** - download, verify, install, register, run as a service, verify, troubleshoot, remove.

**Out of scope - do not install, configure, validate, or troubleshoot:** Node.js/npm, Git, Playwright or browsers, Selenium, .NET SDK, Java, Python, Docker, build tools, or any other pipeline workload software. Do not ask the user which workloads they plan to run. If they raise one, say in a sentence that it is outside this skill, that they can install it separately, and that the agent service should be restarted afterwards so it re-detects capabilities. The agent ships its own Git and Node runtimes for internal use; that is not a reason to manage them.

The job is finished when the agent is installed, registered, running as a service, and online - plus the optional smoke-test run if the user wants it.

## Local execution only

The machine running Claude Code is the machine being configured. Never use RDP, SSH, WinRM, PowerShell remoting (`Enter-PSSession`, `Invoke-Command -ComputerName`), PsExec, or anything that touches another computer. If the user wants a different machine set up, explain that the skill has to be run by Claude Code on that machine.

If the environment is not Windows (e.g. Claude Code in WSL, macOS, Linux, or a cloud sandbox), stop and say so; do not attempt a Linux agent install.

## Running the scripts

Claude Code on Windows usually runs shell commands through Git Bash or PowerShell. Call the scripts the same way either way, with the 64-bit Windows PowerShell and a process-scoped bypass (never change the machine's execution policy permanently):

```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<SKILL_DIR>\scripts\<Script>.ps1" <args>
```

Replace `<SKILL_DIR>` with this skill's folder. From Git Bash, quote Windows paths or use forward slashes. Read the JSON on stdout:

- `status`: `ok`, `warning`, `error`, or `needs_user_action`; exit code 0, 0, 1, 2.
- `errorCode`, `message`, `checks[]` (name / outcome / detail), `data`, `nextSteps[]`.

Results and a redacted log go to `%LOCALAPPDATA%\AzureSelfHostedAgentSetup\run\` unless `-RunDir` is given. Use the same run directory for every step of one setup.

| Script | Changes the machine? | Purpose |
|---|---|---|
| `Test-AgentPrerequisites.ps1` | No | OS, arch, PowerShell, elevation, GPO execution policy, disk, folder, existing agents, proxy, network, PAT |
| `Set-AzDoPat.ps1` | Stores a credential | **Run by the user in their own window**, never by Claude |
| `Get-AzDoAgentPools.ps1` | No | List self-hosted pools with agent counts |
| `New-AzDoAgentPool.ps1` | Yes (Azure DevOps) | Create a pool (idempotent), optionally link projects |
| `Install-AzDoAgent.ps1` | Yes (local + Azure DevOps) | Download, verify, extract, register, start service. `-DryRun` = checks + plan only |
| `Test-AzDoAgentStatus.ps1` | No | Local config, service, server-side online status |
| `Invoke-AgentSmokeTest.ps1` | Queues a run | Optional: run a minimal pipeline and confirm this agent took it |
| `Get-AzDoAgentDiagnostics.ps1` | No | Scan agent logs and service events; map to known fixes |
| `Remove-AzDoAgent.ps1` | Yes (destructive) | Unregister and remove service (rollback / re-install) |
| `New-AgentSetupReport.ps1` | Writes a file | Final Markdown report from the step results |

## Inputs

Ask only for what you cannot default, and ask for it all in one message:

- **Organization** (required): name (`contoso`) or URL (`https://dev.azure.com/contoso`, or an Azure DevOps Server collection URL - for older servers add `-ApiVersion 6.0`).
- **Pool**: chosen after you list the pools (phase 3), or a new name to create.

Defaults, which you state in the plan rather than ask about: agent name = computer name; folder = `C:\agents\<AgentName>`; work folder `_work`; service account `NT AUTHORITY\NETWORK SERVICE`; agent version = the one the organization recommends. Change them only if the user asks.

## Workflow

Follow the phases in order. Do not skip the confirmation gates; they exist because these steps change the user's machine or their Azure DevOps organization.

### Phase 1 - Inspect and validate

Run `Test-AgentPrerequisites.ps1 -Organization <org>` (add `-AgentName`/`-AgentRoot` if non-default). Summarize briefly: OS, architecture, PowerShell, elevation, disk, proxy, reachability, PAT. Then:

- Any `fail` other than the PAT: explain and stop until fixed. Do not work around Group Policy, firewalls, or UAC.
- PAT lookup order (every script does this itself): **1. the Azure DevOps server's `env` block in `.mcp.json`** (`PERSONAL_ACCESS_TOKEN` etc.; `${VAR}` references are expanded from the environment), searched in the current folder and its parents, the project that contains this skill, `mcp.json`/`.vscode\mcp.json`, or `-McpConfigPath`; **2. environment variables** `AZURE_DEVOPS_PAT`, `AZURE_DEVOPS_PAT_B64` (the two that skill 0's `set-azure-devops-pat` script stores), then `AZDO_PAT`, `AZURE_DEVOPS_EXT_PAT`, `PERSONAL_ACCESS_TOKEN`, at Process, User and Machine (system) scope; 3. Credential Manager; 4. SecretManagement. A value in the suite's encoded form (base64 of ":" + PAT - what a cloud `.mcp.json` entry's `${AZURE_DEVOPS_PAT_B64}` resolves to) is recognised and decoded, and the optional `azure-devops-attachments` entry is skipped. Each PAT found is checked against the organization. If it is rejected (`AUTH_FAILED`), the script moves on to the next source. The check `Rejected PAT sources` lists the ones that were skipped. Report it so the user can update the stale `.mcp.json` token.
- PAT `fail` (no source has one): go to phase 2.
- PAT rejected by every source: show the errors (`AUTH_FAILED` or `FORBIDDEN`), see `references/pat-and-permissions.md`, and ask the user to put a valid PAT in `.mcp.json` or a system/user environment variable themselves, or to use phase 2.
- Never `cat`/`Read` `.mcp.json` or print environment variables to inspect the PAT: the scripts read it so it stays out of the conversation.
- Not elevated: a warning for now. It becomes blocking at phase 5; mention it early so the user can restart Claude Code elevated before you get there.
- Existing agent services: note them. Never modify or remove agents the user did not ask about.
- Proxy detected: carry `-ProxyUrl` into the install - the service account will not inherit the user's proxy settings.

### Phase 2 - PAT (only if not found or rejected)

Do not ask for the PAT in chat. The suite's way: the user runs skill 0's script in a separate PowerShell window - one hidden prompt stores `AZURE_DEVOPS_PAT_B64` and `AZURE_DEVOPS_PAT` for every Link QC skill:

```
powershell -NoProfile -ExecutionPolicy Bypass -File ".claude\skills\link-qc-0-setup-qa-project-foundation\scripts\set-azure-devops-pat.ps1"
```

The scripts here read the user-level variables straight from the registry, so nothing has to be restarted for them (the Azure DevOps MCP server sees a new variable only after VS Code is fully quit and relaunched). Where skill 0 is not installed, or the user wants a credential for this skill only (Windows Credential Manager), they run instead:

```
powershell -NoProfile -ExecutionPolicy Bypass -File "<SKILL_DIR>\scripts\Set-AzDoPat.ps1" -Organization <org>
```

Mention the minimum scope - **Agent Pools (Read & manage)**, plus Build (Read & execute) only for the optional smoke test - and a short expiry. Wait for them to say it is done, then re-run phase 1's PAT check (or go straight to phase 3; every script resolves the PAT itself). Details and the "user pasted the PAT anyway" rule are in `references/pat-and-permissions.md`.

### Phase 3 - Choose or create the pool

Run `Get-AzDoAgentPools.ps1 -Organization <org>` and show the self-hosted pools as a short table (name, agents online/total). If the user already named a pool that exists, confirm and continue.

To create a pool, **get explicit confirmation first**, stating the name and whether it will be added to all projects (`-AutoProvision`) or only to named projects (`-Project A,B`). Leave `-AuthorizePipelines` off unless the user asks: it grants every pipeline access to the pool. Then run `New-AzDoAgentPool.ps1`. A `FORBIDDEN` result means pool-creation rights are missing; explain and offer to use an existing pool.

### Phase 4 - Plan (dry run) and confirmation

Run `Install-AzDoAgent.ps1 -Organization <org> -PoolName <pool> -DryRun` with any non-default options. It performs every check without changing anything. Handle `needs_user_action` results:

- `AGENT_NAME_EXISTS`: ask whether to use another name or replace the existing registration (`-Replace`). Replacing disconnects whatever machine currently uses that name - say so.
- `LOCAL_AGENT_EXISTS`: ask whether to remove the existing local agent (`Remove-AzDoAgent.ps1`) or use another name/folder.
- `TARGET_NOT_EMPTY`: ask whether the folder may be emptied (`-CleanTargetFolder`).

Then present the plan - organization, pool, agent name, folder, service account, agent version and download source, proxy - and ask for a clear go-ahead. Do not proceed on silence or ambiguity.

### Phase 5 - Install and register

Requires elevation. If `NOT_ELEVATED`, tell the user to close Claude Code, open a terminal with "Run as administrator", start Claude Code there and ask to continue; the run directory keeps previous results. Never try to self-elevate (no `Start-Process -Verb RunAs` loops, scheduled tasks, or UAC bypasses).

Run the same command as the dry run without `-DryRun`. The script verifies the package SHA-256 and Microsoft signature, passes the PAT only through a child-process environment variable, and starts the service. On `HASH_MISMATCH`, stop: do not retry with verification disabled. On `CONFIG_FAILED`, go to phase 8.

### Phase 6 - Verify

Run `Test-AzDoAgentStatus.ps1 -AgentDir <dir> -WaitSeconds 90`. Success means: local config present, service Running and Automatic, server status `online`, agent enabled. A disabled agent is a warning; tell the user rather than enabling it yourself. Any failure goes to phase 8.

### Phase 7 - Optional smoke test

Offer once: "Do you want me to confirm the agent can run a job? That needs a tiny pipeline in one of your projects." If yes, give them `references/smoke-test-pipeline.yml` with the pool and agent name filled in, wait until they have created the pipeline, get confirmation to queue it, then run `Invoke-AgentSmokeTest.ps1 -Organization <org> -Project <project> -PipelineName <name> -AgentName <agent>`. If no, skip without comment. This YAML file is a throw-away check of the agent only; the automation pipeline itself is the Classic one skill 16 builds. A first run may wait for the user to permit the pipeline to use the pool; the script's next steps explain this.

### Phase 8 - Troubleshoot (when any step fails)

1. Read the failing result's `errorCode`, `checks` and `data.diagnostics`.
2. Run `Get-AzDoAgentDiagnostics.ps1 -AgentDir <dir>` and read its `findings`.
3. Look up the code/finding in `references/troubleshooting.md` and explain the cause in plain words.
4. Apply the fix if it is within scope and non-destructive (e.g. restart the service, re-run with `-ProxyUrl`). For anything destructive or that changes Azure DevOps (remove, replace, clean folder), ask first.
5. Re-run the failed phase. After two unsuccessful fix attempts on the same error, stop and hand the user the evidence and the recommended manual action rather than looping.

If the root cause is outside scope (corporate firewall rules, missing pool permissions, Group Policy), say who typically owns it and what to ask them for.

### Phase 9 - Report

Run `New-AgentSetupReport.ps1` and reply with a short summary in this shape:

```
Result: <SUCCESS - agent online | FAILED at <phase> | INSTALLED but not online>
Agent: <name> in pool <pool> (<org>)
Folder: <path>   Service: <name> (<account>, <status>, <startup type>)
Agent version: <x.y.z>   Smoke test: <passed | skipped | failed>
Report: <path to AgentSetupReport.md>
Next steps: <only if something remains>
```

Mention that the running agent no longer needs the PAT (a token created only for this setup can be revoked or left to expire; the suite's shared PAT stays - the other Link QC skills use it), that workload tools are not part of this setup, and that the next step for the Playwright automation is `link-qc-16-create-azure-classic-playwright-pipeline` (skill 16), with the pool name above: it builds the Classic pipeline on this pool - or finds the team's existing one - after which skill 5.2 runs a story there with `--run-on azure`. It also says which tools (Google Chrome, OS dependencies) the agent needs - after installing them, restart the agent service. An application behind a VPN needs a machine-wide, always-on VPN on this machine: the service does not share a signed-in user's VPN session.

## Other requests

- **"Is my agent OK?" / "agent offline"**: phase 6, then phase 8 if needed.
- **Remove / unregister**: confirm which agent folder, then `Remove-AzDoAgent.ps1 -AgentDir <dir>`. Add `-Force` only if server-side removal fails and the user agrees; add `-DeleteFolder` only if asked.
- **Re-register in another pool or organization**: remove (with confirmation), then phases 3-6.
- **Second agent on the same machine**: supported - use a different `-AgentName`; each gets its own folder and service.
- **Offline / air-gapped download**: the user supplies the zip; pass `-PackagePath` and, if they have it, `-PackageSha256`.
- **PowerShell 7**: not required. Install it only if the user asks (`winget install --id Microsoft.PowerShell --source winget`), and only after confirmation.

## Safety rules

- The PAT never appears in chat, command lines, files, or your replies.
- No permanent security changes: no execution-policy changes beyond `-ExecutionPolicy Bypass` on the process, no disabling Defender, firewall, UAC, or certificate validation.
- Default to NETWORK SERVICE. Use LocalSystem or a user account only if the user asks; for a user account the password goes in an environment variable named by `-ServiceAccountPasswordEnvVar`, set by the user, never typed into chat.
- Never touch agents, services, or pools the user did not ask about.
- Confirm before: creating a pool, installing/registering, `-Replace`, `-CleanTargetFolder`, removing an agent, queueing a smoke-test run.

## Reference files

- `references/pat-and-permissions.md` - PAT scopes, permissions, discovery order, secure entry. Read when the PAT is missing or rejected.
- `references/troubleshooting.md` - every script error code and log signature with causes and fixes. Read in phase 8.
- `references/smoke-test-pipeline.yml` - minimal pipeline for phase 7.
