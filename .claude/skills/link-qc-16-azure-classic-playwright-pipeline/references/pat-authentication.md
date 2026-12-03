# Azure DevOps PAT authentication

Nothing in Azure DevOps is read or changed until this flow succeeds.

This skill reaches Azure DevOps by REST (no MCP tool creates a Classic definition). It uses the **same PAT the Link QC
suite already stores** — the one skill 1's `set-azure-devops-pat` script saved — and never a second variable of its own.

## Contents
1. Discovery order
2. Running the check
3. Interpreting results
4. Minimum PAT scopes
5. Instructions to give the user when no PAT is usable
6. Security rules

## 1. Discovery order (implemented by `scripts/lib/pat.mjs`)

1. **mcp.json** – the server entry named `azure-devops` (else the first entry running `@azure-devops/mcp` or
   `@tiberriver256/mcp-server-azure-devops`). The optional `azure-devops-attachments` entry is never read.
   - Cloud entry: `env.PERSONAL_ACCESS_TOKEN`. Self-hosted entry: `env.AZURE_DEVOPS_PAT`.
   - Literal value → candidate token. `${NAME}`, `${env:NAME}` or `$NAME` → resolved from the process environment, then
     the Windows user / system registry environment. The literal placeholder string is never used as a token.
   - Organization: cloud → the name after `@azure-devops/mcp` in `args` (`https://dev.azure.com/{ORG}`); self-hosted →
     `env.AZURE_DEVOPS_ORG_URL` (`https://{host}/{Collection}`). Confirm it with the user if they named a different one.
   - Locations checked: `./.mcp.json`, `./mcp.json`, `./.vscode/mcp.json`, `./.claude/mcp.json`, `~/.claude.json`
     (top-level and per-project `mcpServers`), `~/.claude/mcp.json`, and Claude Desktop config files. If the user's config
     lives elsewhere, pass `--mcp-config <path>`; do not guess other paths.
2. **Local environment** – `AZURE_DEVOPS_PAT`, then `AZURE_DEVOPS_PAT_B64`, then the legacy `PERSONAL_ACCESS_TOKEN`: the
   process environment; on Windows also `HKCU\Environment` and the machine environment key (read-only). Every distinct
   value is tried, in that order, as a fallback when an earlier one is rejected. This matters because the session's
   process copy goes stale when the user renews the PAT without restarting – the registry user scope then holds the newer
   one. If every source is rejected and they are all the same value, the PAT itself is expired / revoked or lacks access
   to the organization.
3. **Nothing usable** – stop and give the user section 5.

**Raw or encoded.** Skill 1 stores the PAT twice: raw in `AZURE_DEVOPS_PAT` and as `base64(":" + PAT)` in
`AZURE_DEVOPS_PAT_B64` (the form the cloud MCP server reads as `PERSONAL_ACCESS_TOKEN`). `toRawPat()` recognises the
encoded form (it decodes to printable text starting with `:` and re-encodes to the same string) and uses the PAT behind
it; any other value is taken as a raw PAT. The token is therefore never encoded twice.

## 2. Running the check

```bash
node <skill>/scripts/azdo.mjs auth [--org https://dev.azure.com/<org>]
```

Output (never contains the token):

```json
{ "authenticated": true, "organization": "https://dev.azure.com/{ORG}",
  "tokenSource": "mcp.json reference ${AZURE_DEVOPS_PAT_B64} (/home/u/project/.mcp.json)",
  "user": "<display name>", "reason": null, "notes": [] }
```

Validation calls `GET {org}/_apis/connectionData` with redirects disabled. HTTP 200 with a non-anonymous `authenticatedUser` = valid. HTTP 203/302 (sign-in page) or 401 = rejected.

If the Azure DevOps MCP server tools are loaded in the session, they authenticate themselves; still run the `auth` check once so the scripts used for Classic-definition work (which the MCP server may not support) have a validated token.

Then run the read-only preflight (resource access + permission evaluation):

