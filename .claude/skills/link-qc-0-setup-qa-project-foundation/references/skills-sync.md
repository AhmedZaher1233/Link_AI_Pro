# Skills sync — the one procedure

The canonical source of the seventeen QA skills (`lib.mjs` `SKILLS`: 0, 1, 2, 3L, 4, 5.1, 5.2, 6, 8-16) and the `/sync-skills` command is
`https://github.com/AhmedZaher1233/Link_AI_Pro` (branch `main`). The only implementation is
`scripts/sync-qa-skills.mjs`; `/sync-skills` (`.claude/commands/sync-skills.md`) is a thin
wrapper around it. Never re-describe the procedure elsewhere — link here.

| Situation | Command | Writes? |
|---|---|---|
| Mode A (audit) | `node ${CLAUDE_SKILL_DIR}/scripts/sync-qa-skills.mjs --check --target <project>` | no |
| Mode B / C, new project — after the replace confirmation (below) | `node ${CLAUDE_SKILL_DIR}/scripts/sync-qa-skills.mjs --apply --replace --yes --target <project>` | yes — deletes and re-downloads OUR skill folders + the command; normal permission flow |
| same, user chose "update only" / nothing of ours present yet | `node ${CLAUDE_SKILL_DIR}/scripts/sync-qa-skills.mjs --apply --target <project>` | yes — normal permission flow |
| some skills only | add `--only link-qc-5.2-automate-and-run-playwright-tests-lite` — repeat `--only` (or give a comma list) for several | |
| locally edited skill files, update-only | add `--force` (only when the user says so) | |
| install the optional tools — playwright-cli for skills 5.1, 5b, 8 and 9, Pillow + numpy for link-qc-6-audit-ui-against-design (opt-in) | add `--tools` to `--apply` (only after the user said yes) | yes — global `@playwright/cli`, its chromium browser, the `.playwright-cli/` line in `.gitignore`, and `pip install pillow numpy` when a Python interpreter already exists |

**Replace confirmation (Mode B / C / new project).** Run `--check` first. When `replace.needsConfirmation` is
true, show `replace.deleteAndRedownload`, `replace.legacyRemoved`, `replace.lost` and `replace.keptUntouched`
and ask ONCE with `replace.confirmText` — it warns that any enhancement made to the Link skills is removed and
replaced with the new version. Answers: **Replace — delete and download fresh** (recommended) → `--apply --replace --yes` ·
**Update only — keep my edits** → plain `--apply` · **Cancel** → no sync this run (report it; the rest of the
mode continues). Asked on every run, never recorded in the learning file; it is the one question a
new-project run asks (skill 0 itself is always present). Never pass `--yes` without that answer — the script
refuses `--replace` without it. Scope: ONLY our skill folders (`SKILLS` + `SKILL_RENAMES`) and
`.claude/commands/sync-skills.md` are deleted and re-downloaded; other skills, other commands, `.mcp.json`,
`.gitignore`, `Testing/`, `docs/` and settings are never deleted (`planReplace` in `lib.mjs`, self-test case 8).

What the script does:
1. Refuses to run inside the canonical repository itself (`git pull` there instead).
2. Fetches the source into a temp folder — sparse clone of `.claude/skills` and
   `.claude/commands`; falls back to raw GitHub downloads; if unreachable it reports
   `error: source unreachable — local skills unchanged` and stops. It never invents content.
   **A project synced before 2026-12-23** holds the setup skill under an earlier folder name. Its old sync
   script reports that folder `MISSING-IN-SOURCE` but still updates `.claude/commands/sync-skills.md`; the
   next `/sync-skills` follows the new command, bootstraps this skill under `link-qc-0-…` and removes the
   old folder through `SKILL_RENAMES`. Tell the user to run `/sync-skills` once more when that happens.
3. Classifies every owned file: `NEW`, `UPDATED`, `CURRENT`, `LOCAL-ONLY` (never deleted),
   `SKIPPED` (uncommitted or hand-made local edits, unless `--force`), `MISSING-IN-SOURCE`.
4. `--apply --replace --yes` stages a fresh copy of each of our skill folders, moves the old folder aside, moves
   the new one in and deletes the old one (restored on failure → `replace-failed`), overwrites the command, and
   reports `replaced` / `installed` per folder. Plain `--apply` copies `NEW` + `UPDATED` into `.claude/skills/<name>/` (sub-folders such as
   `assets/`, `references/`, `scripts/` included) and `.claude/commands/sync-skills.md`. An
   uppercase `.claude/Skills` folder is migrated to `.claude/skills` first (two-step rename,
   `git mv` when tracked).
