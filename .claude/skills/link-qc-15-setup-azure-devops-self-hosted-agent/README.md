# Azure DevOps Self-Hosted Agent Setup (Claude Code skill)

## 1. Overview

This skill turns **the Windows machine Claude Code is running on** into a working Azure Pipelines self-hosted agent. Claude does the work by running the PowerShell scripts in [scripts/](scripts/). It does not hand you a manual to follow.

**What it does**
- Checks the machine and its prerequisites.
- Finds a Personal Access Token (PAT) without the PAT ever appearing in the chat.
- Lists the agent pools, or creates a new one.
- Downloads the official agent and verifies it.
- Registers the agent as a Windows service.
- Confirms the agent is online.
- Troubleshoots failures and writes a configuration report.

**Problem it solves:** Setting up an agent by hand involves PAT scopes, pool permissions, proxy settings, service accounts, elevation and package verification, and any one of them can fail quietly. The skill checks each of these, explains failures in plain words, and asks for your confirmation before every change.

**Who benefits:** QA engineers, developers and DevOps engineers who need a PC or server to run Azure DevOps pipelines, for example the Playwright automation pipeline. It also helps anyone fixing an agent that is offline or failing on their machine, or removing one.

**Scope limits**
- **Windows only, and this machine only.** The skill never uses RDP, SSH, WinRM or PowerShell remoting.
- **Pipeline workload tools are not installed.** This includes Node.js, Git, Playwright, .NET, Java, Python and Docker. Install them separately, then restart the agent service so it detects them.

## 2. How It Works