```bash
node <skill>/scripts/check-permissions.mjs --org <org> --project <project> --repo <repo> \
  --branch <branch> --queue "<agent pool/queue name>" --groups "<group per environment, comma-separated>" --out preflight.json
```

An older self-hosted Azure DevOps Server may refuse api-version 7.1: add `--api-version 6.0` to `azdo.mjs` and
`check-permissions.mjs` (the permission-evaluation call keeps its own preview version and is reported when unavailable).

## 3. Interpreting results

| Result | Meaning | Next action |
|---|---|---|
| `reason: not-found` | No token in mcp.json or the environment | Section 5 |
| `reason: rejected` | Token found but Azure DevOps refused it (expired, revoked, wrong org) | Tell the user which *source* failed (never the value); ask them to renew it (section 5) |
| `reason: no-org` | No org given, none in the MCP args and no `AZURE_DEVOPS_ORG_URL` | Ask for the organization URL |
| preflight `missing: [...]` | A read failed (401/403/404) or a permission evaluated to false | List the missing items and the scope/permission each needs; do not attempt the write |

Note that `permissionevaluationbatch` reports the *user's* permissions. PAT scope limits show up as 401/403 on the corresponding read in the preflight. Write access is finally confirmed by the create call itself; if it fails, report it plainly.

## 4. Minimum PAT scopes

The suite's PAT was created for work items and test plans; this skill needs more. Request only what the work needs:

| Operation | Scope |
|---|---|
| Read project, connection data | Project and Team: Read |
| Read repository / download the Testing folder | Code: Read |
| Push the `ci/` folder to the branch (only if the user approves Claude pushing it) | Code: Read & Write |
| Read definitions, builds, artifacts | Build: Read |
| Create the Classic definition, queue runs | Build: Read & Execute |
| Read variable groups | Variable Groups: Read |
| Create/modify variable groups (only with explicit approval) | Variable Groups: Read, Create & Manage |
| Read agent pools/agents | Agent Pools: Read |
| Read test runs (verify the Tests tab) | Test Management: Read |

A token that authenticates but gets 401 on a project call is missing a scope: probe each operation above and tell the
user exactly which scope to add to the SAME token (a PAT's scopes can be edited without creating a new one).

## 5. Instructions for the user (when no usable PAT exists)

Never ask the user to paste the token into the chat, and never put it on a command line. Give them these steps:

1. In Azure DevOps open **User settings → Personal access tokens → New Token** (or edit the existing suite token).
   Choose the organization, a short expiry, and the scopes in section 4 that this task needs.
2. Store it with the suite's own script, run **by the user in their own terminal** — one hidden prompt saves both
   `AZURE_DEVOPS_PAT_B64` and `AZURE_DEVOPS_PAT` as user-level variables:
   - Windows: `powershell -ExecutionPolicy Bypass -File .claude/skills/link-qc-1-generate-update-testing-structure/scripts/set-azure-devops-pat.ps1`
   - macOS / Linux: `bash .claude/skills/link-qc-1-generate-update-testing-structure/scripts/set-azure-devops-pat.sh`
3. Ask Claude to continue. On Windows this skill reads the user-level variables straight from the registry, so its
   scripts see the new value at once. The Azure DevOps **MCP server** does not: it gets a new variable only after VS Code
   is fully quit and relaunched.

Skill 1 is not installed in this project → the user sets a user-level variable `AZURE_DEVOPS_PAT` through
System Properties → Environment Variables (Windows) or their shell profile (macOS / Linux) themselves.

## 6. Security rules

- The token lives only in memory of the process making the request and in the `Authorization: Basic` header. Never in URLs, files, logs, command lines, pipeline variables or chat output.
- Never echo, `cat`, or print environment variables that may contain it (`env`, `printenv`, `set`, `Get-ChildItem Env:`).
- Never write to, overwrite or revoke the user's PAT or environment variables.
- `git clone https://<token>@...` is forbidden. Download repository content through `scripts/azdo.mjs` (zip download of the items API) or use the user's existing authenticated local clone.
