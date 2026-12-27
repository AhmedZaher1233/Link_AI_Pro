---
description: Link QC plugin — the project housekeeping a plugin cannot do. Migrates .mcp.json from the legacy `word` MCP (office-word-mcp-server) to the `docx` MCP (docx-mcp-server, pinned `--with mcp<2`) and, only with --tools, installs playwright-cli + its browser (skills 5.1, 8, 9 and 13) and Pillow + numpy for link-qc-6-audit-ui-against-design (when Python exists). The skills themselves arrive and update with the plugin — nothing is downloaded or copied into the project. Args: [--dry-run] [--no-mcp] [--tools].
argument-hint: "[--dry-run] [--no-mcp] [--tools]"
allowed-tools: Bash(node *sync-qa-skills.mjs*), Read
---

# /sync-skills — plugin install

The Link QC skills are installed as the Claude Code plugin `link-qc`: they are delivered and updated by the plugin
system (`/plugin`), never by this command. What is left for a project is two jobs, both done by ONE script — never
re-implement either in prose:

`${CLAUDE_PLUGIN_ROOT}/skills/link-qc-0-setup-qa-project-foundation/scripts/sync-qa-skills.mjs`

Arguments: `$ARGUMENTS`
- `--dry-run` → run only `--check` (read-only).
- `--no-mcp` → leave `.mcp.json` untouched.
- `--tools` → also install the optional tools (passed to `--apply`; `--check` only plans them).
- Skill names, `--branch`, `--force`, `--replace` belong to the project-copy sync and mean nothing here — say so in
  one line and continue.

## Steps

1. **Check** — from the project root (quote the path; it is outside the project):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/link-qc-0-setup-qa-project-foundation/scripts/sync-qa-skills.mjs" --check --pretty [--no-mcp]
   ```

   The payload says `install.mode: plugin`, an empty `files[]` and no replace plan — there is no question to ask.
2. **Apply** (not with `--dry-run`), once:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/link-qc-0-setup-qa-project-foundation/scripts/sync-qa-skills.mjs" --apply --pretty [--no-mcp] [--tools]
   ```

3. **Report** three lines from the payload:
   - `skills: plugin {install.name} {install.version} — updated by the plugin system`, and — when `projectCopies` is
     not empty — `the project still holds copies of our skills: {projectCopies}; each is listed twice and the project
     copy is the stale one — delete them?` (delete only on the user's yes; never by the script).
   - `mcp: {actions performed | planned | none} · docx pinned {yes/no} · uvx {path | not found}` (the `azure-devops`
     and `azure-devops-attachments` entries are never touched).
   - `tools: playwright-cli {version | installed now | not installed | failed: …} · browser {cached | installed now | —} · gitignore {ok | added | —} · python {ready | packages installed now | packages missing | absent}`
     (without `--tools`: "planned with --tools").
   When an `mcp-*` action ran, tell the user to reload the Claude Code session and approve the `docx` server via `/mcp`.
