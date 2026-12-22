# PAT handling and permissions

Read this when the PAT is missing, rejected, or the user asks how to create one.

## Minimum scopes

| Task | PAT scope | Azure DevOps permission |
|---|---|---|
| List pools, register/unregister the agent | **Agent Pools: Read & manage** | Administrator on the target pool (or on all pools) |
| Create an organization pool | Agent Pools: Read & manage | Administrator or Creator under Organization settings > Agent pools > Security |
| Link a pool to a project (create queue) | Agent Pools: Read & manage | Project Collection / Project Administrator, or Creator on the project's agent pools |
| Optional smoke test (queue a pipeline) | + **Build: Read & execute** | Queue builds on that pipeline |

Recommend a short expiry (e.g. 7 days). The PAT is only needed for setup, removal and the skill's checks; the running agent uses its own credentials and keeps working after the PAT expires.

Create it at `https://dev.azure.com/<org>/_usersSettings/tokens` (User settings > Personal access tokens > New Token > Custom defined > Show all scopes).

## How the skill finds the PAT (in order)

1. **MCP configuration.** The `env` block of any MCP server whose name, command or args mention Azure DevOps (e.g. `azure-devops` running `@azure-devops/mcp`). Keys checked: `PERSONAL_ACCESS_TOKEN`, `AZURE_DEVOPS_PAT`, `AZURE_DEVOPS_EXT_PAT`, `AZDO_PAT`, `ADO_PAT`, `AZURE_DEVOPS_TOKEN`.
   - Files searched, in order:
     - `-McpConfigPath`, then the `AZDO_MCP_CONFIG` environment variable.
     - `.mcp.json`, `mcp.json`, `.vscode\mcp.json` and `.cursor\mcp.json` in the current folder and every parent folder.
     - The same names in the folders above the skill, i.e. the project that contains it.
   - Both `mcpServers` (Claude Code) and `servers` (VS Code) layouts are read. Whole-line `//` comments are allowed.
   - `${VAR}`, `${VAR:-default}` and `${env:VAR}` values are expanded from the environment (Process, User, Machine). Other placeholders such as VS Code `${input:...}` are skipped.
   - The optional `azure-devops-attachments` entry is never read. A value in the suite's encoded form `base64(":" + PAT)` - what a cloud entry's `${AZURE_DEVOPS_PAT_B64}` resolves to - is decoded to the PAT before it is used (`ConvertFrom-EncodedPat`).
2. **Environment variables.** The one named by `-PatEnvVar`, then `AZURE_DEVOPS_PAT` and `AZURE_DEVOPS_PAT_B64` (the two that skill 1's `set-azure-devops-pat` script stores; the second is decoded), then `AZDO_PAT`, `AZURE_DEVOPS_EXT_PAT`, `PERSONAL_ACCESS_TOKEN`, each at Process, User and Machine (system) scope. A variable set at User or Machine scope after Claude Code started is still found, because the scripts read the registry-backed scopes directly.
3. **Windows Credential Manager.** The generic credential `AzDoAgentSetup:<host><path>` (e.g. `AzDoAgentSetup:dev.azure.com/contoso`), then `AzDoAgentSetup`, or the name given with `-CredentialTarget`.
4. **SecretManagement.** The `Microsoft.PowerShell.SecretManagement` secret `AzDoAgentSetupPat`, if that module and an unlocked vault exist.

**How each PAT is checked:**
- Every PAT found is validated against the organization (`_apis/connectionData`).
- A PAT that is rejected (`AUTH_FAILED`: invalid, expired, revoked, or from another organization) is skipped, and the next source is tried. A PAT identical to one already tried is skipped without a second request.
- If validation cannot run at all (a `NETWORK` error), that PAT is used as-is, so the network problem is reported instead of being hidden.
- If every PAT is rejected, the first one is returned and the step fails with `AUTH_FAILED`, as before.
- `Test-AgentPrerequisites.ps1` lists the skipped sources under the `Rejected PAT sources` check and in `data.patRejectedSources`.

A typical cause is a stale token left in `.mcp.json` after the user rotated their PAT. The user should update it there. Claude does not edit or print `.mcp.json` secrets.

## Recommended way for the user to provide it

**The suite's way (preferred).** The user runs skill 1's script **in their own PowerShell window**. One hidden prompt stores the PAT as the user-level variables `AZURE_DEVOPS_PAT_B64` and `AZURE_DEVOPS_PAT`, which every Link QC skill reads:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".claude\skills\link-qc-1-generate-update-testing-structure\scripts\set-azure-devops-pat.ps1"
```

The suite's shared PAT was created for work items and test plans: for this setup the user adds **Agent Pools (Read & manage)** to it (a PAT's scopes can be edited) and may remove the scope again afterwards.

**For this skill only (Windows Credential Manager).** Where skill 1 is not installed, or the user wants a separate short-lived token, they run this in their own PowerShell window (it uses a hidden prompt, validates the PAT, then stores it):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "<skill>\scripts\Set-AzDoPat.ps1" -Organization contoso
```

Remove it afterwards:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "<skill>\scripts\Set-AzDoPat.ps1" -Organization contoso -Remove
```

## Rules

- Never ask the user to paste the PAT into the chat, and never put it in a command line, file, or script argument. Claude Code transcripts and process listings would capture it.
- If the user pastes a PAT into the chat anyway: do not repeat it, do not use it in a command, tell them it is now in the conversation history and should be revoked once setup is done, and steer them to skill 1's `set-azure-devops-pat.ps1` (or `Set-AzDoPat.ps1`).
- The scripts pass the PAT to `config.cmd` only through the `VSTS_AGENT_INPUT_TOKEN` environment variable of the child process and clear it immediately after. Output and logs are redacted.
- Azure DevOps answers an invalid PAT with HTTP 203 and an HTML sign-in page instead of 401. The scripts treat this as `AUTH_FAILED`; do not interpret it as a network problem.