5. `.mcp.json` migration (with `--apply`, unless `--no-mcp`): removes every legacy `word` server
   (`office-word-mcp-server`, read-only comments — superseded) and adds or re-pins the `docx`
   server (`docx-mcp-server`, absolute `uvx` path, `--with "mcp<2"`). Only those entries are
   touched; other servers (`azure-devops`, the optional `azure-devops-attachments`), an unparsable
   file, and everything else stay as they are. `--check`
   lists the planned actions under `mcp.actions`.
6. Optional tools (**only with `--tools`** on `--apply`): `npm install -g
   @playwright/cli@latest`, `playwright-cli install-browser` (chromium) and the
   `.playwright-cli/` line in `.gitignore` (inside a git repository) for skills 5.1, 5b, 8 and 9; and
   `<python> -m pip install pillow numpy` for link-qc-6-audit-ui-against-design's static-image annotation — only when a
   Python interpreter is already present (the interpreter itself is never installed; without it
   link-qc-6-audit-ui-against-design annotates live pages in the DOM). `--check` always reports the tool status and the
   planned actions under `tools` (`tools.python` carries the interpreter and package state); a
   failed step is reported as `tool-failed` and never stops the skills copy. None of it is
   needed by any other skill, so the flag is never implied.
7. Owns nothing else: never touches `docs/`, `Testing/`, other `.mcp.json` servers, settings,
   tests, app code, the browser secrets file (user-run script only), or `.claude/mcp-launchers/`
   (the attachments launcher — skill 0 Mode B copies and refreshes it).
8. Emits JSON: `versions[]` (per skill: `installedVersion` / `sourceVersion` from the SKILL.md front-matter
   `metadata.version`, `versionStatus` current · update-available · ahead-of-source · not-installed · pre-versioning ·
   unversioned; `--apply` adds `installedAfter` / `statusAfter`, a self re-run `installedBefore`), `files[]`, `summary` (files per status: `new` · `updated` · `current` · `local_only` · `skipped` · `missing_in_source`), `applied[]`, `localOnlySkills`, `replace` (the plan + `confirmText`), `mcp`, `tools`, `reloadRequired`. Pass the
   `--check` output file to `validate-setup.mjs --sync-report` so the `Skills current` row is
   measured, not guessed.

## Plugin install

The same skills are also delivered as the Claude Code plugin `link-qc` (built from the source repository by
`plugin/build-plugin.mjs`). The scripts decide which delivery is in use from where they run (`lib.mjs`
`scanPluginInstall`) — never from a flag: preflight reports `suite.install: plugin` + `suite.plugin` (name, version),
and `sync-qa-skills.mjs` reports `install.mode: plugin`.

* **Nothing is downloaded or copied.** No source fetch, no `.claude/skills/` folder, no command file, no replace
  plan (`replace.needsConfirmation` is false — the replace question is never asked), no legacy removal. `--check` /
  `--apply` cover only the `.mcp.json` migration (step 5) and, with `--tools`, the optional tools (step 6).
* **Updates** arrive through the plugin system (`/plugin`, or automatically when auto-update is on) and show the
  plugin's what's-new notice at the next session start. Never tell a plugin user to run a skills download.
* **Validation rows:** `QA Skills` is measured on the plugin's skills folder and names the plugin version; `Skills
  current` and `sync-skills cmd` are replaced by ONE row, `Skill delivery` (PASS; WARN when the project still holds
  copies of our skill folders — `suite.projectCopies` — because each of those skills is then listed twice and the
  project copy is the stale one). Skill 0 reports those folders and deletes them only when the user says so.
* The plugin's `/sync-skills` command (`/link-qc:sync-skills`) is the same thin wrapper for the two remaining jobs.

After any `SKILL.md` or the command changed: tell the user to reload the Claude Code session;
do not claim a newly installed skill is available until the environment lists it.

Steering documents are **not** synced by this script. To fetch the source repo's
`docs/steering/` tree for a missing L1/L2 (see `steering-governance.md`), extend the sparse
checkout in a temp clone: `git -C <tmp> sparse-checkout set .claude/skills .claude/commands docs/steering`.