Claude follows nine phases in order. Each script can safely be re-run and returns a JSON result. The results and a redacted log are saved to `%LOCALAPPDATA%\AzureSelfHostedAgentSetup\run\`.

| # | Phase | What happens | Automated / Needs you |
|---|---|---|---|
| 1 | **Inspect & validate** | `Test-AgentPrerequisites.ps1` checks the OS build, CPU architecture, PowerShell version, elevation, Group Policy execution policy, free disk space, the agent folder, existing agents, proxy settings, TCP/443 reachability and the PAT. It changes nothing. | Automated. A blocking failure stops the setup until you fix it. |
| 2 | **PAT** (only if missing or rejected) | You run skill 0's `set-azure-devops-pat.ps1` **in your own PowerShell window**: one hidden prompt stores `AZURE_DEVOPS_PAT_B64` and `AZURE_DEVOPS_PAT` for every Link QC skill. Or, for this skill only, `Set-AzDoPat.ps1`, which stores the PAT in Windows Credential Manager. | **You.** Claude never asks for the PAT in chat. |
| 3 | **Choose / create pool** | `Get-AzDoAgentPools.ps1` lists the self-hosted pools. `New-AzDoAgentPool.ps1` creates a pool. | Listing is automated. Creating a pool **needs your confirmation**. |
| 4 | **Dry run & plan** | `Install-AzDoAgent.ps1 -DryRun` runs every check without changing anything. Claude then shows the plan: organization, pool, agent name, folder, service account, agent version and proxy. | **You approve the plan.** You also decide about name collisions, an existing local agent, or a folder that is not empty. |
| 5 | **Install & register** | The script downloads the agent and checks its SHA-256 hash and Microsoft signature. It then extracts the agent, runs `config.cmd` and starts the Windows service. | Automated, but it needs an **elevated** (administrator) session. |
| 6 | **Verify** | `Test-AzDoAgentStatus.ps1` confirms the local configuration exists, the service is Running with Automatic startup, the agent is enabled, and Azure DevOps reports it as `online`. | Automated |
| 7 | **Smoke test** (optional) | Claude gives you [references/smoke-test-pipeline.yml](references/smoke-test-pipeline.yml) to create as a pipeline. `Invoke-AgentSmokeTest.ps1` then queues a run and confirms this agent picked it up. | **You** create the pipeline and confirm the run. |
| 8 | **Troubleshoot** (on failure) | `Get-AzDoAgentDiagnostics.ps1` scans the agent logs and service events, and Claude matches them against [references/troubleshooting.md](references/troubleshooting.md). Claude applies safe fixes itself. | Destructive fixes **need your confirmation**. Claude stops after two failed attempts at the same error. |
| 9 | **Report** | `New-AgentSetupReport.ps1` writes `AgentSetupReport.md`, and Claude replies with a short summary. | Automated |

**Defaults** (stated in the plan, and changed only if you ask):

| Setting | Default |
|---|---|
| Agent name | Computer name |
| Agent folder | `C:\agents\<AgentName>` |
| Work folder | `_work` |
| Service account | `NT AUTHORITY\NETWORK SERVICE` |
| Agent version | The version your organization recommends |

**Safety rules**
- The PAT is never shown in chat, on command lines or in files.
- The skill makes no permanent changes to the execution policy, Defender, the firewall or UAC.
- Claude never tries to elevate itself.
- Agents, services and pools you did not ask about are never touched.

## 3. Prerequisites

| Requirement | Details |
|---|---|
| **Operating system** | Windows 10 version 1607 or Windows Server 2016 or later (build 14393+), on **x64 or ARM64**. 32-bit Windows, WSL, macOS and Linux are not supported. |
| **Administrator rights** | Required for the install/register phase and for removal. Start Claude Code from a terminal opened with **Run as administrator**. Checks and dry runs work without elevation. |
| **PowerShell** | Windows PowerShell 5.1 (built in), run as the 64-bit process. PowerShell 7 also works but is not required. Group Policy must not enforce an execution policy that overrides `-ExecutionPolicy Bypass`. |
| **Azure DevOps organization** | An organization name or URL, such as `contoso` or `https://dev.azure.com/contoso`. Azure DevOps Server collection URLs are also supported; older servers need `-ApiVersion 6.0`. |
| **PAT scopes** | **Agent Pools (Read & manage)**. Add **Build (Read & execute)** only for the optional smoke test. A short expiry is recommended: the running agent does not need the PAT after it is registered. |
| **Azure DevOps permissions** | Administrator on the target pool. Creating a pool needs Administrator or Creator under *Organization settings > Agent pools > Security*. Linking a pool to a project needs Project or Project Collection Administrator. |
| **PAT location** (any one) | The `env` block of the Azure DevOps server in `.mcp.json`. Or the environment variable `AZURE_DEVOPS_PAT` / `AZURE_DEVOPS_PAT_B64` (stored by skill 0's `set-azure-devops-pat` script), `AZDO_PAT`, `AZURE_DEVOPS_EXT_PAT` or `PERSONAL_ACCESS_TOKEN`. Or Windows Credential Manager (stored by `Set-AzDoPat.ps1`), or PowerShell SecretManagement. |
| **Network** | Outbound HTTPS (443) to your organization's host (for example `dev.azure.com`), `vssps.dev.azure.com` and `download.agent.dev.azure.com`. The scripts fall back to `api.github.com` when the agent version cannot be found through the Azure DevOps API. Behind a proxy, Claude passes `-ProxyUrl` to the install, because the service account does not inherit your user proxy settings. A TLS-inspecting proxy needs its root CA in the **Local Machine** Trusted Root store. |
| **Disk** | At least 2 GB free on the target drive (the install fails below this). 10 GB or more is recommended because pipeline work folders grow. |

## 4. How to Use

In Claude Code, opened in your project on the machine you want to configure (elevated if you plan to install), either invoke the skill directly:

```
/link-qc-15-setup-azure-devops-self-hosted-agent
```

or describe what you want:

> Set up this machine as an Azure DevOps self-hosted agent for organization `contoso`, in the pool `QA-Automation`.

Other example prompts:

- *"Why is my self-hosted agent offline?"* runs verification (phase 6) and then troubleshooting (phase 8).
- *"Create a new self-hosted pool called `Playwright-Agents` and add this PC to it."*
- *"Unregister and remove the local agent in `C:\agents\MYPC`."*

Claude asks for anything it cannot default, in a single message. It stops for your confirmation before it creates a pool, installs the agent, replaces an existing agent, empties a folder, removes an agent or queues a smoke test.

## 5. Expected Outcome

After a successful run you have:

- The Azure Pipelines agent installed in `C:\agents\<AgentName>`, or in the folder you chose.
- The agent **registered in the chosen pool** and running as a **Windows service** with Automatic startup, under NETWORK SERVICE by default.
- The agent **verified as online and enabled** in Azure DevOps, ready to pick up pipeline jobs. If you chose the smoke test, a job has also been confirmed to run on it.
- A configuration report, `AgentSetupReport.md`, and a summary in chat in this format:

```
Result: SUCCESS - agent online
Agent: MYPC in pool QA-Automation (contoso)
Folder: C:\agents\MYPC   Service: vstsagent.... (NETWORK SERVICE, Running, Automatic)
Agent version: x.y.z   Smoke test: passed | skipped
Report: <path to AgentSetupReport.md>
```

The agent now authenticates with its own credentials: a PAT created only for this setup can be revoked or left to expire (keep the suite's shared PAT - the other Link QC skills use it). To run the Playwright automation on this agent, continue with `link-qc-16-create-azure-classic-playwright-pipeline` and give it the pool name; skill 5.2 can then run a story there (`--run-on azure`). If the application is behind a VPN, the VPN must be machine-wide and always on: the agent runs as a service, not in your session. Install any workload tools your pipelines need, such as Node.js or Playwright, separately, then restart the agent service.
