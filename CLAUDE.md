# CLAUDE.md

Guidance for Claude Code when working **inside this repository**.

## What this repo is

`Link_AI_Pro` is the **canonical source** for a suite of Claude Code QA skills that carry a User
Story from requirement review → manual test cases (design) → optional live validation →
implementation audit → Azure DevOps publishing → Playwright automation. It contains **no
application code, no build and no application test suite** — the deliverable is
prompt/instruction content plus zero-dependency Node scripts (five `.mjs` + two pairs of user-run
shell scripts under skill 1, five under skill 5, and the review-page renderer + its self-test
mirrored under skills 3 and 4). The root `package.json` / `tsconfig.json` / `.gitignore` are AUTHORING tooling only
(devDependencies `@types/node`, `@playwright/test`, `typescript` so the editor and `npm run typecheck` check skill 5's
`assets/*.template.ts` and the `api-db` / `admission` harness fixtures — `moduleSuffixes` + `rootDirs` map the consumer
layout `helpers/{name}` → `assets/{name}.template.ts`); never synced, never a dependency of a skill script, `node_modules/`
ignored. After a clone: `npm install` once.

Consumer projects pull the skills from here with `/sync-skills`. Nothing project-specific ever
belongs in this repo. The sync set is `SKILLS` in `lib.mjs`: nineteen folders named `link-qc-{N}-{purpose}` in
test-cycle order — 1 setup, 2 review, 3 / 4 manual TCs and their live validation (3L and 4L: the single-file twins of 3 and 4 — a lite twin carries its main skill's number + `L`), 5 automation,
5L the lightweight automation twin of 5 (single file, no scripts), 6 UI audit (beside the chain, gates nothing), 7-9 the optional Azure loop (TC outcomes, two-way bug sync,
retest), 10 white-box, 11 business rules, 12 the ADHD chat output style (beside the chain, chat only,
writes nothing), 13 the manual CLI run (report only; was `link-qc-5b-test-run-manual-cli`, prose still calls it "5b"),
14 the visual planner (a plan / spec → interactive HTML breakdown, beside the chain), 15 the Azure DevOps self-hosted agent setup
(this Windows machine becomes a pipeline agent) and 16 the Classic pipeline that runs the automation in Azure DevOps (both beside the chain,
optional, gate nothing — the number 15 once belonged to the Workbench app, never released as a skill). Every folder name equals its frontmatter `name`. Prose says
"skill N" with these numbers; earlier folder names live only in `SKILL_RENAMES` (consumer migration). **Renumbered 2026-12-03 (user
decision):** the publish skill (the old skill 4, `link-qc-4-publish-test-cases-azure`) was deleted — publishing to Azure DevOps is done by the
Link QC Workbench app, and `SKILL_RENAMES` maps its folder to `null` (retired: never downloaded again, removed from a consumer project by the next
sync); the validator took number 4 (was 3c); the lite twins were renamed 3-lite → 3L, 3c-lite → 4L, 5c → 5L. In older text and in documents
stamped before that date "3c" means skill 4, and "the publisher" in the skills means the Workbench app.

**Two worlds — don't confuse them:**

| | This repo (authoring) | A consumer project (runtime) |
|---|---|---|
| Content | `.claude/skills/`, `.claude/commands/`, `docs/steering/` | `Testing/`, `docs/steering/`, `.mcp.json`, synced `.claude/skills/` |
| Your job here | edit skill instructions, scripts, templates | run the skills |

Paths like `Testing/qa-manifest.json`, `Testing/project-learning.md`,
`Testing/Requirements/US-{id}-{name}/` described throughout the skills refer to the **consumer
project**, not to this repo. Do not create them here.

## Layout

```
.claude/
  skills/
    link-qc-1-generate-update-testing-structure/   QA foundation: audit / repair / restructure
      SKILL.md INPUT.txt references/ (10, incl. azure-mcp-troubleshooting.md — CANONICAL, mirrored in 2, 3, 5, 7, 8, 9, 11) scripts/ (4 .mjs + selftest.mjs + fixtures/mcp/ + set-azure-devops-pat + check-azure-devops-pat + set-playwright-secrets .ps1/.sh) assets/ (4 templates + mcp-launchers/azure-devops-attachments.cjs)
    link-qc-2-review-requirements/                 story/spec → REQ-*.md + review
    link-qc-3-generate-manual-test-cases/          manual TCs (EN/AR), DESIGN ONLY, rendered HTML review page (human gate)
      SKILL.md INPUT.txt references/ (8) scripts/ (render-tc-review, selftest, fixtures/) assets/ (2: tc-review body partial + report-shell — the one general HTML page, shared with skill 5)
    link-qc-3L-generate-manual-test-cases-lite/     lightweight twin of 3: manual TCs in one pass from ONE SKILL.md — no renderer, no HTML page; same TEST-CASES / TEST-DATA format, learning section of skill 3
      SKILL.md only — no INPUT.txt, references, scripts or assets
    link-qc-4-validate-manual-test-cases-cli/     OPTIONAL live validation of a TC doc on playwright-cli (no MCP), patches in place; NO scope gate (walks every TC) — the validator (3b, the Playwright MCP twin, was retired 2026-12-03)
      SKILL.md INPUT.txt references/ (12, incl. test-data-resolution.md) assets/ (template mirror) scripts/ = mirrors of skill 3's
    link-qc-4L-validate-manual-test-cases-cli-lite/ lightweight twin of skill 4: live validation through playwright-cli from ONE SKILL.md (no MCP, no scripts); patches the same files in place, learning section of skill 4
      SKILL.md only — no INPUT.txt, references, scripts or assets
    link-qc-5-test-run-automation/                 Playwright POM generation (automation inventory first) + staged run (one run-stage.mjs call and one message per stage, isolation check inside, inside the machine's capacity ledger and an environment lease) + targeted re-run of the TCs a fix touched (impact.mjs) + 2 script-decided compliance gates (check.mjs) + drafts → freeze → Checkpoint B → publish (run-data.mjs) + run acceptance
      SKILL.md (≈200 lines: orchestrator — workflow with activity names, every-activity rules, block index; `metadata.version` = the skill's semver) INPUT.txt references/ (20, one per activity: intake, results-and-evidence, azure-devops, code-generation, run-plan-and-config, open-questions, coverage, test-data-readiness, test-data-preparation, execution, final-run, structured-returns, compliance-checkpoints, automation-rules, code-craft, validator, run-report, scratch-investigation, azure-mcp-troubleshooting, api-db (3.0 — loaded only for a document with `[API]` / `[DB]` lines) — plus rule-registry.md, the maintainers' one-home-per-rule map, expected-differences.md, the 1.2.0 → 2.0 gate parity register, and schemas/script-payloads.md, loaded by no activity) scripts/ (38 + fixtures/: the 36 below plus tc-hash — mirror of skill 4's — and selftest-tc-hash) assets/ (18: run-report body partial + report-shell mirror, 16 *.template.ts copied into consumer projects)
    link-qc-13-test-run-manual-cli/                (was link-qc-5b-…) manual twin of 5: every TC of an APPROVED document run in full through playwright-cli (no MCP), smoke gate without heal, `AI Oracle` TCs judged by rubric; writes skill 5's report set into skill 5's story folder — report only, gates nothing
      SKILL.md INPUT.txt references/ (10: intake, browser-cli, run-plan, execution-rules, test-data-preparation, ai-response-rules, run-report-manual, open-questions, learning-file, self-review) scripts/ (render-run-report, selftest-run-report, scan-lib + fixtures/run-report/ — mirrors of skill 5's; selftest-manual-run + fixtures/manual-run/ — 5b-only) assets/ (2: run-report body partial + report-shell — mirrors)
    link-qc-5L-test-run-automation-lite/           lightweight twin of 5: approved TCs → POM automation → smoke / positive / negative behind the 30 % gate → markdown run + bug report, from ONE SKILL.md (no scripts, no subagents, no HTML page)
      SKILL.md only — no INPUT.txt, references, scripts or assets
    link-qc-6-ui-testing/                          visual UI audit of one implemented screen vs its design (Playwright MCP; optional Figma MCP) or, with no design, vs tokens / consistency / WCAG / RTL — beside the chain, gates nothing
      SKILL.md (≈420 lines, orchestrator) INPUT.txt references/ (10: capture-and-files, no-design-audit, measurement-passes, coverage-passes, bug-metadata, annotation, annotation-fallback, report-template, learning-and-coverage-index, second-round) — no scripts
    link-qc-7-sync-tc-status-to-azure/             Azure loop: latest TC outcomes → ONE Test Plan run (cloud test-plan tools; otherwise NOT_RUN) — SKILL.md INPUT.txt references/qc-contract.md (mirror)
    link-qc-8-sync-bugs-azure/                     Azure loop: two-way bug sync, direction gate (md → Azure creates + pushes · Azure → md pulls · both), ADO-BUG-MAP.md ledger; evidence attached through the contract's capability ladder after the §6b identity check, verified by read-back
      SKILL.md INPUT.txt references/ (qc-contract.md — CANONICAL copy, md-to-azure.md, azure-to-md.md)
    link-qc-9-retesting/                           Azure loop: retest bugs — automated TCs re-run from skill 5's code (run-stage.mjs), the rest through playwright-cli, never the Playwright MCP; the LATEST run-report phase updated in place (pass rate); close / reopen in Azure, THEN the evidence upload; incidental bugs; its own environment lease + one session hold per playwright-cli browser through skill 5's capacity.mjs — SKILL.md INPUT.txt references/ (qc-contract.md mirror, automation-rerun.md, browser-cli.md, report-update.md, coordination.md)
    link-qc-10-white-box-testing/                  code audit against a requirement
    link-qc-11-discover-business-rules/            code-enforced rules (EARS) not in the spec
    link-qc-12-adhd-output-style/                  ADHD chat output style + QA-pipeline overlay (was `i-have-adhd`); chat only, writes no file
      SKILL.md INPUT.txt references/qa-pipeline.md — no scripts, no learning section, no MCP
    link-qc-14-visualplanner/                      plan / spec / PRD → one interactive HTML breakdown beside the document (optional Egyptian Arabic, in-page answers + comments; Save writes answers to clarification_register.md, the plan, or nowhere) — beside the chain, gates nothing
      SKILL.md INPUT.txt README.md references/ (3: arabic-egyptian, design-system, interactive-elements) scripts/ (launch.ps1 / .sh, page-tool.mjs, selftest.mjs) assets/ (review-system.css / .js)
    link-qc-15-azure-self-hosted-agent-setup/      this Windows machine → an Azure DevOps self-hosted pipeline agent (PowerShell; pool list / create, verified download, Windows service, online check, troubleshoot, remove) — beside the chain, gates nothing; REST with the suite's PAT
      SKILL.md (`metadata.version`) INPUT.txt README.md references/ (3: pat-and-permissions, troubleshooting, smoke-test-pipeline.yml) scripts/ (AzDoAgent.Common.psm1 + 10 .ps1) — no assets, no learning section, no MCP
    link-qc-16-azure-classic-playwright-pipeline/  an Azure DevOps CLASSIC build pipeline (never YAML) that runs the Playwright automation on an agent pool: variable group per environment, TestModule, reruns of failed tests behind a threshold, Tests tab + HTML report, Production gate — beside the chain, gates nothing; REST with the suite's PAT
      SKILL.md (`metadata.version`) INPUT.txt README.md references/ (6, incl. suite-automation.md — the CI profile of skill 5's automation) scripts/ (azdo, check-permissions, inspect-repo, build-definition, lib/pat.mjs, selftest.mjs + fixtures/) assets/ci/ (the files copied into the consumer's {automation root}/ci/)
    find-skills/                           helper skill (not part of the sync set)
  commands/sync-skills.md                  thin wrapper over scripts/sync-qa-skills.mjs
  agents/                                  empty
docs/steering/                             L1 / L2 / L3 quality-authority documents
README.md                                  the full user-facing documentation — keep it current
plugin/                                    the Claude Code plugin `link-qc` — manifest, tester release notes, what's-new hook, build + self-test (its output goes to `~/.link-ai-pro/plugin-build/`, outside the repository)
```

Every skill folder has `SKILL.md` (what Claude follows) and `INPUT.txt` (what the user must
provide / gets back). Read `README.md` for the pipeline diagram and the shared conventions; it is
the most complete description of the system and is treated as part of the product.

## Scripts

Node ≥ 18, ESM, zero dependencies, read-only, result returned as a JSON payload (`--pretty` for
human output). Skill 1 owns the project-setup scripts; skill 5 owns the canonical TC hash,
the automation-code validator and the one runner,
`run-stage.mjs` — the only script that starts a process (the consumer project's Playwright); it
writes only under the story's `artifacts/` and appends to the run's progress log.

### `skills/link-qc-1-generate-update-testing-structure/scripts/`

The three `.mjs` entry points always exit 0 — the result lives in the payload; `selftest.mjs` is
the harness and exits non-zero on mismatch.

```bash
node .claude/skills/link-qc-1-generate-update-testing-structure/scripts/preflight.mjs      --root <project> --pretty
node .claude/skills/link-qc-1-generate-update-testing-structure/scripts/validate-setup.mjs --root <project> --pretty [--mcp k=PASS,…] [--sync-report x.json]
node .claude/skills/link-qc-1-generate-update-testing-structure/scripts/sync-qa-skills.mjs --check|--apply --pretty [--target <dir>] [--only <skill>]… [--replace --yes | --force] [--no-mcp] [--tools] [--branch main]
node .claude/skills/link-qc-1-generate-update-testing-structure/scripts/selftest.mjs --pretty
```

- `lib.mjs` holds every shared scanner and **all the canonical constants** (`SKILLS`,
  `TESTING_FOLDERS`, `STEERING_CANONICAL`, `LEARNING_*`, `MCP_REQUIRED`, `DOCX_*`, `MANIFEST`).
  Change a name there first, then everywhere it is echoed in prose.
- **Skill versions** (`skillVersion` / `compareSemver` / `versionStatus` in `lib.mjs`): the ONE source of a
  skill's version is its SKILL.md front-matter `metadata:` → `version: "x.y.z"` (Agent Skills form; only skill 5
  declares one besides the two pipeline skills (15 — 1.0.1, 16 — 1.0.0) — 3.5.0; 5L carries its own, 1.7.0). `sync-qa-skills.mjs` reports `versions[]` (installed vs source, `versionStatus` current ·
  update-available · ahead-of-source · not-installed · pre-versioning · unversioned; `--apply` adds
  `installedAfter` / `statusAfter`, a self re-run `installedBefore`); `scanSuite().versions` feeds the
  `QA Skills` row and a version behind the source makes `Skills current` WARN. Bump rule: **MAJOR** — a
  consumer must change something or an existing delivery stops passing (a flag, script, output file or
  schema such as `skill5-run-stage/1` / `skill6-run/1` / the report shape / the folder whitelist removed or
  renamed, stricter gate semantics, a newly required input or MCP server); **MINOR** — a backward-compatible
  capability (new flag, script, reference, optional field); **PATCH** — wording, token trimming, pointer
  fixes, a script fix with unchanged contracts. Bump in the same change and name `link-qc-5 x.y.z` in
  the CHANGELOG entry.
- `sync-qa-skills.mjs` **refuses to run when the git origin is this repo** — use `git pull` here.
  It is the single implementation of sync; `sync-skills.md` must stay a wrapper and never
  re-describe the algorithm in prose.
- **Clean replace** (`--apply --replace --yes`): deletes each of OUR skill folders (`SKILLS` + legacy
  `SKILL_RENAMES`) and re-downloads it whole (staged, old folder restored on failure), and overwrites
  `sync-skills.md`; local edits and extra files in those folders are lost. `planReplace()` in `lib.mjs` is
  the only decider — any other skill folder is `keep`, a folder missing in the source is `refused`. The
  script refuses `--replace` without `--yes`; `/sync-skills` and skill 1 (Mode B / C / new) ask ONCE with
  `replace.confirmText` (`REPLACE_WARNING`) from `--check` — Replace / Update only / Cancel. Scope is the
  skill folders + the command only: `.mcp.json`, `.gitignore`, tools and every other file keep the normal
  sync behaviour.
- `check-azure-devops-pat.ps1` / `.sh` are likewise user-run diagnostics (guide §0): five booleans
  about `AZURE_DEVOPS_PAT_B64` (user-scope set, in this process, equal, valid base64, decodes with
  a leading `:`) and the one-line fix for the first failing check — never the value, its length
  or any part of it.
- `set-azure-devops-pat.ps1` / `.sh` are run by the *user* in their own terminal; one prompt
  stores BOTH `AZURE_DEVOPS_PAT_B64 = base64(":" + PAT)` (cloud server) and `AZURE_DEVOPS_PAT`
  (raw, self-hosted server) as user-level env vars. Never handle the token. A new env var
  reaches an MCP server only after VS Code is **fully quit and relaunched** — every doc says
  that, never "reopen / reconnect".
- **Azure DevOps hosting** (`detectAdoHosting` in `lib.mjs`, `ADO_*` / `PAT_VAR_*` constants):
  `dev.azure.com` / `*.visualstudio.com` → cloud → `@azure-devops/mcp` +
  `${AZURE_DEVOPS_PAT_B64}`; any other host → self-hosted → `@tiberriver256/mcp-server-azure-devops`
  + `AZURE_DEVOPS_ORG_URL` / `AUTH_METHOD=pat` / `${AZURE_DEVOPS_PAT}` / `DEFAULT_PROJECT`
  (the `_self_hosted_azure_devops_server` block of the template, written under the same key
  `azure-devops`; no test plan / suite tools). `scanMcp().azureDevops` reads the entry
  (package, referenced PAT variable, `inlinePat`), `scanPat(name)` checks whichever variable the
  entry references (`sessionMissing` = saved on the machine but not in this process), and
  `applyMcpMigration` is the ONLY .mcp.json mutation the sync performs — never the
  `azure-devops` entry. Templates and fixtures carry placeholders only (`devops.example.com`,
  `{ORG_URL}`, `{PROJECT_NAME}`) — never a project's real host, collection or project.
- **Azure DevOps attachments server** (`ADO_ATTACHMENTS_*` constants, `inspectAdoAttachmentsEntry`,
  `scanAdoAttachments` → `scanMcp().adoAttachments`; added 2026-10-13): the cloud server cannot upload
  a work-item attachment from disk, so every CLOUD project gets a second, optional entry
  `azure-devops-attachments` (`node .claude/mcp-launchers/azure-devops-attachments.cjs`, template block
  `_optional_azure_devops_attachments_server`, placeholders only, no PAT key) whose launcher runs the
  pinned `@tiberriver256/mcp-server-azure-devops@0.1.49` and derives `AZURE_DEVOPS_PAT` in memory from
  `AZURE_DEVOPS_PAT_B64` when the raw variable is absent. Skills 8 / 9 use it for
  `create_work_item_attachment` / `delete_work_item_attachment` ONLY. Self-hosted projects need
  nothing (their entry already uploads). The launcher asset lives in `assets/mcp-launchers/` and is
  copied by skill 1 Mode B to `.claude/mcp-launchers/` — outside the sync set, so `/sync-skills` never
  writes it; the scanner reports `launcherExists` / `launcherCurrent` (sha256 vs the asset, CRLF
  normalised) and the `Azure DevOps attachments MCP` row is WARN at worst (absent on cloud, launcher
  missing / not referenced / outdated, literal token) and PASS "not needed" on self-hosted. Bump the pin in
  `ADO_ATTACHMENTS_PACKAGE_PIN` AND the launcher together (selftest case 11 asserts they agree).
- `tc-hash.mjs` + `selftest-tc-hash.mjs` (skill 5's `scripts/`): the **canonical TC hash** (`tc-hash/1`) and its harness — the ONE copy in the
  suite since the publish skill was removed (CANONICAL banner; harness case 13 fails on a second copy; the Link QC Workbench app vendors it).
  The behaviour fields (Locale, Requirement, Preconditions, Steps, Expected Result, Data Oracle, Data effect, Shared data) with
  quoted literals kept byte-for-byte and only the text outside quotes normalised, plus a fingerprint of the referenced TEST-DATA rows
  (account role + note, item name + "Must look like", environment "What") — usernames, URL values, statuses, `Validation`, the evidence
  stamp, `Smoke`, `Automation Candidate`, `Tags` and `Description` never enter it; an `AI Oracle=` part ONLY when the optional field is
  present. `tcLayer(tc)` (`--layers`) derives a TC's layer — `ui` · `api` · `db` · `api+db` · `hybrid` · `unknown` — from its `[API]` / `[DB]`
  Steps markers; skill 3's renderer keeps a step-for-step copy. The close-out writes `automated_tc_sha256` with it
  for every TC that ran `full` coverage with PASS after Checkpoint B PASS, never for a `PARTIAL`
  TC. Regenerate the golden hash only for a deliberate change (bump `HASH_VERSION`).
- `selftest.mjs` (18 cases over `fixtures/mcp/`; case 17 the plugin install — `scanPluginInstall` by the scripts' own location, the suite read from the plugin, `Skill delivery`, a sync that fetches and writes nothing; case 16 the automation type definitions — `scanAutomationTypes` and the `Automation types` row; case 15 the execution limits — `scanExecutionLimits` (the coordination directory, the Auto ceiling on a fixed host with `config.json` as its bound, the fallback, a saved `QA_LEDGER`, lower-only overrides, `QA_LEDGER=off` = exclusive, a torn ledger) and the `Execution limits` / `Coordination directory` rows, constants checked against skill 5's `capacity.mjs`; case 8 `planReplace` — only our folders replaced / removed; cases 9-12 the optional attachments server: scanner states, migration guard, launcher asset, the validator row on scratch roots; case 13 skill versions: the `metadata.version` parser, semver compare, the status matrix, `scanSuite().versions` and the two validate-setup rows; case 14 the sync arguments: every repeated `--only` (`argValues` — `parseArgs` keeps the last) and the `summary` keys (`syncSummary`: `missing_in_source`, `local_only`)) **exits non-zero on mismatch by design**: the
  sync guard (azure-devops and azure-devops-attachments byte-identical, cloud and self-hosted), the plan never naming
  either, `detectAdoHosting`, `scanMcp` inline-token detection, `scanPat` session-vs-machine
  (probe-injected, never the registry) and the template's placeholder-only check. Run it after
  any change to `lib.mjs`, the template, the launcher asset or the PAT handling.
- **Automation type definitions** (`AUTOMATION_DEV_PACKAGES` = `@types/node` + `typescript`, `scanAutomationTypes` →
  preflight `automationTypes`, row `Automation types`, WARN at worst): skill 5's helpers import `node:*` and read
  `process.env`, and its Checkpoint A runs the project's `tsc --noEmit`; the scanner finds the automation root (manifest
  `paths.automationRoot` → `Testing/Automation` → root) and needs each package declared AND installed (`node_modules`
  searched upward, never above the project root); only a Playwright project counts. Mode B/C/new installs the missing ones
  in the automation root (`npm install --save-dev …`, normal permission flow, `toolchain.md`). Selftest case 16.
- `set-playwright-secrets.ps1` / `.sh` (optional, skills 4, 5b and 9) are likewise user-run: per-role
  `{ROLE}_USER` / `{ROLE}_PASSWORD` lines in `~/.link-ai-pro/playwright-secrets.env` and the
  user-level `PLAYWRIGHT_MCP_SECRETS_FILE` pointing at it. `scanExecutionLimits` (rows `Execution limits` /
  `Coordination directory`, `references/toolchain.md` "Execution limits") reads skills 5 / 9's machine ceiling and
  coordination directory with skill 5's rules — read-only; skill 1 never writes `config.json` or raises a limit, and
  this is separate from the pending B17 permission allow rules. `scanBrowserSecrets` checks existence
  only; nothing in this repo ever reads the file.
- `sync-qa-skills.mjs --apply --tools` (opt-in) installs `@playwright/cli` globally, runs
  `playwright-cli install-browser` and adds `.playwright-cli/` to `.gitignore` (skills 4, 5b and 9), and
  runs `<python> -m pip install pillow numpy` **only when `scanPython` found an interpreter**
  (link-qc-6-ui-testing's static-image annotation; the interpreter itself is never installed) — the only
  machine-level installs the suite performs; `planTools()` in `lib.mjs` is the single read-only
  plan shared with `preflight.mjs` / `validate-setup.mjs` (rows `Playwright CLI*` and
  `Python + Pillow` WARN at worst). None of it is a prerequisite for any other skill;
  `--check` only reports.
- MCP servers: `MCP_REQUIRED` (`playwright`, `azure-devops`, `docx`) are FAIL when missing;
  `MCP_OPTIONAL` (`figma`, link-qc-6-ui-testing only — Figma's hosted server at `FIGMA_MCP_URL`, `"type":
  "http"`, OAuth through `/mcp`, never a token in a file) is reported under `mcp.optional` and
  its `Figma MCP` row is WARN at worst. The template keeps it under
  `_optional_figma_server_for_qc_ui`; skill 1 adds it only on request. `MCP_OPTIONAL` also lists
  `azure-devops-attachments` (cloud projects only, added with every cloud entry without asking — see
  the attachments bullet above); its row is WARN at worst too.

### `skills/link-qc-5-test-run-automation/scripts/`

```bash
node .claude/skills/link-qc-5-test-run-automation/scripts/validate-automation.mjs --root <project> --pretty [--files a,b] [--tc-ids <csv|file>] [--req-ids <csv|file>] [--inventory <automation-inventory.md>] [--require-steps] [--summary --out <full.json>] [--page-scan] [--strict]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/tc-hash.mjs --tc <TEST-CASES md> [--data <TEST-DATA md>] [--ids a,b] --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-tc-hash.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/render-run-report.mjs --report <TEST-RUN-REPORT-{feature}.md> [--bugs <BUG-REPORT-{feature}.md>] [--runs <dir>] [--base <story folder>] [--gate <.runs/phase-N.checkpoint-B.json>] [--out <html>] [--write] [--force] [--strict] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/watchdog.mjs --plan <group-or-run-plan.json> [--group <name>] --heartbeat <jsonl> [--results <jsonl>] [--now <ISO>] [--grace <ms>] [--silence <ms>] [--silence-mode active|shadow] [--stop-reason <text>] [--out <watchdog.json>] [--write] [--strict] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-watchdog.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/run-stage.mjs --run-file <.runs/phase-N.json> --stage setup|smoke|positive|negative --run first|rerun --stage-tcs <TC,…> --ceilings <group=ms,…|auto> [--timeouts <timeouts.ts>] [--grace <ms>] --log <progress log> --project <name> --cwd <automation root> [--spec <files>] [--groups <names>] [--tcs <TC,…>] [--burn-in <TC,…>] [--extra repeat-each=N,last-failed,workers=N] [--cooldown <ms>] [--cooldown-max <ms>] [--max-wait <ms>] [--label <text>] [--headless] [--cli <cli.js>] [--cmd "<run command>"] [--stage-json-source <path>] [--env-id <id>] [--no-ledger] [--capacity-dir <dir>] [--silence <ms>] [--timeouts-mode active|shadow] [--scheduler auto|groups|dispatch] [--telemetry] [--units <parallel-plan.json>] [--screenshot-policy all|failed|none] [--strict] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/run-stage.mjs reclaim [--capacity-dir <dir>] [--dry-run]
node .claude/skills/link-qc-5-test-run-automation/scripts/run-stage.mjs preflight --run-file <.runs/phase-N.json> --cwd <automation root> [--root <project>] [--env-id <id>] [--probe-url <url>] [--workers N] [--cli <cli.js>] [--headless]
node .claude/skills/link-qc-5-test-run-automation/scripts/project-env.mjs [--root <project>] [--automation-root <dir>] [--config <file>] [--cli <cli.js>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-run-stage.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/capacity.mjs status|config|sweep|reclaim [--dry-run] [--capacity-dir <dir>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/capacity.mjs lease acquire --env <url,…> [--test-data <TEST-DATA md>] [--aliases a=b,…] --run-file <f> [--run-id <id>] [--wait <ms>] [--no-dns] | lease status|release (--env <…> | --env-id <id>) [--run-file <f>] [--quiet-ms <ms>]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-capacity.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/parallel-plan.mjs --root <automation root> [--spec a,b] [--tc <TEST-CASES md>] [--data <TEST-DATA md>] [--learning <md>] [--run-file <.runs/phase-N.json>] [--stage smoke|positive|negative] [--ceiling N] [--out <file>] [--strict] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-parallel-plan.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-dispatch.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-redact.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-api-db.mjs --pretty   (needs a local Playwright test runner — QA_PLAYWRIGHT_DIR; NOT_RUN, exit 3, without one)
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-admission.mjs --pretty   (needs a local Playwright test runner — QA_PLAYWRIGHT_DIR; NOT_RUN, exit 3, without one)
node .claude/skills/link-qc-5-test-run-automation/scripts/check.mjs checkpoint --checkpoint A|B --root <project> --results-root <dir> --phase N --files <a,b|@list> [--tc …] [--data …] [--req …] [--run-file …] [--inventory …] [--require-steps] [--lint] [--drafts <dir>] [--max-wait <ms>] [--member-reviews <json>] [--review <json>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/check.mjs snapshot|run|record|gate|carry|harness … [--max-wait <ms>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-check.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/run-data.mjs merge|report|readiness|handoff|verify|acceptance|judge --run-file <run file or its draft> [--write] [--snapshot <id>] [--judgements <json>] | draft-init|publish --results-root <dir> --phase N [--feature f] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/run-data.mjs finalize --results-root <dir> --phase N [--feature f] --root <project> --files <a,b|@list> [--tc …] [--data …] [--req …] [--inventory …] [--require-steps] [--lint] [--judgements <json>] [--member-reviews <json>] [--review <json>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-run-data.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/coverage.mjs --judgements <json> [--run-file <f>] [--tc-doc <md>] [--target <pct>] [--target-source L3|default] [--mechanism <m>] [--override] [--write] [--strict] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-coverage.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/impact.mjs fingerprint|select|reverse --root <automation root> [--spec <files>] [--tcs <TC,…>] [--files <changed,…>] [--progress <results_root>/artifacts/progress] [--run-file <.runs/phase-N.json>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-impact.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/config-inventory.mjs [reconcile] --root <project> [--automation-root <dir>] [--results-root <dir>] [--run-file <f>] [--apply] --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-config-inventory.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/scratch.mjs run --root <automation root> --spec <root>/test-results/qa-scratch/<name>.spec.ts [--config <shared config>] [--project <name>] [--grep <text>] [--timeout <ms>] [--headless] [--results-root <dir>] [--cli <cli.js>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/scratch.mjs clean --root <automation root> [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-scratch.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-references.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/cli-heal.mjs start|record|status --results-root <story folder> [--cwd <automation root> --tc <TC-ID>] [--result fixed --root-cause "<text>" --files <a,b> | --result skipped --reason <code> [--note <text>]] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-cli-heal.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/profile-run.mjs [--transcript <session.jsonl>] [--windows <fromISO>..<toISO>[=label],…] [--progress <results_root>/artifacts/progress] [--hang-ms <ms>] [--login-pattern <regex>] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-profile-run.mjs --pretty
```

- `scan-lib.mjs` is the text engine (comment/string stripper that preserves line numbers, brace
  balancing, relative-import resolution, sha256). It is **self-contained** — never import skill
  1's `lib.mjs` across skill folders, because `/sync-skills` copies one skill folder at a time;
  `parseArgs` and `print` are copied verbatim and must stay behaviourally identical. Its `walk` skips dependency /
  generated folders AND skill installations (`.claude`, `.agents`, `.codex`, `.cursor`, `.windsurf`, any folder holding a
  `SKILL.md`) — a synced skill's fixtures are never project code (3.1; the 5b mirror carries the same file).
- `project-env.mjs` (3.1, skill-5-only — never imported by 5b) is where the consumer project's OWN tools and config are:
  `resolvePackage` / `resolveBin` / `resolvePlaywrightCli` (Node resolution from the automation root, then every
  `node_modules` upward; an explicit `--cli` that does not exist is an error, never replaced), `isExcludedDir` /
  `walkProject` (dependency / generated folders and skill installations excluded) and `resolveSharedConfig` (explicit →
  `qa-manifest.json` `framework.configFile` → the automation root's `playwright.config.*` → a `playwright test` package
  script's `--config` → the project root; a candidate must import `@playwright/test` and export a config; several →
  `ambiguous[]`, never a pick). Imported by run-stage, check, scratch, config-inventory; its CLI is a read-only diagnostic.
  The one contract: `references/schemas/paths-and-evidence.md`.
- `validate-automation.mjs` is a **screen, not a judge**. It is deliberately not a parser: what a
  token scan cannot decide is emitted at severity `review` and left to semantic review, never
  guessed. Default exit 0; `--strict` maps the gate (FAIL 1 · BLOCKED 2 · NOT_RUN 3) for CI.
  Rule ids, severities and the documented limits live in the script (`RULES`, `LIMITS` → the payload's
  `limits[]`); `references/validator.md` keeps only the exemptible / non-exemptible split, the gate and
  how to act on each outcome — change it when a rule's exemptibility or severity changes. `pom-duplicate-page` (severity `review`)
  reports two page classes that look like the same page (normalised class name, identical
  `goto` / URL literal, or ≥ 2 identical locator strings) across the WHOLE automation root; with
  `--inventory <automation-inventory.md>` a pair covered by a decision row becomes
  `pom-duplicate-page-decided` (info). Matching only produces candidates — the decision table is
  the verdict. An undecided pair is the ONE review item that moves the scanner gate itself to
  BLOCKED (`--strict` exit 2; documented in `validator.md`), so an unaddressed candidate can never
  pass Checkpoint A / B. `--summary` prints a compact payload (gate, counts, at most 20 open items) and `--out`
  writes the full one — the gate is the same by construction (`summarize()`); `--page-scan` is the
  `<automation_inventory>` discovery digest (`pageScanDigest()`). Six stricter rules ship at the staged
  severity `review` (they never move the scanner gate): `constant-redeclared` (item 6), `empty-catch` (28),
  `timeout-literal` (43), `console-guard-missing` (46a), `network-guard-missing` (49), `admission-contract`
  (25a / 47 — only when the automation root has `helpers/admission.*`); `RULE_CHECKS` maps every rule id to its
  compliance item(s) and `check.mjs` imports it.
- `selftest.mjs` **exits non-zero on mismatch by design** (it is a harness, not a reporting
  script). Run it after any validator change. Its 31 cases (27-31: the 3.0 test layers — classification, the API / DB
  spec rules, the backend member pass, `layer-mismatch` / `layer-unresolved`, the layer payload — over
  `fixtures/layers/` and `fixtures/layers-bad/`) include the false-PASS guards
  and, for the three timing rules (`wait-network-idle`, `positional-unscoped`, `step-missing`
  behind `--require-steps`), true positives, false-positive guards and false-negative guards on
  `timing*.fixture.ts`; cases 19-26 cover `--summary` ≡ full gate, `--page-scan`, and the six staged rules (TP /
  FP / FN fixtures under `fixtures/b8/`); when adding a rule, add the fixture case with it. The fingerprint hashes
  one hop of each config's relative imports (`timeouts.ts`) — case 17.
- `watchdog.mjs` is the freeze decision + result reconstruction for one stage command: it reads
  the heartbeat (`helpers/steps.ts`) and the incremental results (`helpers/progress-reporter.ts`)
  and declares a worker `FROZEN` when an open step (a STACK per worker — a nested step never hides its parent) is past
  its OWN FIXED deadline + grace (progress never extends a deadline) while the worker is still in that test (no newer
  test-start / test-end / teardown / console-report, no newer result) — console silence and a stale stage JSON never
  count. Dry-run by default; `--write` produces the `*.watchdog.json` (completed / interrupted / not_started). A
  heartbeat `tc` of a test covering several TCs ("TC-01,TC-02") counts for each; `--stop-reason` names a non-freeze
  stop (run-stage's outer-ceiling kill) in the reasons. The helpers' informational heartbeats (`admission-wait`,
  `rate-wait`, `stall`, `teardown`, `console-report`, `deferred`) are never a step and never progress of one;
  `--silence <ms>` (a step's own `silence_ms` first) adds the silence rule — a LONG step without MEANINGFUL progress
  (`meaningful: true`, or a legacy note whose n/m counter rose; changed text, timestamps, polling never count) past
  silence + grace — declared FROZEN (`--silence-mode active`, the DEFAULT, `rule: silence`) or only reported in
  `would_freeze[]` (`shadow`); an open admission / rate-limit wait is never a UI stall but FROZEN past its own
  `budget_ms` + grace (`rule: wait-budget`). The written file's shape is unchanged (golden; a deadline freeze carries no
  `rule`). It is imported by `run-stage.mjs`, never polled by the model. `selftest-watchdog.mjs` (15 cases, golden
  under `fixtures/watchdog/golden/`) exits non-zero on mismatch.
- `run-stage.mjs` 3.1: `preflight` (one compact readiness answer — verdict ready / restricted / blocked, environment
  GET, lease, capacity, workers, coordination, display, Playwright CLI, shared config — launches nothing); the CLI
  resolved by `project-env.mjs`; insufficient capacity → BLOCKED before side effects, exclusive mode admits on host
  memory; two outputs per command — a concise live log (▶ / ✓ / ✗ / ⏸ lines from the heartbeats) and
  `artifacts/diagnostics/phase-N/{command}/playwright-output.log` (the full output); status.json per-worker TC + start,
  done counts, waits; `PW_SCREENSHOTS` on every command from the run file's `delivery.screenshots` (`--screenshot-policy`
  overrides it for one call — skill 9 passes `all`; `screenshotPolicyOf`), read by the project's evidence helper. It runs ONE stage of a run (`--stage setup|smoke|positive|negative`, `--run
  first|rerun` — `final` is refused: the clean full re-run was removed): every run-plan group of that
  stage in plan order (after `run_plan_adjustments[]`), one Playwright command per group plus a
  `--burn-in` command for healed TCs (workers 1, `--repeat-each=3`, ceiling × 3, any failing repeat =
  FAIL) (the project's `cli.js` without a shell by default; ONE lookahead `--grep` with tag-end guards;
  `--reporter` / `--config` / `--retries` refused), the `PW_*` environment per command (incl.
  `PW_RATE_LIMIT_FILE` / `PW_RATE_LIMIT_STATE` / `PW_RATE_LIMITS`), the next free `-attempt{n}` per
  COMMAND, a stage-filtered group file for the watchdog, `watchdog.run()` every `--interval`
  (a kill of the process tree only on `FROZEN`, or past `PW_GLOBAL_TIMEOUT` + margin as an
  outer-ceiling stop), the per-command freshness gate (`FRESHNESS_FAILED` stops the stage), a
  tailable progress log (line output, 30 s status lines, credential-looking lines withheld) and ONE
  compact payload + `artifacts/progress/{run}-{stage}-{seq}.summary.json` with the ready, phase-wide
  stage message (`update`). **Parallelism never changes a status:** a FAIL from a command that ran beside others —
  workers > 1, or a run that overlapped another command (dispatch's pool and unit children, each perhaps workers 1) — (or
  whose failing step's OWN request was throttled — 429, or 403 / 503 with rate-limit headers;
  matched by step title, time window for old helpers; never for an `expects-refusal` test) is re-run ALONE inside
  the same call — the isolation check: candidates without a refusal at once, refused ones after the server's
  deadline (never shortened or capped; `--cooldown` / `--cooldown-max` bound only a self-chosen, full-jitter
  backoff; beyond `--max-wait` the TC is deferred: NOT_RUN `not started: deferred until …`); pass alone =
  parallel interference (`interference[]` with a `cause` from evidence — `test_data_conflict` ·
  `possible_product_concurrency_defect` · `environment` · `unexplained`; the tests that overlapped it — in its own
  command and in every command running at the time — are re-run alone too), refused again = INCOMPLETE `rate_limited`, more than max(3, 30 %) failures = breaker, no isolation;
  a 503 + `Retry-After` without rate-limit headers is temporary unavailability, never throttling. Refusals cool
  down only their SCOPE (`service:` / `account:` / `endpoint:` in the admission file; the runner waits before the
  next command only when the project lacks `helpers/admission.ts`); workers are halved and the ceiling scaled
  only for environment-wide refusals. The helpers' non-verdicts map mechanically: SKIP + `admission-timeout` →
  NOT_RUN `not started: admission timeout (…)`; a worker that was not admitted throws `AdmissionRefusedError` from
  `workerAdmission` (so none of the worker fixtures / beforeAll hooks that depend on it run) → the same NOT_RUN, its
  serial followers too, never FAIL; SKIP + `rate-limit-deferred` → NOT_RUN `not started: deferred
  until …` (re-queued alone when due inside `--max-wait`), a `RateLimitWaitError` "wait budget exhausted" →
  INCOMPLETE `interrupted: wait budget exhausted (…)`; a serial-chain follower Playwright skipped is NOT_RUN `not
  started: depends on …`. Cumulative counts and the smoke gate are phase-wide (all summaries by start time; smoke
  fail % over the PASS + FAIL smoke TCs; none → `no_verdict` / NO VERDICT, and a first run's positive / negative is
  then refused). **Capacity (default on):** every command
  reserves its full `--workers` in `capacity.mjs`'s ledger under the machine ceiling (lower-only; lowered further
  when free memory / CPU admit fewer — recorded), is spawned through `ledger-exec.mjs` and released only when its
  tree is confirmed gone (`ledger.*` in the summary); a 2 s sampler publishes host pressure to
  `artifacts/progress/admission.json` (`PW_ADMISSION_FILE`; also `PW_UNIT_SCOPES`, `PW_UNIT_MAP`, `PW_LANE`,
  `PW_CANCEL_FILE`, `PW_DIAGNOSTICS_DIR`, `PW_ENV_ID`); not admitted within `--max-wait` → NOT_RUN `not started:
  admission timeout / host pressure`; `--env-id` must name a lease this run holds (else BLOCKED, NOT_RUN `not
  started: environment lease`) and moves the rate-limit book to the coordination directory. `--ceilings auto
  --timeouts timeouts.ts` does the documented ceiling arithmetic; `--grace` defaults to `watchdog_grace`, the silence
  limit to `stall.silence` (else min(3 × max(action, navigation, expect), 55 s)) and the silence rule is ACTIVE
  (`--timeouts-mode shadow` = rollback, `timeouts_shadow`); `proposals[]` carries ready `run_plan_adjustments[]`
  entries. **Scheduler `auto` (the default):** with the ledger on and `--units` an OK `skill5-parallel-plan/1` payload
  whose `inputs.fingerprint` (`parallel-plan.mjs readinessFingerprint`: code, TCs, TEST-DATA, learning file, run plan,
  environment) still matches — else re-planned in-process and written back (`scheduler.replanned`) — it DISPATCHES:
  the conflict-free pool in BATCHES (one multi-worker command per max(4 × workers, 8) TCs, reserved / released per
  batch, workers from the ramp, which records one sample per batch with its monotonic wall span), every restricted unit
  as its own child, run-alone / barrier units recorded `global` in `dispatch.timeline`; without that proof (no / BLOCKED
  / unrefreshable payload, ledger off, setup) every command runs with ONE worker (`scheduler.used: serial`,
  `scheduler.fallback`). `--scheduler groups` (explicit) runs the hand-built run plan; `--scheduler dispatch`
  (explicit) refuses instead of falling back. The last validated worker count per environment and browser kind is kept
  in `ramp.json` (a trial target only, never evidence). `display`: headed unless `--headless`, CI or no graphical
  desktop; `status.json` + one log line on every change of the active worker → TC map. `run-stage.mjs reclaim`
  (user-run) ends orphaned trees.
  Every summary carries the per-TC code fingerprint (`impact.mjs`, imported lazily; a failure there is
  a warning, never a stop) at call start and end. Every command gets its OWN Playwright outputDir
  (`artifacts/test-output/phase-{N}/{stage}-{group}[-attempt{n}]/`, `groups[].outputDir`) — Playwright wipes only
  that folder, so no later command deletes an earlier one's traces and failure screenshots; `pruneOutput` removes
  earlier phases' folders and the old flat layout at each call and keeps the phase's newest `OUTPUT_KEEP` (100,
  `output_pruned[]`); `--extra last-failed` gets the previous command's `.last-run.json` seeded. Every summary carries
  `host` (the ledger's 2 s sampler's minima / peaks — the ONE host sampler of a call); `telemetry` (`skill5-telemetry/1`)
  is OPT-IN (`--telemetry`; `--no-telemetry` is accepted, a no-op) and observe only: it reuses the sampler's readings
  and adds the running command's process tree (count, working set; PowerShell CIM on Windows, `ps` elsewhere) every
  `--tree-interval` (30 s); nothing reads it to decide anything. The model starts it as one background command per
  stage and never polls it. **`--no-ledger` / `QA_LEDGER=off` (the rollback switch) or no process listing never
  launch uncoordinated:** every command then takes an EXCLUSIVE reservation in the same ledger file (one Playwright
  command at a time on the machine, workers ≤ the ceiling; no pressure admission, no dispatch); an unwritable
  coordination directory or unreadable ledger → BLOCKED "no safe coordination", nothing started. **In both modes a
  command runs under `ledger-exec.mjs` and its reservation is released only on a FRESH process table that shows
  nothing it owns alive** (`capacity.mjs releaseConfirmed`): a browser that outlives its command — detached,
  re-parented, its parent ended — keeps the slots held and is stopped only when the table shows it with its recorded
  identity; no table → the slots stay held (`confirmed: none`), later commands wait, never launched beside it.
  `--units` for dispatch must be an OK `skill5-parallel-plan/1` payload with its conflict list. A lease is accepted
  for its run file under any run id (skill 9's own lease). `selftest-run-stage.mjs` (41 cases — 41 the 3.0 API / DB outcomes: helper refusals and no-verdicts mapped, the backend environment per command, record validation downgrading a PASS; every case without its own `--scheduler` runs the legacy `groups`; 40 the default `auto` → serial — over `fixtures/run-stage/` — a fake
  Playwright that filters `suite.json` with the real regexes and misbehaves on purpose: freeze with a
  grandchild process, quiet long step, malformed heartbeat, hang past the ceiling, missing / stale
  JSON, no tests, secret output, `0xC0000142`, failures only beside other tests, false passes, 429s
  with `Retry-After`, mass failure, a serial chain, flaky repeats, the fingerprint read back by `impact.mjs select`, an outputDir wiped per command like the real one,
  NO VERDICT, deferrals, the wait budget, admission timeouts, 503 / 5xx causes, environment-wide refusals; cases
  1-32 run with `QA_LEDGER=off` — exclusive execution in a throw-away `QA_CAPACITY_DIR` — and, with
  `QA_LEDGER_SELFTEST=on` (the ledger-enabled variant — run BOTH before a commit), the same 32 cases with the ledger on;
  either way on fixed host readings (`QA_CAPACITY_HOST_FIXTURE`) and a fixed process table, so no result depends on this
  machine's free memory; 33-39 use the real process listing in temp directories — the ledger and scarce-memory lowering,
  the lease, dispatch (the 2-worker pool consumes ONE reservation), 36 the rollback hard cap, 37 skill 9's call shapes
  beside skill 5, 38 a browser that outlives its command and a failed listing, 39 two single-worker dispatch units side
  by side: the failure beside the other command and the other command's overlapping pass both re-run alone; 27 also
  covers a refused worker) exits non-zero on mismatch; the watchdog
  timing cases (3, 4, 26, 31) assume an otherwise idle machine — run the harnesses one after another. The
  consumer-project run stays `NOT_RUN` here.
- `impact.mjs` decides which TCs a code change touched — the targeted re-run and Checkpoint B's
  results-freshness check: `fingerprint` (per test: the test call, hooks, spec / describe remainders,
  page-object members reached — class-aware, never a name guess, by-name fallback across the import
  closure, file level when a member table cannot be built —, every closure module's remainder,
  re-exports and tsconfig `paths`, `timeouts.ts` at key level, config / Playwright version / data files
  / setup journeys as parts; `@run:` tags, comments, whitespace and a describe's `mode` never count;
  anything dynamic or unresolvable = `unknown` = always stale) and `select` (latest executed attempt per
  TC from the summaries by start time → `stale[]` with the changed parts, `fresh[]`,
  `fresh_by_member_only[]`, `never_run[]`, `no_verdict[]`, `expanded[]` — the closure over tests shared
  by several TCs —, `outside_scope[]`, `unknown[]`) and `reverse --files <changed>` (`reverseDependencies()`: every
  test and TC whose closure reaches a changed file or part; `unknown` always included — `closureOf()` gives the
  per-test closure `parallel-plan.mjs` reads). Read-only, fail-safe (over-selects, never
  under-selects), imports only `scan-lib.mjs`. `selftest-impact.mjs` (45 cases — 45 the 3.0 data extensions sql / graphql / yaml — over `fixtures/impact/`,
  a mini POM project) exits non-zero on mismatch.
- `config-inventory.mjs` lists every `playwright*.config.*` OF THE PROJECT (skill installations and their fixtures never
  searched; `--automation-root` defaults to the manifest's; `shared` / `sharedSource` / `ambiguous[]` from
  `project-env.mjs`), every reference to each (package
  scripts, CI, docs, other configs, code — comments and code fences count) and the settings that
  block a merge; `deletable[]` is the ONLY authority for removing a consolidated config. It never
  deletes. `reconcile` resolves the EFFECTIVE run protections of an existing project (config + presets + project
  overrides + inherited defaults, `timeouts.ts`, helpers, env files, the environment) with a precise status per key
  (`ok` · `unbounded-operation` · `no-suite-timeout` · `above-target` · `exception-approved` · `protection-disabled`);
  `--apply --results-root` backs every original up to `artifacts/reconcile/{stamp}/` (+ `summary.md`) and fixes only
  the supported shapes (missing `timeouts.ts` keys from the template, literal `0` action / navigation, a missing pair in
  `use`, `retries`, a literal `headless: true`, an absent helper) idempotently; everything else is a `conflicts[]` entry,
  never overwritten. `check.mjs run` runs it dry as item 43's `tool:protections` unit. 3.1: the effective config follows the config modules the shared config imports; a setting is edited in the file that holds it, a missing timeout only into the TOP-LEVEL `use`; an expression / unreadable config package is `unresolved` (nothing inserted; `tool:protections` unresolved, never PASS); helper templates carry `// @link-qc-5-template {name} {version}`, installed with a `sha256=` stamp, and an OUTDATED helper is replaced only when that hash proves it an untouched copy (`helperState`) — customised / unknown-version copies are kept and reported; `refresh[]` names the readiness payload and the Checkpoint A snapshot to redo. `selftest-config-inventory.mjs`
  (9 cases over `fixtures/config-inventory/` + a throw-away reconcile project; 9 (3.1) skill fixtures never chosen as
  the shared config, hash-verified helper upgrade vs a customised helper kept as a conflict, top-level `use` only)
  exits non-zero on mismatch.
- `scratch.mjs` is the **investigation runner** (`references/scratch-investigation.md`, `<scratch_investigation>`):
  ONE temporary probe from `{automation_root}/test-results/qa-scratch/` run with the consumer project's OWN
  `@playwright/test` through a generated overlay `scratch.config.ts` over the shared config (1 worker, no
  retries, list + json reporter, trace + screenshot on, no globalSetup / globalTeardown, one project; the name
  never matches `playwright*.config.*`), with the run-stage variables removed. It refuses a probe outside that
  folder or one that captures evidence, screenshots itself, uses `storageState`, writes files, reads
  `process.env`, prints a credential or names a TC, and refuses while a stage's progress file is fresh; output is
  credential-filtered, a write outside `test-results/` is `violation`, the payload is `kind: investigation,
  officialResult: false`. `test-results/` is in every scanner's skip list, so the validator, `impact.mjs` and
  `config-inventory.mjs` never see a probe. A probe holds ONE Playwright slot under the machine ceiling (exclusive
  under `QA_LEDGER=off`; released only when a table confirms the probe and its browser ended; none within
  `--max-wait` → refused `capacity`, no coordination → refused `no-coordination`). Never a result, evidence, re-run, burn-in or freshness proof;
  `clean` before Checkpoint B (compliance item 50). `selftest-scratch.mjs` (14 cases over
  `fixtures/scratch/` + the impact fixture project) exits non-zero on mismatch.
- `selftest-references.mjs` (4 cases, read-only) checks the contracts BETWEEN the instruction files: Heal Log
  columns cited by name and matching `automation-rules.md` §5 (with the run-report fixture's header and
  `heal_log[]` keys), everything the smoke-gate STOP needs loaded by the stopping activity (block index → file,
  the Workflow Load column), the block index against the blocks, and `references/rule-registry.md` (one home per
  rule; the home's block / § exists; every validator rule id, checklist item and script it names exists; every
  activity that needs a rule has its home loaded by then; every block SKILL.md's every-activity rules cite is a
  registry home). Run it after editing the Workflow table, the block index, a Heal Log passage, a stop path or a
  rule's home; it exits non-zero on mismatch.
- `capacity.mjs` 3.1: `reserve({ deadline })` — one end-to-end budget (a busy lock becomes a `lock-busy` refusal naming
  its owner), richer `holders[]`, `autoCeiling` `insufficient` when the host can never hold one worker.
- `capacity.mjs` (+ `ledger-exec.mjs`) is the machine-wide coordination layer, in `{QA_CAPACITY_DIR |
  ~/.link-ai-pro/capacity}/`: the AUTO machine ceiling (`autoCeiling` / `resolveCeiling`: min((total memory − reserve)
  ÷ 1536 MB, (cores − reserve) ÷ 1.5) for headed workers, within [1, upper]; `upper` = `config.json` `machineMaxWorkers`
  written by hand, else `AUTO_MAX` 8 — a safety bound; unusable readings → `AUTO_FALLBACK` 2; `QA_MAX_WORKERS`, manifest
  `execution.maxWorkers` and `--workers` only lower; ONE shared value recorded in the ledger — a run may lower it but
  never raise it while anything runs),
  the capacity ledger (atomic `mkdir` lock with an owner file — dead owner broken at once, ownerless after 30 s; a
  release RENAMES the folder away and, when Windows refuses that because a contender has `owner.json` open, renames
  `owner.json` to `released-*.json` — a marked folder is broken at once, so a refused delete never leaves an ownerless
  lock everyone waits 30 s out (the cause of the run-stage stalls and FRESHNESS_FAILED stops, measured with
  `QA_CAPACITY_TRACE={file}` — an opt-in JSONL of every lock, command-start / ceiling-stop / freshness event, never read
  by a decision); `helpers/rate-limit.ts` keeps the same convention for the book lock; temp + rename writes; two-phase spawn: `reserve` → `ledger-exec.mjs` self-registers → `activate`; descendants
  and browser-profile markers tracked; released only when nothing it owns is alive — recorded processes (pid + start),
  the token on a command line or in the environment (Linux), markers, a session's `cliDaemon.js`, children of a
  recorded or ENDED process (birth-ordered; a reused parent pid fathers only children born before the reuse) and their
  trees; unknown liveness counts as alive; `sweep` resolves dead owners / orphans; `reclaim` ends only recorded
  orphaned trees), CONFIRMED release (`confirm: 'table'` — exclusive commands, probes, named session holds: freed only
  on a fresh table, never by a PID check; a waiting `reserve({ snapshot })` confirms; `releaseConfirmed` stops only the
  run's own survivors; `release --token --force` is the user-run escape), committed-demand
  admission, the pressure monitor (fed by the runner's 2 s sampler), and the environment lease (canonical host
  identity with alias / CNAME / shared-address grouping; exclusive per OVERLAPPING environment too — a request whose
  identity tokens (names, resolved addresses) meet another run's lease is held by it whatever the ids, so stories listing
  different subsets / aliases of one application never run side by side — and they share ONE rate-limit book (the
  ledger's `books` registry: a lease's `bookId` is the oldest book whose tokens meet its own; a request bridging two
  books merges them, never shortening a deadline; `validateLease` hands run-stage the book for `PW_RATE_LIMIT_STATE`);
  liveness owner = the Claude Code host process; reclaimed only when that owner is dead AND nothing it owns is alive —
  no recorded tree of the run and no process the owner started after taking the lease (a shell, a playwright-cli
  daemon and its browser — birth-ordered, PID-reuse guarded; a child older than the lease is not the run's); accepted
  for its run file under any run id), EXCLUSIVE
  execution (`reserve({ exclusive, liveness: 'pid' })` — granted only while nothing else of the class is live, blocks
  everything else while live; PID-judged entries pruned inside every reserve and by a tableless sweep) and session
  holds (the playwright-cli browsers of skills 4, 5b and 9 under the same ceiling, owned by the Claude Code process,
  ONE per `--session` name — reused, never counted twice; released when a table shows the session's daemon and browser
  ended; an abandoned one stays held while its session runs; legacy holds without a session live as long as their owner).
  CLI `status | config | sweep | reclaim | release | lease acquire | status | release | hold acquire | track | release`.
  `selftest-capacity.mjs` (27 cases — 27 the 3.0 `backend` capacity kind; injected process tables / clocks / DNS; case 2 the Auto ceiling on fixed hosts, its config bound, the fallback and the shared value a run cannot raise beside others; cases 19 and 21 bound Auto at 2 in their config; cases 15-16, 19, 22 and 26 start real `node`
  children — 22: cancellation and clean-up on the real table, only the run's own process stopped; 23 overlapping
  environments: subsets, aliases, shared addresses, no DNS, legacy leases; 24 lease takeover blocked by processes the
  dead owner started after the lease; 25 one rate-limit book per overlapping group, merges never shortening a deadline;
  26 lock release with `owner.json` held open, 4 processes × 60 contended cycles without a lost update) exits non-zero
  on mismatch.
- `selftest-admission.mjs` (5 cases) is the REAL-Playwright integration test of `assets/admission.template.ts` (no
  browser launched): throw-away projects from the real templates + `fixtures/admission/` (fixtures that log every side
  effect), run by a LOCAL Playwright test runner — `QA_PLAYWRIGHT_DIR`, one Node resolves, or the npm npx cache; it never
  installs anything and without one reports NOT_RUN and exits 3, never a pass. A worker refused by timeout or
  cancellation runs no seeding, shared login, per-test login, `beforeAll` or body and every test classifies (run-stage's
  own `collectTests` → `markFollowers` → `classifyTest`) as `NOT_RUN — not started: admission timeout (…)`; a unit refused
  by a scoped cool-down skips only its own login and body; a reopened state admits again; the control proves the probes.
- `check.mjs` decides the compliance checkpoints. 3.1: `checkpoint --checkpoint A|B` is the ONE command per checkpoint
  (B preconditions: a PASS gate A covering every final file at its current content, the freshness check written to the
  draft run file before the freeze → snapshot → mechanical, reused only from a complete run on the same snapshot and tools
  (`mechanical.json`) → B runtime verify → `AWAITING_REVIEW` (exit 4) with an EMPTY `semantic-{A|B}.template.json`, or with
  `--review` the validated batch naming the frozen snapshot → gate; exit codes always mapped: PASS 0 · FAIL 1 · BLOCKED 2
  · NOT_RUN 3 · AWAITING_REVIEW 4). Coordination: ONE `--max-wait` budget (default 120 s, cap 240 s) for every lock and
  compliance reservation, a sweep on a fresh table first (its listing may use at most half the budget), holders re-judged per retry and named from the ledger even when the budget ran out before an attempt, partial reservations released;
  timeout → BLOCKED with `coordination.holders[]`, nothing recorded, never an uncoordinated fallback; `--no-ledger` /
  `QA_LEDGER=off` = an exclusive reservation. Subcommands: `snapshot` (the §6.2 hashes — scope files, per-TC tc-hash,
  requirements, TEST-DATA, run plan, readiness, exceptions, configs, timeouts, lint config, tool versions; at B
  also the evidence manifest and the drafts), `run` (the consumer's `tsc --noEmit`, the validator, the config
  inventory, an optional typed lint and the A15 timeouts report — side by side within the compliance limit of 2,
  through the ledger's `compliance` class; compact stdout, full output under `artifacts/checks/{snapshot}/`),
  `record` (one semantic result; `--batch <results.json>` all of a checkpoint in ONE call — validated as a whole first,
  any invalid / stale / duplicate / contradictory entry or a changed scope rejects the batch, nothing written; the
  gate is identical to one-by-one records), `gate` (the result protocol: one result per (check, unit) for the snapshot;
  missing / stale / contradictory / duplicate rejected; N/A only with its predicate; never-N/A at B: 16b, 18, 19,
  25b, 46b, 48a, 48b; runtime items at A `scheduled-for-B`; a re-hash mismatch voids; B needs freshness, gate
  record A and frozen drafts → `.runs/phase-N.checkpoint-{A|B}.json`, `skill5-gate/1`), `carry` (incremental
  Checkpoint B — SHADOW ONLY, never a result) and `harness` (B20: a harness pass reused only on an exact key —
  harness, scripts, fixtures, assets, lockfile, Node, platform / arch, timezone / locale, skill version — cached
  under `~/.link-ai-pro/harness-cache/`). `CHECKS` (58 entries — 3.0 adds 51 API layer, 52 DB layer, 53 data changes, 54 records, and the script-decided
  `no-browser-tests` predicate (`naAtB`) on 14, 15, 16a, 19, 46a, 46b, 49 — a model-written N/A for them is rejected) is the catalogue; `references/expected-differences.md`
  is the 1.2.0 → 2.0 parity register (every check identical or `differs: ED-n`, status PROPOSED until reviewed).
  `selftest-check.mjs` (22 cases — 20 the layer checks 51-54 and the `no-browser-tests` predicate; 21 (3.1) bounded
  coordination: one wait budget, holders named, partial reservations released, no uncoordinated fallback; 22 (3.1) the
  `checkpoint` handoff: AWAITING_REVIEW with an empty template, a review naming another snapshot rejected, exit codes;
  fake tsc / eslint; required units 64 at A / 78 at B — item 43 carries `tool:protections`; case 18 ties the register to `CHECKS`; 19 the batch ≡ individual
  records at the gate and every rejection) exits non-zero on mismatch.
- `run-data.mjs` produces the phase's deterministic report data and the publication. 3.1: `finalize` (ONE command,
  twice: drafts → merge → `judge` → freshness → acceptance → `report --write` → bug-file header → draft page → `check.mjs
  checkpoint B` → `AWAITING_REVIEW`; then `--review`: the FROZEN drafts only → gate → `publish` of exactly the drafts that
  gate froze → final acceptance; a per-phase lock in `artifacts/checks/`), `judge` (the model's judgements validated as a
  whole into model-owned fields, drafts only), `report --write` (the draft phase section written by the script,
  idempotent); evidence paired per attempt by execution identity (`pairSpan`), `req_id` from run file + coverage + TC
  document with `req_id_conflict`, one canonical path form (`canonicalPath`), a freshness-failed command no longer crashes
  `verify` (`hb`). Subcommands: `merge` (the `<second_run>`
  merge into the run file, model-owned fields kept), `report` / `readiness` (ready markdown fragments: header
  lines, run-history row, Stages + smoke-gate line, Results rows, the `### Run` bullets incl. `Acceptance`, the
  readiness table), `handoff` (a structured view for a fresh session), `verify` (the runtime checks 16b, 18, 22,
  23, 25b, 31-34, 37, 38, 43, 45, 46b, 48a, 48b, 50 + freshness, recorded per snapshot), `acceptance` (Revision 3.1
  §3.8: `ACCEPTED` / `NOT ACCEPTED — {reasons}`, pre-gate or final), `draft-init` and `publish` (only on gate B
  PASS with matching draft hashes: byte-identical promotion, the page rendered with `--gate`, a reproduction
  check, rollback on any mismatch). It keeps its own copy of run-stage's report parsing ("keep in step").
  `selftest-run-data.mjs` (15 cases — 11 the 3.0 layers: image / record per layer fail closed (18, 54), project per
  layer (25b), 46b never vacuous, the ledger rules (53), acceptance, the retained / in-doubt sub-sections; 12-14 (3.1)
  identity pairing of repeat / burn-in evidence and the freshness-failed command, `req_id` resolution and conflicts,
  canonical paths and `judge` batch validation; 15 (3.1) the delivery choices — images owed per `screenshots: all |
  failed | none`, a markdown-only publish writes no page, defaults unchanged) exits non-zero on mismatch. 3.1 delivery:
  the run file's `delivery { report: html | md, screenshots: all | failed | none }` (skill 5's intake question, `--report`
  / `--screenshots`; absent = html + all) — `deliveryOf` / `imageOwed` decide which attempts owe an image in verify 16b /
  18 (records always), and under `md` finalize / publish run the renderer's gate but write no page (`page: null`,
  `stalePage` when an earlier phase's page exists). 3.0: `report` also returns `retainedTable` / `inDoubtTable` (`ledgerSections()`, from the run's
  `*.data-ledger.jsonl`, keys only) when the run changed data.
- `coverage.mjs` is the static coverage arithmetic and files from the model's judgements JSON (weighted % overall
  and per stage, the gate verdict, manual priorities, the delta, the three CSVs, `coverage_snapshot`, the
  `### Coverage` fragment); judgements stay semantic; a document TC without one BLOCKs. `selftest-coverage.mjs`
  (6 cases) exits non-zero on mismatch.
- `parallel-plan.mjs` 3.1: shared server state is a barrier (a site is placed by line against each function's span — a one-line method is never "module level" — and the barrier claim is kept beside an earlier run-alone claim) — destructive resets and server-clock changes by URL path
  (`/dev/reset`, `/clock`), data-receiver / named reset calls and SQL `TRUNCATE`, in the test, hooks, fixtures, global
  setup and helper / page-object functions reached through the closure (`sharedStateFns`); browser clocks and run-owned
  data excluded; `readiness.conflicts_brief[]`; the fingerprint's new `helpers` part hashes helper CONTENTS. It is the
  parallel readiness check (read-only; `--out` is its only write): claims per TC and
  per hook / fixture (TC fields, TEST-DATA tokens, learned interference lines — a changed TC hash marks them
  `revalidate`, still honoured —, code structure via `impact.mjs closureOf`), conflict rules, classes, execution
  units U1-U4 (contract violations and unclassifiable structures → U4), readiness counts (`mode: readiness`, what
  dispatch needs — run on every skill-5 run) and `inputs.fingerprint` (`readinessFingerprint`, compared part by part by
  `fingerprintChanges`); `--out` writes a BLOCKED payload too; only with `--compare` (`mode: shadow`, skill 5's
  `--parallel-shadow`) a candidate plan compared with the hand plan. `dispatch.mjs` (pure) holds the
  conflict rules, the list scheduler (priority, aging, barriers, pool constraint) and the ramp (W0 = min(2, ceiling);
  windows of max(minTests, workers) tests and `minWindowMs` of summed WALL time — samples accumulate, a sample at another
  worker count restarts the window; one +1 trial — or straight to a remembered `target` — after a healthy window, kept
  only with ≥ 10 % gain; −1 on interference, environment-wide throttling (`envRefusal`) or a slower p95; scoped
  throttling only blocks an increase; `validated()`; `requeue` hands back a unit whose reservation was refused). A step that edits a record named by its token is a write on that record (`rec:D{n}`) —
  skill 3's `Data effect` / `Shared data` semantics (`tc-design.md`). `selftest-parallel-plan.mjs` (15 — 14 the 3.0 API / DB claims: the effect from the `--inventory` mapping, never the
  method; POST / INSERT not presumed independent; the `serial-mutation` lane; 15 (3.1) shared server state — reset /
  clock calls through helpers and page objects become a barrier, browser clocks do not, `conflicts_brief[]`)
  and `selftest-dispatch.mjs` (14: case 14 the batch ramp — wall-clock windows, accumulation, scoped vs environment throttling, the remembered target) exit non-zero on mismatch.
- `profile-run.mjs` measures a finished run for the performance baseline (Phase 0 of the optimisation plan) — never
  used during a run. From a Claude Code transcript (`--transcript`, optional `--windows from..to=label,…`, windows with
  one label merged): API calls, token classes (cache reads / writes, uncached input, output; sidechains counted
  apart), context per call and its segments (P0, growth g; a drop below half = compaction), full-prefix cache writes
  (> max(50 000, 25 % of the context)), tool calls by category with approval paths and nearest-rank p50 / p90, the time
  split (model / tool / background wait / waits for the user; active = wall span − user waits). From a story's
  `artifacts/progress` (`--progress`): Playwright time, test starts vs executions (records of never-run tests —
  worker -1, e.g. skips — are starts only), executions per TC, workers and time-weighted average concurrency, gaps
  between commands vs idle periods (`--max-gap-ms`, 1 h), hung and login steps, run-stage telemetry peaks. READ-ONLY and AGGREGATES ONLY — no transcript text,
  command, path, step title or note ever reaches the output. `selftest-profile-run.mjs` (7 cases over
  `fixtures/profile-run/`, every value hand-computed, incl. a no-leak check) exits non-zero on mismatch.
- `redact.mjs` (3.0) is the canonical record contract and redaction core — `RECORD_SCHEMA` (`skill5-record/1`),
  `redactHeaders` (allowlist; every other value `[redacted]`), `redactUrl`, `redactJson` / `redactBody` (only asserted or
  captured paths kept, everything else `<type:len>`, sensitive asserted values `sha256:…`), `redactSql` / `redactParams` /
  `redactRows`, the pattern detectors, `secretForms` (raw, URL-encoded, base64), `scanForSecrets`, `sealRecord` (a hit →
  no record), plus `validateRecord` / `checkRecordFile` used by run-stage (post-command record validation), run-data
  (items 38 / 54) and skill 8's §6b record check. `assets/redact.template.ts` carries the BYTE-IDENTICAL core between
  its BEGIN / END markers (`// @ts-nocheck` header); `selftest-redact.mjs` (9 cases: nested JSON, arrays, query strings,
  nonstandard headers, SQL, PII, error bodies, encoded secrets, success / failure / retry / teardown records, a hit
  blocked not warned, template ≡ canonical) exits non-zero on mismatch.
- `selftest-api-db.mjs` (3.0, 5 cases) is the REAL-Playwright integration harness of the API / DB helpers, like
  `selftest-admission.mjs`: throw-away projects from the real templates + `fixtures/api-db/` (a fake DB adapter, an
  in-process `node:http` API and a foreign server that must receive nothing), run by a LOCAL runner (`QA_PLAYWRIGHT_DIR`,
  one Node resolves, or the npx cache) — never installs; NOT_RUN and exit 3 without one, never a pass. It asserts pure
  API positive / negative, auth failure, consented / refused / non-owned mutations, the effect from the mapping (a POST
  search ungated, a GET mutation gated), redirects (a 307 to a foreign host sends nothing there; a 303 is not followed),
  DB reads, writes, ownership, cascades (two levels), triggers (INSERT-only allowed, others refused even with consent),
  the before / after delta, another database / a production marker, the crash window (`in-doubt` → recovered or left
  in doubt), a record that cannot be written (FAIL, never PASS), a returned token kept out of every record — each
  classified by run-stage's own `classifyTest` — and a hybrid TC with image +
  record (headless Chromium; that case NOT_RUN without a browser). The consumer-project API / DB run stays `NOT_RUN` here.
- `assets/*.template.ts` (`playwright.config`, `timeouts`, `steps`, `progress-reporter`,
  `console-guard`, `network-guard`, `rate-limit`, `test-data`, `admission`; 3.0: `record`, `redact`, `data-ledger`,
  `api-record`, `db-record`, `db`, `data-ledger.cleanup.spec`) are TypeScript the skill copies INTO a
  consumer project when the equivalent is absent (`network-guard`, `rate-limit`, `admission` and the five 3.0 helpers
  `record` / `redact` / `data-ledger` / `api-record` / `db-record` always; `db` and the clean-up spec only for `[DB]` /
  data-changing TCs — they do
  nothing without their environment variables, so learning a limit changes the run plan, never code). The
  always-installed helpers exchange state through `globalThis.__linkQcRuntime`, never through new imports from
  the copied-when-absent ones, so an older `steps.ts` / `test-data.ts` keeps compiling. `admission` holds the
  `workerAdmission` / `unitAdmission` fixtures (code-craft §6); `rate-limit` books service / account / endpoint /
  environment buckets together in the shared book (never shortening a server deadline, deferring when out of
  reach, full-jitter backoff, 50 % recovery, cancellable waits); `network-guard` writes the classified records;
  `steps` adds the stall detector; `console-guard` writes the `teardown` and `console-report` heartbeats;
  `timeouts` adds `stall.silence` and `admission.max_wait` and refuses unlimited action / navigation timeouts. They
  are never executed here; the consumer-project acceptance probe in `<shared_config>` is what verifies them, and it
  is reported `NOT_RUN` in this repo.
- `render-run-report.mjs` is the **only** way a `TEST-RUN-REPORT-*.html` page is produced — skill
  5 never hand-writes it. It reads the story's `TEST-RUN-REPORT-{feature}.md` (test-case status,
  one `## Phase N` section per run) **and** `BUG-REPORT-{feature}.md` (the defects), enriches
  from `.runs/phase-N.json`, and renders one page with separate Test Results and Bugs sections.
  Same rules as skill 3's renderer: dry-run by default, writes only behind `--write`, `--force`
  for a hand-edited page, provenance comment with a self-hash (report / bugs / runs sha256),
  `mismatches[]` when a header line, run-history row, stage total, run-file total, bug count or
  bug cross-reference disagrees with the tables, `—` never `0`, `--strict` PASS 0 · MISMATCH 1 ·
  BLOCKED 2 · NOT_RUN 3. Screenshots are linked by RELATIVE path (thumbnail + "View screenshot"
  viewer in the template's own `<dialog>` + inline script); a `data:` URI BLOCKs, a missing file
  only warns. Legacy artifacts (`phase-N.*`, `merged-results.json`, …) are listed, never
  rendered. It copies skill 3's template engine and the "report-shell kit" block (between its
  BEGIN / END markers: comments parser, comment boxes, shell strings, `renderShell`) and never
  imports them (sync copies one folder). Two passes: the body partial
  `assets/run-report.template.html`, then `assets/report-shell.template.html` around it — the one
  general page (one stylesheet, one script: theme toggle, viewer, filter bars, reviewer comments),
  byte-identical with skills 3 / 4. Reviewer comments: every bug and phase card and one
  general box take a comment; the page saves `REVIEW-COMMENTS-{feature}.md` beside itself (the
  reviewer's file, the only extra entry in the story-folder whitelist); `--comments` overrides;
  the provenance line gains an optional `comments=` hash (v1.0 pages still verify). `--base {story folder}`
  resolves evidence links, the legacy listing, comments and the tracker against that folder (how a DRAFT under
  `artifacts/drafts/phase-N/` renders exactly what the published page will); `--gate {gate record}` adds an
  optional ` · gate={sha256}` to the provenance and the gate verdict to the meta line (`run-data.mjs publish`
  passes it); pages with or without it verify. The smoke-gate word `NO VERDICT` is accepted (the phase is
  INCOMPLETE, never GREEN). The contract lives in `references/run-report.md` (§1 flags, §9b comments, §10 templates).
- `selftest-run-report.mjs` exits non-zero on mismatch by design; its 37 cases (37 the 3.0 API / DB evidence — a `.record.json` link rendered "View record", never `<img>`; missing / unreadable records warn; a leaking record BLOCKs; `PARTIAL — api/db step pending`, `out of tool:` and the backend classifications accepted; the `### Retained test records` / `### In-doubt test records` tables — no golden changed; 36 skill 9's in-place retest update of the latest phase on a 1.x and a 2.0 run file — PASS, no gate claim, gate records untouched; 23 PARTIAL rows, 24 reviewer comments, 25 one shell per page, 26 shell + kit mirror with 3 / 4, 27 the `ai_rubric_failure` classification, 28 the full mirror with 5b — renderer, harness, scan-lib, both templates, run-report fixtures, 29 the test-data readiness decisions counted per phase, 30 the TC status tracker, 31 navigation markup, 32 `rate_limited` and the documented `interrupted:` / `not started:` / `cleanup_incomplete` reasons accepted without a warning, 33 `--base`, 34 `--gate`, 35 `NO VERDICT` — none needs a new golden) run on a temporary
  copy of `scripts/fixtures/run-report/automation/` (a story with two phases, two bugs and PNG
  stubs) and compare against `scripts/fixtures/run-report/golden/`. Regenerate the golden only for
  a deliberate change (command in the fixture README).

### `skills/link-qc-13-test-run-manual-cli/scripts/`

```bash
node .claude/skills/link-qc-13-test-run-manual-cli/scripts/render-run-report.mjs --report <TEST-RUN-REPORT-{feature}.md> [--bugs <BUG-REPORT-{feature}.md>] [--runs <dir>] [--out <html>] [--write] [--force] [--strict] [--pretty]
node .claude/skills/link-qc-13-test-run-manual-cli/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-13-test-run-manual-cli/scripts/selftest-manual-run.mjs --pretty
```

- `render-run-report.mjs`, `selftest-run-report.mjs`, `scan-lib.mjs`, `assets/run-report.template.html`,
  `assets/report-shell.template.html` and `scripts/fixtures/run-report/**` are **byte-identical mirrors of
  skill 5's** (same flags, same gates, same goldens; `MIRROR` banners). 5b renders its
  `TEST-RUN-REPORT-{feature}.html` with its own copy because `/sync-skills` copies one folder at a time;
  skill 5's `selftest-run-report.mjs` case 28 and the 5b copy check the mirror. Edit skill 5's, copy,
  regenerate the goldens together.
- `selftest-manual-run.mjs` + `scripts/fixtures/manual-run/**` are 5b-only: the harness renders the
  manual-run fixture through the mirrored renderer and compares it with its golden; it exits non-zero on
  mismatch by design.

### `skills/link-qc-3-generate-manual-test-cases/scripts/` = `skills/link-qc-4-validate-manual-test-cases-cli/scripts/`

```bash
node .claude/skills/link-qc-3-generate-manual-test-cases/scripts/render-tc-review.mjs --tc <TEST-CASES-{feature}.md> [--data <TEST-DATA.md>] [--out <html>] [--lang en|ar] [--strings <json>] [--comments <md>] [--write] [--write-skeleton] [--emit-keys] [--force] [--strict] [--pretty]
node .claude/skills/link-qc-3-generate-manual-test-cases/scripts/selftest.mjs --pretty
```

- `render-tc-review.mjs` is the **only** way a `TC-REVIEW-*.html` page is produced — the skills
  never hand-write it. Default mode is dry-run (payload only); it is the one script that writes,
  and only behind `--write` (the page) / `--write-skeleton` (the Arabic strings sidecar). It
  recomputes every number from the markdown tables (`mismatches[]` when a header line
  disagrees), never invents a number (`—`, never `0`), never drops a TC (orphans are badged),
  renders legacy documents with `compatibility[]` findings, BLOCKs only on things that would make
  the page wrong (out-of-vocabulary enum, broken row, missing frozen field, password-shaped
  literal, leftover placeholder), stamps a provenance comment with a self-hash and refuses to
  overwrite a hand-edited page without `--force`. Same inputs → same bytes; nothing depends on
  the clock. `--strict` maps the gate (PASS 0 · MISMATCH 1 · BLOCKED 2 · NOT_RUN 3). Three
  `warnings[]` kinds the skills must clear before delivery (they never change the gate):
  `data-literal` (a TEST-DATA environment host / value or account username repeated in a TC
  text — matched against TEST-DATA, never by shape; `(intentional input)` at the end of a line
  opts out), `data-ref-unresolved` (a `[A/E/D{n}]` token with no row) and
  `narrative-not-english` (Arabic-script narrative on an English page, quoted labels ignored).
  **Language is `--lang` or English** — the document's `Review page language:` line is a record
  of the last render (`document.reviewLangHeader`, `review-lang-header-stale` warning), never an
  input. `[HUMAN]` steps are counted and badged (`counts.humanSteps`); the optional `Tags` field
  renders as chips and is never a translation key. Two passes: the body partial
  `assets/tc-review.template.html`, then the shared `assets/report-shell.template.html` (also in
  skill 5). Reviewer comments (`references/html-page.md` §7b): every TC / PB / Q card and one general
  box take a comment; the page saves `REVIEW-COMMENTS-{feature}.md` beside itself; the renderer
  pre-fills open entries, shows handled ones (`applied` / `answered` / `declined` + Response) as
  history, lists unknown ids, never translates comment text; an optional `Reviewer comment` TC
  field is shown and is not in the TC hash. Typing in the page never changes the page file, so the
  hand-edit guard stays valid.
- `--write-skeleton` **merges** the sidecar and never resets a translation (unchanged `en` keeps
  its `ar`; changed → `stale` with the old `ar` kept; new → `ar: null`; removed → `orphan`). A
  page rendered with missing / stale keys is a preview (`arabicComplete: false`).
- `selftest.mjs` exits non-zero on mismatch by design; its 30 cases cover the golden EN / AR /
  legacy pages, the merge rule, the false-PASS guards, exit codes, provenance, **case 20 (run
  metadata — the `by 4 … , tool cli` header, the `tool` / `outcome-check` stamp keys and the
  `screenshot` pb-meta key are parsed into the payload and never rendered)**, **cases 21-22
  (configuration literals warn, typed inputs / boundary values / `(intentional input)` never do;
  unresolved tokens warn; no TEST-DATA → unchecked; legacy TEST-DATA → compatibility)**, **case 23
  (language precedence L1-L4: the header line and the sidecar never decide, `--lang ar` does, the
  narrative check flags Arabic narrative and ignores quoted labels)**, **case 24 (`[HUMAN]` count
  and badge, `Tags` chips, Tags optional)**, **case 25 (reviewer comments: pre-fill, badges, history, orphans, stale revision, other page, secret, `--comments`, Arabic)**, **case 26 (one shell per page)**, **case 27 (shell + kit byte-identical with skills 5 and 5b when installed)**, **case 28 (the optional `AI Oracle` field)**, **case 29 (the fifth test-data status `NOT CREATABLE` — accepted, counted, badged; any other word still BLOCKs)** and **case 0, the mirror check** (sha256 of every
  mirrored path against every sibling skill folder present — `MIRROR_SKILLS` = 3, 4;
  `skipped` only when none is present). Regenerate a golden only for a deliberate change
  (`scripts/fixtures/MIRROR.md`).
- The renderer reads the validator's header stamp (`by 4 on …, tool cli`, and the legacy `by 3b on …` of the
  retired skill 3b) and picks the matching chrome string; `document.stamp.by` / `.tool`, `document.evidence[]`
  and `document.potentialBugs[]` carry the run metadata.

### `skills/link-qc-15-azure-self-hosted-agent-setup/scripts/` and `skills/link-qc-16-azure-classic-playwright-pipeline/scripts/`

```bash
node .claude/skills/link-qc-16-azure-classic-playwright-pipeline/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-16-azure-classic-playwright-pipeline/scripts/inspect-repo.mjs --root <project> [--testing Testing] [--out inspection.json]
node .claude/skills/link-qc-16-azure-classic-playwright-pipeline/scripts/check-permissions.mjs --org <url> --project <p> --repo <r> --branch <b> --queue <pool> --groups <ids|names> [--api-version 6.0] [--out preflight.json]
node .claude/skills/link-qc-16-azure-classic-playwright-pipeline/scripts/azdo.mjs auth|GET|POST|PUT|PATCH|DELETE "<path relative to the organization URL>" [--org <url>] [--body f.json] [--save out.json] [--api-version 6.0]
node .claude/skills/link-qc-16-azure-classic-playwright-pipeline/scripts/build-definition.mjs --config pipeline-config.json --tasks tasks.json --env-map <ci/env-map.json> --out-dir defs
```

- **The two skills that call Azure DevOps by REST with the PAT** (user decision, 2026-12-03 — like the Workbench app, a
  documented exception: no MCP tool registers an agent or creates a Classic definition). Skills 7-9 keep their MCP-only rule;
  never add REST to them and never add an MCP dependency to 15 / 16. Neither is in `allowed-tools` of any other skill.
- **One PAT, the suite's** (`scripts/lib/pat.mjs` in 16, `AzDoAgent.Common.psm1` in 15): the `.mcp.json` `azure-devops` entry
  (never `azure-devops-attachments`) — `PERSONAL_ACCESS_TOKEN` (cloud) or `AZURE_DEVOPS_PAT` (self-hosted) —, then the
  variables `AZURE_DEVOPS_PAT`, `AZURE_DEVOPS_PAT_B64`, legacy names. `toRawPat()` / `ConvertFrom-EncodedPat` turn skill 1's
  stored form `base64(":" + PAT)` back into the raw PAT (round-trip check, leading `:`); without it the value is encoded twice
  and Azure DevOps rejects it. Change the two decoders together. The token is sent only in the Authorization header: never
  printed, logged, written or passed on a command line; a missing PAT → the user runs skill 1's `set-azure-devops-pat`.
- Skill 16's scripts are zero-dependency ESM like the rest, but NOT read-only: `azdo.mjs` POST / PUT / PATCH / DELETE (DELETE only with `--i-have-user-approval true`) writes to Azure
  DevOps (the SKILL.md puts a confirmation before each); `inspect-repo.mjs` reads `.env` NAMES only and reports the
  suite profile (`linkQcSuite`, `runnerEnv` — the undeclared `PW_*` runner variables that are never mapped into a pipeline).
  `assets/ci/*` is copied into the consumer repository and runs on the agent, never here.
- `references/suite-automation.md` (16) is the contract with skill 5: `PW_HEADLESS=1` as a required constant (the shared config
  does not read `CI`), Chrome on the agent, ONE shared config (modules by `paths` / `grep` / `projects`), stages `@setup` →
  `@run:parallel` → each `@run:serial-{group}`, the `E{n}` / `A{n}` variable names, data-changing `[API]` / `[DB]` tests never
  in a pipeline, passed-after-rerun = a finding, and the agent being outside the capacity ledger and the lease. **When
  changing skill 5's shared config / tags / env-var names, re-read that file.**
- `selftest.mjs` (16; 10 cases, no network, fake tokens only, exits non-zero on mismatch): folder = `name` + version, `toRawPat`,
  the cloud / self-hosted / no-server `.mcp.json` fixtures, the env fallback, `getValidatedPat` with an injected validator,
  `inspect-repo.mjs` on `fixtures/suite-repo/`, the example `modules.json` / `env-map.json`, a placeholder-only URL scan of
  the whole folder, and case 9: every `assets/ci/**/*.mjs` passes skill 5's `stripSource` (run when skill 5 is a sibling,
  `skipped[]` otherwise). **Why:** `ci/` lands inside the automation root, which skill 5's validator walks whole for
  `pom-duplicate-page`; its stripper does not detect regex literals, so a quote inside one makes the file unscannable and
  adds a `notRun` item to every Checkpoint. In `assets/ci/` write a quote inside a regex literal as `"` / `'` / ```. Skill 15 is PowerShell and has no harness here: after a change, parse every `.ps1` / `.psm1` and call
  `ConvertFrom-EncodedPat` with fake values (no network, never a real token). A real agent install, Azure DevOps call and
  pipeline run are `NOT_RUN` in this repo.
- Templates, examples and fixtures carry placeholders only — no organization, project, repository, branch, pool or
  variable-group name of a real project; a variable group per environment is user input, never a default.

## The plugin — the second delivery (`plugin/`)

The skills reach a tester in ONE of two ways, from the same source: project copies through `/sync-skills`, or the Claude
Code plugin `link-qc` published to the organization's library (user decision, 2026-12-10). The plugin is a BUILD of
`.claude/skills/` — nothing under `.claude/skills/` is plugin-specific, and the build output is never edited. It is written OUTSIDE the repository (`~/.link-ai-pro/plugin-build/<name>/`): a publish sends only the files git does not ignore, so a build under an ignored folder ships the manifest alone — the build fails there (`out-git-ignored`).

```bash
node plugin/build-plugin.mjs [--out <dir>] [--extra <skill,…>] [--name <plugin name>] [--check] [--pretty]     # default out: ~/.link-ai-pro/plugin-build/link-qc
node plugin/selftest-plugin.mjs --pretty
```

- `plugin/plugin.json` is the manifest and its `version` is THE plugin version (the skills' own `metadata.version` are
  unchanged and still reported per skill). The library delivers whatever is published as its current version (it keeps its own version counter and does not read this field), but testers get the what's-new notice only when it is bumped, so bump it for every publish — same MAJOR / MINOR / PATCH
  rule as a skill, judged for the suite as a whole. `plugin/WHATS-NEW.md` is the tester-facing release note: one
  `## x.y.z — date` section per version, newest first, 1-8 one-line bullets; the build FAILS when the manifest version
  has no section on top. `CHANGELOG.md` stays the technical history.
- `plugin/hooks/whats-new.mjs` (SessionStart, zero dependencies) shows those notes ONCE after an install or an update:
  state `{CLAUDE_PLUGIN_DATA}/whats-new.json` (kept across updates), `systemMessage` for the user + `additionalContext`
  for the model, every newer section since the last seen version (capped at 12 lines), silent on the same version, a
  downgrade, an unwritable state folder or any error; exit code always 0. It reads only the plugin's own files.
- `build-plugin.mjs` copies `lib.mjs` `SKILLS` (the sync set; `--extra` adds a helper skill) — the files git knows, text
  normalised to LF — and rewrites ONLY instruction text (`SKILL.md`, `INPUT.txt`, `README.md`, `references/**.md|.txt`):
  `.claude/skills/link-qc-5-…` → `{suite}/5-…`, plus one notice at the top of every `SKILL.md` that defines
  `{suite}` as the parent of `${CLAUDE_SKILL_DIR}` (a reference file is read raw, so it cannot carry a variable).
  **The plugin ships every skill under its SHORT name** (user decision, 2026-12-15): the folder and the front-matter
  `name` without the suite prefix (`lib.mjs` `pluginSkillFolder`: `link-qc-5-test-run-automation` →
  `5-test-run-automation`), because the plugin name is already in front of every skill (`/link-qc:5-test-run-automation`);
  in the same instruction text, the commands file and `WHATS-NEW.md` every full skill name becomes the short one
  (`renameSkills`: a name typed as a command, `/link-qc-5-…`, becomes `/link-qc:5-…`; a longer legacy name is left alone).
  The SOURCE folders keep `link-qc-…` — a project copy has no plugin name in front, and `SKILLS` / `SKILL_RENAMES` /
  `/sync-skills` are unchanged.
  Scripts, assets, fixtures and goldens are byte-identical with the source, so mirrors stay mirrors and every harness
  passes inside the build. It verifies the result (name = folder, the notice once, no project path and no full skill name left
  (`skill-name-left`), every `{suite}/…` and `../{skill}/…` reference exists, hook parses) and exits 1 on FAIL, leaving no build behind; it
  replaces only an earlier build of the same plugin. `claude plugin validate <out folder>` is the second check.
- **Keep writing project paths in the skills** (`.claude/skills/link-qc-N-…/scripts/x.mjs`, sibling references as
  `../link-qc-N-…/`) — the build translates them; never write `{suite}`, `${CLAUDE_PLUGIN_ROOT}` or a cache path into
  a skill. A path the build cannot resolve fails it (`broken-reference`).
- **Skill 1 decides the delivery from where its scripts run** (`lib.mjs` `scanPluginInstall`:
  `{root}/skills/<skill>/scripts` beside `{root}/.claude-plugin/plugin.json`; `QA_SUITE_INSTALL=project` is the
  harness-only override): `scanSuite` then reads the plugin's skills folder — each skill under its short folder or,
  for an older build, the full one (`pluginSkillDir`), always reported under its canonical `SKILLS` name — (`install: plugin`, `plugin`,
  `projectCopies`), `validate-setup.mjs` replaces `Skills current` + `sync-skills cmd` with ONE row `Skill delivery`
  (WARN when the project still holds copies of our folders — each skill is then listed twice), and
  `sync-qa-skills.mjs` fetches nothing, writes no skill folder or command and keeps only the `.mcp.json` migration and
  `--tools` (`plugin/commands/sync-skills.md` = `/link-qc:sync-skills`, a wrapper for those two jobs). Never copy
  skills into a project from a plugin install, never delete a project's copies without the user's yes.
- `selftest-plugin.mjs` (7 cases; exits non-zero on mismatch): the build gate (short names), the rewrite ≡ source + token + short names + notice,
  untouched files byte-identical and the mirrors still equal, determinism and the output-folder guard, the
  release-notes guard, the hook as a process (install / update / same / downgrade / broken state / unwritable), and
  skill 1 inside the build. Run it after a change to `plugin/`, to `SKILLS`, to a path form in a skill or to skill 1's
  sync / scan code.
- **A script that looks for a SIBLING skill by folder name must accept both names** (`link-qc-N-…` in a project,
  `N-…` in the plugin): today `lib.mjs` `pluginSkillDir` and skill 15's `Get-PatNotFoundGuidance`. The harnesses' mirror
  cases look for the full name only, so inside a plugin they report `skipped` (the source repository is where mirrors are
  checked) — never a failure.
- **Publishing is outward-facing and the user's call:** build, then publish the out folder to the organization's
  library only when asked; installing from the library, the published plugin's notice and a tester's update are
  `NOT_RUN` in this repo.

## Mirrored files — skills 3 and 4

`/sync-skills` copies one skill folder at a time, so the two skills never import from each other;
what they share is duplicated **byte-for-byte** and must be edited in both places:
`references/learning-file.md`, `references/html-page.md`, `references/validation-states.md`,
`references/open-questions.md`, `assets/tc-review.template.html`, `assets/report-shell.template.html`
(also byte-identical in skills 5 and 5b, with the renderers' "report-shell kit" block — skill 3 case 27 and
skill 5 run-report cases 26 / 28 check it), `scripts/render-tc-review.mjs`,
`scripts/selftest.mjs`, `scripts/fixtures/**`. Each file carries a `MIRROR` banner in its own
comment syntax (JSON / HTML goldens are listed in `scripts/fixtures/MIRROR.md` instead); self-test
case 0 enforces it against every sibling present. Prose blocks that must say the same thing in the
SKILL.md files of 3 and 4: the approved-document rule (skill 4 invariant 5 / skill 3
invariant 7), the coverage rule ("Validation alone does not change design coverage; discovering a
genuine coverage gap or updating cases may change it"), the no-code rule with the sidecar
exception, the frozen field list, and "skill 4 is not a gate". Skill 4 has no scope gate
(`references/discovery-plan.md` — no scope question, no narrowing flag, every TC walked on every run); its
`patch-rules.md` §1b re-validates and replaces evidence left by the retired skill 3b (`tool: mcp` or no `tool`
key), never asked about.

## Mirrored block — `redact.mjs` and `assets/redact.template.ts` (skill 5, 3.0)

The redaction core between the `BEGIN` / `END` markers of `assets/redact.template.ts` is byte-identical with
`scripts/redact.mjs` (the template adds only a `// @ts-nocheck` header and the TypeScript-side imports);
`selftest-redact.mjs` fails when they drift. Change `redact.mjs`, then regenerate the template block.

## The companion app — Link QC Workbench (a separate project, not a skill)

`LinkQC-Upload.exe` — the app that shows a project's test cases, run reports and bugs as pages and uploads them to Azure
DevOps by REST — was "skill 15" (`link-qc-15-upload-test-cases-azure-direct`) here until 2026-11-30 (user decision: it is an
app, not a skill). It now lives in its own project, **LinkQC-Workbench** (beside this repository, its own git repository);
it was never released from here, so there is no consumer migration and no `SKILL_RENAMES` entry. Nothing in this
repository imports it, builds it or tests it. What this repository still owes it:

- **The review page's button** (skills 3 / 4: `html-page.md` §7d, chrome strings `b_upload` / `b_upload_hint`,
  self-test case 33): it opens the app through `linkqc-upload://open?page=…&tc=…`, carries the file NAME only and renders
  no path. The link shape is a contract with the app's `parseProtocolUrl` — change both together.
- **The app holds COPIES of files owned here**, recorded by hash and refreshed only by its `scripts/sync-engines.mjs --from
  <this repository> --apply`: skill 3's `render-tc-review.mjs` + `tc-review.template.html` + `report-shell.template.html`,
  skill 5's `render-run-report.mjs` + `scan-lib.mjs` + `run-report.template.html` + the `fixtures/run-report/automation`
  story, and skill 5's `tc-hash.mjs` (its `ado-sync-plan.mjs` came from the deleted publish skill and now lives only in the app). It calls `render({ …, template, shell })` with the templates
  as text and reads `pageState` and the provenance comment — a change to those signatures, to the 5L report's
  `## 9. Report` block (the app normalises it to skill 5's shape) or to skill 8's `ADO-BUG-MAP.md` contract (the app
  writes the same ledger) needs a refresh and a rebuild of the app.
- **Its PAT rule is its own** (the app saves the PAT in the two user-level variables of skill 1's `set-azure-devops-pat`);
  skills 7-9 keep their MCP-only rule — the app has none, and no `APPROVED` gate.
- **The app is the publisher.** Since the publish skill was deleted (2026-12-03) the app alone creates the Test Case work items, writes
  `ADO-MAP.md` (and the beautified upload copy) and places the TCs in a Test Plan suite; skills 5 and 7-9 only READ `ADO-MAP.md`.

## Mirrored files — skills 5 and 5b

`scripts/render-run-report.mjs`, `scripts/selftest-run-report.mjs`, `scripts/scan-lib.mjs`,
`assets/run-report.template.html`, `assets/report-shell.template.html` and `scripts/fixtures/run-report/**`
are byte-identical in `link-qc-5-test-run-automation` (canonical copies) and `link-qc-13-test-run-manual-cli`;
each carries a `MIRROR` banner (goldens listed in the fixture README instead). The report shell is therefore
mirrored FOUR ways — skills 3, 4, 5 and 5b. Skill 5's `selftest-run-report.mjs` case 28 and the 5b copy
of the harness check the mirror; skill 3's case 27 checks the shell against both. `selftest-manual-run.mjs` and
`scripts/fixtures/manual-run/**` are 5b-only. Change skill 5's copy, copy it over, and regenerate the goldens
of both folders together.

## Mirrored file — the Azure MCP troubleshooting guide (skills 1, 2, 3, 5, 7, 8, 9, 11)

`references/azure-mcp-troubleshooting.md` is byte-identical in the eight skills that touch the Azure
DevOps MCP; the canonical copy is skill 1's and every copy opens with the same `MIRROR` banner. No
script enforces it — check with `sha256sum .claude/skills/link-qc-*/references/azure-mcp-troubleshooting.md`
(eight identical hashes) before a commit. Each in-scope `SKILL.md` carries one short "Azure MCP failure"
block that links the guide and keeps the skill's own outcome wording (STOP / BLOCKED / `NOT_RUN` / drop to
`local`); the guide's §4 steps must match the prompts of `set-azure-devops-pat.ps1` / `.sh` word for word.
Row 7 (the optional `azure-devops-attachments` server) names the pinned package in its warm-up command — change it
together with `ADO_ATTACHMENTS_PACKAGE_PIN`, the launcher asset and `mcp-setup.md` §2d, then re-copy all eight.

## Mirrored files — skills 7, 8 and 9

`references/qc-contract.md` is byte-identical in `link-qc-7-sync-tc-status-to-azure`, `link-qc-8-sync-bugs-azure`
(canonical copy) and `link-qc-9-retesting`; its MIRROR banner says so. No script enforces it — check with
`sha256sum .claude/skills/link-qc-{7,8,9}-*/references/qc-contract.md` (three identical hashes) before a commit.
Skill 9 applies skill 8's push and create procedures inline (it reads
`../link-qc-8-sync-bugs-azure/references/md-to-azure.md` when present and falls back to contract §§4–6);
change a procedure there and re-read skill 9's steps 5–7.

## Conventions to keep

**Skill front-matter** needs `name` and `description`. The `description` is the trigger — keep its
trigger phrases when editing, and keep it in step with `INPUT.txt`. Add `argument-hint` where
useful, `model: claude-opus-5` where the skill already sets it — **never on skill 5**, which inherits the model selected
for the session (no `model:` key; a forced model switched the model at every invocation and rewrote the whole prompt
cache — user decision, 2026-10-25; the other skills' lines are a separate decision), `metadata: version: "x.y.z"` where
the skill is versioned (skill 5), and
`disable-model-invocation: true` for skills with side effects or session-wide effect (1, 12). Skill 1's
`allowed-tools` pre-approves only the three read-only script invocations — every mutation must go
through the normal permission flow. Skills 3, 4, 4L, 5L, 9 and 13 also pre-approve the read-only hash commands
`Bash(sha256sum *)` / `Bash(shasum -a 256 *)` (the spec-version check). Skill 3 otherwise pre-approves only its two scripts
(`Bash(node *render-tc-review.mjs*)`, `Bash(node *selftest.mjs*)`) and has no Playwright MCP
at all. Skill 4 pre-approves the same two scripts plus
`Bash(node *capacity.mjs*)` (skill 5's, called by path for its session holds), `Bash(playwright-cli *)` and
`Bash(npx --no-install playwright-cli *)` and has **no MCP server of any kind** — never add `mcp__playwright` to it. Skill 5b
pre-approves its three scripts (`Bash(node *render-run-report.mjs*)`, `Bash(node *selftest-run-report.mjs*)`,
`Bash(node *selftest-manual-run.mjs*)`) plus `Bash(node *capacity.mjs*)` and the same two `playwright-cli` forms and
likewise has **no MCP server of any kind** — never add `mcp__playwright` to it. Skill 9 pre-approves skill 5's four scripts it
calls by path (`Bash(node *run-stage.mjs*)`, `Bash(node *impact.mjs*)`, `Bash(node *render-run-report.mjs*)`,
`Bash(node *capacity.mjs*)`),
the same two `playwright-cli` forms, `mcp__azure-devops` and exactly the two attachment tools — never
`mcp__playwright` (user decision, 2026-10-19).

**When adding or renaming a skill**, update all of: `scripts/lib.mjs` (`SKILLS`,
`SKILL_RENAMES` — the old folder → new folder map that `sync-qa-skills.mjs --apply` uses to remove a
consumer's legacy folder and `validate-setup.mjs` reports as a WARN row —, `LEARNING_MODEL_SECTIONS`,
`LEARNING_LEGACY_HEADINGS` when a heading number changes, and, when it owns a folder, `TESTING_FOLDERS`),
`assets/project-learning.template.md`, the skill's own `SKILL.md` + `INPUT.txt`, skill 1's
`SKILL.md` / `INPUT.txt` counts, its `references/` (`testing-layout.md` chain + folder table,
`validation-contract.md` counts, `mcp-setup.md`, `project-learning-protocol.md`, `run-modes.md`,
`skills-sync.md`, `toolchain.md` when it needs a tool), `.claude/commands/sync-skills.md`, the
skill 12 pipeline overlay (`link-qc-12-adhd-output-style/SKILL.md` + `references/qa-pipeline.md`), `README.md` and this
file. The mirrored `learning-file.md` of skills 3 / 4 says "skills 1-11 and 5b" — update
both copies together or leave both.

**link-qc-6-ui-testing specifics.** `SKILL.md` is the compact orchestrator (step table → one reference per
step); the verbatim method detail lives in `references/` — don't inline it back. Its
`browser_evaluate` snippets take **no parameters** (the Playwright MCP calls the function with
none) — keep selectors inlined. `Testing Type`, the Bug Trigger / Impact
/ Classification lists in `references/bug-metadata.md` and the EN + AR assumption are suite
defaults, overridable from the project's learning file — never hard-code a project into them.
No-design mode replaces only the ground truth (Step 2A); Steps 2C / 2D / 3 / 3A / 3B always run.
The Match Score is Σ(category score × weight)/100 with each category starting at 100. Pass 1b
(axe-core from the cdnjs CDN, one bug per violated rule, `incomplete` never counted), Pass 2b
(source trace: `Source:` is a real `file:line` or `not traced` — never guessed) and the
per-action `audit-log.md` (written as the audit runs; Coverage counts derive from it) are
contracts shared by `measurement-passes.md`, `capture-and-files.md`, `bug-metadata.md` and
`report-template.md` — change them together.

**When changing the TC document contract** (header lines incl. `Tag convention`, the two record lines `Source version`
/ `Spec-folder copy` and the exported-copy marker line — see the two hard rules below; they are parsed by no script,
so their consumers are the prose of skill 3 `deliverables.md` §2c / §2d + `entry-cases.md`, 3L, skill 4 `intake.md`
§2b + `patch-rules.md` §4b + `tc-format-contract.md`, 4L, skill 5 `intake.md` `<input_gate>`, 5L, 13 `intake.md` §2b
and skill 9 step 1 —, frozen anchors,
the per-TC shape incl. the optional `Tags` field, the `[A{n}]` / `[E{n}]` / `[D{n}]` reference
tokens and the `(intentional input)` escape, the `[HUMAN]` step marker, the six validation states
and their draft reasons (incl. `human step pending`), the PB / Q shapes, the stamp metadata keys
`tool` / `outcome-check` / `screenshot`, the TEST-DATA `## 0. Environment` / `## 1. Accounts`
tables, the optional `AI Oracle` field — after `Data Oracle`: Intent · Must contain · Must not contain ·
Language · Max length · Repeats / Pass threshold, the 3.0 `[API]` / `[DB]` step markers with their grammar and `$name`
captures, the `Test layers:` header line, the TEST-DATA Environment kinds `API base` / `Database` / `Environment class`,
the draft reason `api/db step — automation only`), keep in step: skill 3 `references/deliverables.md` + `tc-design.md` + `self-review.md`,
skill 4 `references/tc-format-contract.md` + `patch-rules.md`, the mirrored
`html-page.md` / `validation-states.md`, the renderer's parser, the sample fixture and the
goldens (regenerated deliberately), skill 5's `tc-hash.mjs` where it parses the field, and skill 5 where it resolves the tokens
(the Link QC Workbench app's vendored copies need a refresh too). For `AI Oracle`
in particular the consumers are: skill 3 `tc-design.md` / `deliverables.md` / `self-review.md`, skill 4
`tc-format-contract.md` + the outcome rule, the mirrored `html-page.md`, the review renderer (case 28),
`tc-hash.mjs` (an `AI Oracle=` part only when present, `HASH_VERSION` unchanged) and 5b's `references/ai-response-rules.md`.

**When changing skill 5's run report contract** (the two markdown shapes, the `skill6-run/1` run
file, the folder whitelist, the renderer's gates or the viewer), keep in step:
`references/run-report.md`, the parser and view model in `scripts/render-run-report.mjs`,
`assets/run-report.template.html`, `assets/report-shell.template.html` + the report-shell kit (a change there is also a skill 3 / 4 change: copy both, regenerate all four goldens), the fixture markdown / run files / golden page (regenerated
deliberately), `selftest-run-report.mjs`, 5b's byte-identical mirror of all of these (renderer, harness,
scan-lib, both templates, fixtures — regenerate its goldens with skill 5's) + its `references/run-report-manual.md`,
the `<result_organization>` (`references/results-and-evidence.md`) / `<second_run>` /
`<bug_report_format>` / `<publication>` (`references/final-run.md`) / `<checkpoint_b>` (`references/compliance-checkpoints.md`
§4a) blocks and the checklist + `<run_acceptance>` (`references/structured-returns.md`), `scripts/run-data.mjs`
(`merge`, `report` fragments, `verify`, `acceptance`, `publish`) + `selftest-run-data.mjs` + `fixtures/run-data/`,
`references/schemas/script-payloads.md`, `INPUT.txt`, skill 1's `references/testing-layout.md` and `README.md`.

**When changing skill 5's compliance rules**, keep these five in step: the `<checkpoint_a>` /
`<checkpoint_b>` blocks (`references/compliance-checkpoints.md` §3a / §4a) and `<quality_checklist>`
(`references/structured-returns.md`), with the every-activity rules of `SKILL.md`, the derived checklist in
`references/compliance-checkpoints.md`, the `[M]` / `[R]` tags in `references/code-craft.md`, the
rule catalogue in `scripts/validate-automation.mjs` (`RULES` + `LIMITS` + `RULE_CHECKS`), the check catalogue in
`scripts/check.mjs` (`CHECKS`: kinds, units, N/A predicates, never-N/A list) + `selftest-check.mjs` (its required
unit counts follow `RULE_CHECKS`), the runtime checks of `scripts/run-data.mjs verify`, `references/rule-registry.md`
(+ `selftest-references.mjs` case 4), `references/expected-differences.md` (+ `selftest-check.mjs` case 18 — a check
whose kind, units, predicate or never-N/A flag changes needs its row and, if it now differs, an `ED`) and the
exemptibility lists in
`references/validator.md`. A new rule needs a `scripts/fixtures/` case and a `selftest.mjs`
expectation — a true positive, a false-positive guard and a false-negative guard — or it is
unverified.

**When changing skill 5's shared config / timeout contract** (the setting table, the env-var
names, the timeout keys, the heartbeat / results record shapes, the watchdog verdicts, the
consolidation procedure, the stage messages), keep in step: `<shared_config>`
(`references/run-plan-and-config.md`) / `<live_progress>` / `<staged_execution>` / `<first_run>`
step 2b (`references/execution.md`) and the return's `Timeouts:` line (`references/structured-returns.md`),
`references/code-craft.md` §6, §8-9, §11 and §14, the `assets/*.template.ts`, `scripts/watchdog.mjs` +
`selftest-watchdog.mjs` + its fixtures, `scripts/run-stage.mjs` + `selftest-run-stage.mjs` +
`fixtures/run-stage/` (the fake Playwright emulates the helpers' records and annotations), `scripts/capacity.mjs`
+ `ledger-exec.mjs` + `selftest-capacity.mjs` (the lock protocol is shared with `rate-limit.template.ts`),
`scripts/dispatch.mjs` / `parallel-plan.mjs` + their harnesses, `scripts/run-data.mjs verify` (heartbeat events),
`scripts/impact.mjs` + `selftest-impact.mjs` + `fixtures/impact/` (the summary
`code{}` shape and the part ids), `scripts/config-inventory.mjs` + its harness, `<capacity_and_lease>` /
`<parallel_readiness>`, `references/schemas/script-payloads.md`,
`references/run-report.md` (§3 folder contract, §7 `timeouts` / `watchdog_events` /
`merged.stages[].source`), `INPUT.txt`, skill 1's `references/testing-layout.md` and `README.md`.
Deliberate departures from community Playwright practice are listed in code-craft §15 — change
one only on an explicit user instruction, and update the row.

**Progressive disclosure.** `SKILL.md` stays compact and delegates detail to `references/*.md`
loaded per step (skill 1 ≈ 110 lines over 9 references; skill 5 ≈ 200 lines over 19 references + the rule registry,
one per activity, with a block index — every moved block keeps its `<tag>`, so a pointer like
`<pom_mandatory>` still resolves). Load each reference once and keep it. Don't inline reference
content back into a SKILL.md.

**Hard rules the skills encode** (preserve them when editing):
- Human gates: on skill 3's TC doc, 5 and 5b proceed at
  once on `APPROVED` and on anything else ask ONCE — **approve now** (the skill rewrites the `Status:` line
  to `APPROVED`, nothing else in the document), **run without approval** (document untouched; recorded on the
  report's `Source document` line, in `### Deviations` and in the final message) or **stop** (BLOCKED);
  `--approve` / `--unapproved` answer in advance, a pipeline run with neither is BLOCKED, the choice is per
  run and never persisted (user decision, 2026-10-12). Each of 5 / 5b is unlocked independently;
  skill 11's findings need PO approval + `--apply-approved`; skill 1 Mode C needs a confirmed move plan.
  **Publishing is NOT a gate for skill 5** — `ADO-MAP.md` (written by the Link QC Workbench app) at a matching source hash only switches skill 5
  from `local` to `linked`. **5b is not a gate for
  anything.**
- **Skill 5 asks the delivery question at the start of every run** (user decision, 2026-10-28; `intake.md` item 4):
  report = HTML page + markdown or markdown only; screenshots = failed TCs only (THE DEFAULT — user decision, 2026-11-16;
  `deliveryOf` / `PW_SCREENSHOTS` fall back to `failed`), every TC or none. `--report` /
  `--screenshots` answer it in advance, a pipeline run uses html + failed, never persisted. A failed attempt keeps and owes
  its image even when a later attempt passes. It changes what is produced,
  never a gate: records of API / DB tests are always written, the renderer's gate still checks a markdown-only report,
  and an image the choice owes is still checked (16b / 18 / 19). Specs are identical under every choice — the evidence
  helper reads `PW_SCREENSHOTS`.
- **5b is a real run, report only.** Its entry rule is skill 5's (approved → run; otherwise the one approval
  question; the `Status:` line is the only byte of the TC document it may ever write); every TC of the document
  is executed in full and separately through playwright-cli — smoke first behind the 30 % smoke gate with
  NO self-heal (application-error majority → stopped and reported), then positive, then negative; statuses
  PASS / FAIL / INCOMPLETE / SKIP / NOT_RUN, a `[HUMAN]` step ends `PARTIAL — human step pending`, never
  PASS; an `AI Oracle` hard-check miss is `app_bug`, a rubric miss `ai_rubric_failure`, both a bug entry, and every assistant reply is stored verbatim
  in `reply.md` beside the screenshot; it writes only skill 5's report set into skill 5's story folder,
  sharing the phase counter and the `BUG-{n}` sequence, and never writes into the TC document (a design
  problem → skill 3 `--revision`). Like skill 4 it never receives a password, never installs, never uses MCP,
  never switches tool mid-run. Missing test data is prepared per the twelve principles below
  (`references/test-data-preparation.md`); `TEST-DATA` stays read-only for it.
- **Skill 9 retests through the automation or playwright-cli, never the Playwright MCP** (user decision,
  2026-10-19). One route per bug, never switched mid-bug: a TC carried by a test of skill 5's automation and
  held by the latest phase's run plan is re-run through skill 5's `run-stage.mjs --run rerun` (called by path;
  a test-code / environment / rate-limit failure is no verdict and is reported for skill 5 — skill 9 never edits
  automation code); every other bug goes through playwright-cli (the full TC when it has a row in the latest
  phase, else the bug's own steps; same login rules as skills 4 / 5b). The result updates the LATEST phase in place
  (see the Azure loop conventions), and in Azure the evidence is uploaded only AFTER the verified close / reopen.
  Before anything touches the environment it takes ITS OWN environment lease through skill 5's `capacity.mjs`
  (`--run-id skill9-…`, the phase's run file; held → BLOCKED naming the holder; skill 5 absent → BLOCKED), passes
  `--env-id` to every `run-stage.mjs` call and holds one capacity slot per open playwright-cli browser; both are
  released at the end (`references/coordination.md`). A 2.0 phase's gate records are never edited and the amended
  page is rendered without `--gate`.
- **AI Oracle** (optional TC field after `Data Oracle`: Intent · Must contain · Must not contain ·
  Language · Max length · Repeats / Pass threshold): designed by skill 3, judged by 5b from the reply
  text — hard checks + rubric against the pass threshold, never from a screenshot; no secret in the prompt
  or the rubric; automation candidacy NO by default; it enters the TC hash only when present.
- **Skill 3 is design-only; skill 4 is optional.** Skill 3 opens no browser and writes only
  `draft — not app-validated` (or `not-implemented` when told so); skill 4 (playwright-cli) sets the other
  states from observation with evidence stamps (`tool: cli`; `tool: mcp` or no key = a legacy stamp of the
  retired skill 3b); skill 5 accepts an all-`draft` document and never asks for skill 4. The validator never adds
  a TC or changes a design field; a scenario the design missed is a coverage gap for skill 3
  `--revision`.
- **Skill 4 is the only validator** (user decision, 2026-12-03: skill 3b, the Playwright MCP twin, was retired; the
  3b-vs-3c comparison protocol went with it). `SKILL_RENAMES` maps both 3b folder names to skill 4, so `/sync-skills
  --apply` removes a consumer's 3b folder once skill 4 is in place. **Skill 4 has no scope gate:** it walks every TC on
  every run, notes legacy 3b evidence per TC (current vs stale at intake), re-validates it and replaces
  the stamp on observation, and lists those TC-IDs in the final message; `--full` is accepted as
  a no-op, `--scope shared|<ids>` is refused in one line and the full walk follows. The only TCs
  a skill 4 run leaves unobserved are the ones the application keeps out of reach (not implemented,
  data changes not authorized, data missing, screen could not be driven), each with its reason.
- **Skill 4 never receives a password** (attended login, or secret names from the user-run secrets
  file), never installs anything (`/sync-skills --tools` does), never uses MCP, never switches
  tool mid-run; a TC is `validated` only after its expected result was positively observed
  (`outcome-check`); data-changing TCs run only with the per-run "yes" and are reconciled.
- **Missing test data is prepared, not skipped — the twelve principles** (user decision,
  2026-10-13; byte-identical block in skill 4 `references/test-data-resolution.md`, skill 5
  `references/test-data-preparation.md` (PHASE 2.6) and 5b `references/test-data-preparation.md`,
  plus a shared consent table): for every
  `MISSING` / `UNKNOWN` item the skill searches a way in the order learning file → the automation
  project's helpers (manifest paths, then a search for create / seed / fixture / factory /
  pre-request / setup modules) → the application's create endpoints read from its source code
  (skill 10's `.project-profile.md` first) → a UI journey (creating TC / common flow / creation
  screen) → a DB helper → manual; "available" only by code, a screen seen live or a recorded
  decision (API docs alone = `to be confirmed`). **Consent follows the way:** a UI journey needs
  no question; an existing helper runs under the run's data-changes "yes"; an endpoint from the
  source code and a DB write each need an explicit "yes" naming the item, asked ONCE together
  after discovery and before the dependents; keep / clean-up is asked ONCE after the run (default
  keep); production named in the environment note stops every preparation. The seed is a
  temporary script in the session scratch folder (project helpers imported by absolute path,
  env selected the project's way, deleted afterwards — never new code in the repository, kept as
  a fixture only on request); fixtures are dedicated and right-sized; an item is `READY` only
  after its oracle confirmed it (screen + a read-only API / DB read when the screen hides the
  value); system-stamped values (dates, periods, codes, sequence numbers) are read back and used
  for the run, each substitution a Deviation / step-wording finding for skill 3, never a silent
  rewrite; permission / visibility / ownership preconditions are checked against the rule's
  source too; evidence that a state cannot exist is `NOT CREATABLE — {evidence}` (never "data
  missing"); a permission-layer refusal stops the step and is reported, never worked around; no
  secret is printed, logged, stored or passed on a command line and captured output is filtered;
  a pre-existing record is never modified. Runners (5, 5b) record every item in the readiness
  table / `data_readiness` as `READY` · `prepared (api|ui|db)` · `skip — data_missing` (no way
  found) · `skip — not creatable` · `skip — QC declined` (the run-report renderer counts them,
  warns on any other word, still accepts the legacy bare words); validators (skill 4) deliver a
  kept item `READY`, a removed one `MISSING` with a recreate note, write `NOT CREATABLE` (the
  fifth TEST-DATA status, accepted and counted by the review renderer, never written by skill 3)
  and stamp a walked TC `data: prepared this run ({way})`; draft reasons `data missing — D{n}` /
  `data not creatable — D{n}` exist only after the search. No seed runner is ever pre-approved in `allowed-tools`.
- **Skill 4 resolves test data from evidence** (`references/test-data-resolution.md`): each item's
  way is the first available in `e2e scenario → api → db → set directly → manual` (availability
  per the principles above); item priority High / Medium / Low from the using TCs; a test-data
  question is closed only by evidence (facts → `## Test Data`, never the Q&A); undecided items
  are asked ONCE after the walk, in the same message as keep / clean-up. The mirrored
  `open-questions.md` is untouched by this.
- **Approved documents and skill 4:** read-only validation is always allowed; modifying needs the
  user's explicit revision authorization (asked once, `--authorize-revision` counts); `Status`
  becomes `PENDING HUMAN REVIEW` only when something actually changed; republish is mentioned only
  when an `ADO-MAP.md` exists. Besides 5 / 5b's user-instructed `APPROVED`, the only status flip any
  skill may make.
- **A changed spec is an alert, never a block** (user decision, 2026-12-10): skill 3 / 3L write the header line
  `Source version: {source} — {version}[ ; …]` (a project file: `sha256` + the first 12 characters of its hash; an
  Azure DevOps story: `rev {n}`; otherwise `not versioned`) on a fresh design and an existing-TC update — never on
  `--revision`, and no other skill writes it. Skills 4, 4L, 5, 5L, 13 and 9 compare it at intake with the source as it
  is now: changed → ONE warning line in the first and the final message (runners also a `### Deviations` bullet); no
  line / file gone / not readable by that skill → `not checked`, never `unchanged`. Never a question, a wait, a
  BLOCKED, a pipeline stop, a status / validation / verdict change or a write because of it. The hash comes from one
  read-only command (`Bash(sha256sum *)` / `Bash(shasum -a 256 *)` are pre-approved in skills 3, 4, 4L, 5L, 9 and 13
  for exactly this), never invented. Skill 4's per-TC `req-sha256` freshness is separate and unchanged.
- **The spec-folder copy is the tester's choice** (user decision, 2026-12-10): when the source is a spec FILE in the
  project outside the QA tree, skills 3 and 3L first run the **precedent scan** — a Glob of the project's other spec
  folders (the parent of this spec's folder) for test-case markdown (a `.md` whose name contains `test-cases` /
  `test_cases` / `testcases`, or that sits in a `test-cases` folder). **No hit → the question is never asked and no copy
  is made** (user decision, 2026-12-10: ask only a project that already keeps test cases beside its specs; the scan
  result is never persisted). A hit → they ask ONCE, naming what was found and recommending yes, whether `TEST-CASES` +
  `TEST-DATA` are ALSO copied to `{spec folder}/test-cases/` (`--export-to-spec [<folder>]` / `--no-export-to-spec`; the answer is saved in the
  learning file and reused; a pipeline run with no answer → no). "No" = the behaviour before: the manual test-cases
  folder only. The copy is written last, starts with the marker line `<!-- EXPORTED COPY — source: {path} · exported
  {date} by skill {n} · do not edit … -->` followed by the source bytes, is recorded in the header line `Spec-folder
  copy:`, is overwritten only when its marker names the same source, and is refreshed by skill 3 `--revision` and by
  skills 4 / 4L after a patch (they never create one). It is NEVER an input: every consumer handed a marked file uses
  the source it names; approval, validation, automation and publishing stay on `{tc_output_folder}`; skills 5 / 13
  do not mirror an *approve now* into it. Nothing else in the spec folder is ever written, the spec least of all.
- **Coverage is requirement-based:** "Validation alone does not change design coverage;
  discovering a genuine coverage gap or updating cases may change it." App validation progress is
  the separate observation number.
- **Open questions** follow `references/open-questions.md` in skills 3 and 4: search first, one
  shape with a recommendation, never act on an unanswered recommendation, only confirmed answers
  reach the learning file.
- **Freshness:** a validation state survives only while its evidence stamp still matches the TC
  content, the requirement text, the environment, the build and the open questions; stale → draft
  and re-queued; enhancement-log and Potential-Bug history is appended, never replaced; a PB is
  resolved only after an actual successful retest.
- **The review page is rendered**, never hand-written; an Arabic page with missing / stale keys
  is a preview, never the deliverable. Both HTML pages are one general page (the shared report
  shell); the reviewer's channel back is `REVIEW-COMMENTS-{feature}.md`, saved from the page. A
  skill never creates, rewords, reorders or drops a comment — it only sets a handled entry's
  Status (`applied` / `answered` / `declined {date}`) and Response; a comment is never a status
  source (a bug is resolved only by a passing retest) and never a design change outside skill 3
  `--revision`.
- **Output language is English unless the current run asks otherwise** (skills 2, 3, 4):
  `--lang ar` or an explicit sentence in the task input decides; the source language, a saved
  learning-file answer (no longer written), the document's `Review page language:` line (a
  record, rewritten after every render) and an existing sidecar never do. Narrative English,
  application labels in the application's language.
- **Configuration by reference, inputs inline** (skill 3 → 4 / 5): environment
  URLs / hosts, account usernames and shared datasets live only in TEST-DATA (`E{n}` / `A{n}` /
  `D{n}` rows) and a TC names them by token beside the plain name; each token resolves to its
  OWN row (never role → account, never "E1 = the URL"); typed test inputs and exact expected
  outputs stay inline. The tokens survive into Azure (the publisher's per-TC "Test data" block makes
  the item executable from Azure alone).
- **Tool limits never reduce coverage** (skill 3): an out-of-browser outcome gets a complete TC;
  the interface check (task input → learning file → ONE question) decides whether a step is
  ordinary (`[E{n}]` mail sandbox / SMS provider / OTP hook / job trigger) or `[HUMAN]`. Four
  separate axes: design coverage, automation candidacy, execution coverage (skill 5 `partial
  (human step: n)` / `PARTIAL — human step pending`, never PASS, never `Automated`), validation
  status (skill 4 `draft — not app-validated (human step pending)`, never `validated`).
- **Page-object reuse is decided, not guessed** (skill 5): the automation inventory scans the
  whole automation root before any file is written; every screen gets a `reuse` / `extend` /
  `create` row naming each surfaced candidate; `pom-duplicate-page` is closed only by that row.
- **No project, product or customer name and no real host in any skill**: neutral examples
  (`Administrator`, `admin.user`, `Open Products`), placeholders in templates and fixtures.
- Skill 5 enforces **two machine gates**: `<checkpoint_a>` before execution and `<checkpoint_b>`
  on the final code, both of which must PASS for the delivered scope — decided by `check.mjs gate` from one
  result per check for a frozen snapshot, recorded in `.runs/phase-N.checkpoint-{A|B}.json`. The scanner gate is
  not the compliance gate — open `review[]` / `notRun[]` items must be closed by semantic review or the
  checkpoint is BLOCKED. The report set is drafted, frozen, checked by B and only then published byte for byte
  (`run-data.mjs publish`); `AUTOMATION COMPLETE` also needs the run ACCEPTED (`<run_acceptance>`: no unresolved
  possible concurrency defect or unexplained first-attempt regression, no required TC left unstarted by
  admission / pressure / deferral / the lease, a smoke verdict). Incremental Checkpoint B (`check.mjs carry`) is
  shadow only until separately approved.
- **Skill 5 runs inside the machine's capacity** (Revision 3.1 of the optimisation plan, approved 2026-10-24):
  the machine ceiling is AUTO (host memory / CPU, headed demand; the capacity config only bounds it, lower-only
  overrides — user decision, 2026-10-26: workers are never asked), every command reserves
  its workers in the ledger and releases them only when its tree is gone, host pressure holds new commands and
  tests back, and an environment lease (acquired at intake, released at close-out; skill 9 may take the same
  lease) keeps one run per environment on this machine. Ledger off ⇒ dispatch off — and ledger off is never
  uncoordinated: exclusive execution keeps the hard cap (user decision, 2026-10-24), and a command's slots are released
  only when a process table confirms its tree — browsers included — ended (no table → held); investigation probes and
  the playwright-cli browsers of skills 4, 5b and 9 count against the ceiling too — one session hold per browser,
  taken before its `open`, released after a confirmed close (user decision, 2026-10-25). The parallel readiness check
  runs on every run and the default scheduler (`auto`) dispatches on a fresh OK payload — independent tests in batches
  the ramp sizes, conflicting units apart, unknown effects alone — and runs SERIALLY without that proof (user decision,
  2026-10-26); the silence rule is ACTIVE by default (fixed deadlines, meaningful progress only, bounded waits — a stuck
  step stopped within 120 s); run-stage telemetry is opt-in; an existing project's run protections are reconciled
  before Checkpoint A (`config-inventory.mjs reconcile`). Checkpoint semantic results are recorded in one `check.mjs
  record --batch` per checkpoint; the final return is a summary that links the report. Session reuse, reduced
  isolation / burn-in, reviewer delegation and model routing stay deferred.
- **API and DB test cases (skill 5 3.0, user decisions 2026-10-26 / 2026-10-27).** Skill 3 designs `[API]` / `[DB]` /
  hybrid TCs only after the tester confirmed the layers (ONE question; `--layers`; pipeline → UI only, candidates as
  open questions); a path / table only when the approved source names it. Skill 5 classifies by `tcLayer`, runs
  api / db / api+db in the browserless `backend` project and hybrid in the browser project, maps business words only from
  a verified contract with the EFFECT decided by that contract — never by the HTTP method (`unknown` = mutation) — and
  writes only behind the per-TC data-changes gate (asked in the test-data message; `--allow-data-changes`; pipeline →
  none; never persisted) on a verified `test` / `staging` target: structured writes by primary key on run-owned records
  only, the full cascade closure and every trigger checked (anything unverifiable refused WHATEVER the consent), one
  transaction with before / after counts and the row-count guard, read-back, a fsynced ownership ledger with in-doubt
  recovery; API calls with `maxRedirects: 0`, every 3xx target validated before sending. Evidence is a redacted record
  (deny-by-default, a known secret → no record, never PASS); browser-evidence checks are N/A only by the script-decided
  `no-browser-tests` predicate. Manual runners (skills 4, 5b) report backend lines out of tool, never PASS; skill 9 retests
  a backend bug through the automation only. No DB client → ONE question to add the devDependency.
- **Workers start at 4 and a capacity reading never stops a run** (user decision, 2026-11-16 — replaces "start at 2", the
  one-worker floor of 2026-10-28 and `insufficient capacity → BLOCKED`): `capacity.mjs START_WORKERS = 4` (`AUTO_FALLBACK`
  = 4; skill 1 mirrors both — its selftest case 15 reads the literals); the Auto ceiling is never below it unless a
  configured limit is; the first 4 workers on the machine are never refused, lowered or paused by a memory / CPU /
  pressure reading (`admissionCheck` `floorMb`, `admissibleWorkers` `floorWorkers`; the pressure sampler judges the host
  only above 4 running workers and never pauses tests); the ramp starts at min(4, ceiling) and reads the host only to go
  above. Still true: serial without the readiness proof, −1 on interference / throttling / crash, a slot held by ANOTHER
  live run and the lease make a command wait. 5L: `lite stage` has no memory pre-check or serial retry any more.
- **The run report is aggregated by script** (user decision, 2026-11-16): `run-data.mjs report --write` writes `## Overall`
  (latest status of every TC across all phases · phase · stage · worker — the renderer recomputes it and a disagreement is
  a MISMATCH), the `Headed / workers` bullet from what RAN, and `### Workers`; an expected failure is `XFAIL`
  (`expected_failures`, optional column — never passed). Summaries are read ONE PHASE at a time (`loadSummaries(root,
  phase)`, `cumulativeOf(dir, phase)`); a watchdog stop carries its command `attempt`; the data ledger is replayed by `at`.
  Skills 9 and 13 update the Overall row of a TC they change. `run-data.mjs archive` / `lite archive` / `init-run --fresh`
  is the ONE supported way to restart a story at phase 1 (one dated `reports-archive/` folder, only on the user's request).
- **The playwright-cli healing is automatic and script-triggered** (user decisions, 2026-11-16 / 2026-11-17 — replaces the
  optional offer): `cli-heal.mjs` (skill 5 `scripts/`, 5L `engine/scripts/` — byte-identical) names a TC in a stage payload's
  `cli_heal` when it FAILED in two CONSECUTIVE commands of the active story run — every phase in the story's progress folder,
  one failure per stage call (the alone re-check and burn-in repeats belong to their call, so the normal fix has failed
  once); a PASS ends the count; a failure under another TC definition (`tc_def`, tc-hash), a superseded attempt, an archived
  run and a non-verdict never count; only when playwright-cli is already installed; ONE cycle per TC per story run
  (`artifacts/progress/cli-heal.json`, `skill5-cli-heal/2`). The model then heals AT ONCE — after that stage call, before the
  next stage, no question: `start` (refused while a stage runs or another heal holds `test-results/qa-cli-heal.lock`) →
  classify from the evidence (only an automation defect; anything else is recorded skipped and the failure stands) → one
  Chrome look under a capacity session hold, sign-in by secret name only → the smallest test-code fix (files outside the
  automation root refused) → `record` → Checkpoint A refresh + `impact.mjs select` + the impacted re-run of EVERY stale TC,
  inside the existing ≤ 2 heal iterations. The book — never the model — decides `Automation healed` / `Healing failed` from
  the TC's next verdict; `run-data.mjs report` writes the phase's `Automation healing` bullet (healed · failed · skipped —
  diagnostics, never a status). No tool / no sign-in / no slot → skipped on record, retried on a later failing command;
  never an install, a question, a wait or a block. On-demand procedure: skill 5 `references/cli-investigation.md`, 5L
  `references/cli-heal.md` + `lite heal`. 5L pre-approves `Bash(playwright-cli *)` / `Bash(npx --no-install playwright-cli *)`
  (skill 5 already has `Bash`). `selftest-cli-heal.mjs` (12 cases) exits non-zero on mismatch.
- **Skill 5 runs from ONE shared `playwright.config.ts`** (Chrome, headed locally, runner-decided workers,
  `fullyParallel`), never a per-story file; a second config is merged only when its behaviour is
  reproducible and every reference is rewritten, deleted only when `config-inventory.mjs` lists it
  `deletable[]`, otherwise kept and reported. Timeouts come from `timeouts.ts` only and are
  calibrated from evidence, never raised to hide a broken locator or a frozen step; the watchdog
  stops a command only on a `FROZEN` verdict, keeps every finished result and names interrupted vs
  never-started TCs. Every Playwright command of a run goes through `run-stage.mjs`, one background
  call per stage, never polled; it also kills a command Playwright failed to stop at ceiling +
  margin. Progress is one chat message per finished stage (Smoke; Positive and Negative cumulative)
  plus immediate messages for a stop or blocker — never on a timer — labelled with activity names
  (Reviewing Requirements & Test Cases … Preparing Final Report, "first run" / "re-run"), never
  "Phase N" (user decision, 2026-10-16; the report's `## Phase N` run counter is unchanged). The
  consumer-project run and the probe are `NOT_RUN` here.
- **Skill 5 re-runs only what a fix touched** (user decision, 2026-10-19 — the clean full re-run is
  gone): after the first run and the heal, `impact.mjs select` returns the stale TCs (code changed since
  their latest attempt) and the TCs without a verdict; only those run again (`--run rerun`, healed ones
  through `--burn-in`), their attempts are merged into the SAME phase (latest attempt by start time wins,
  the rest keep their first-run result), app-bug failures are re-run only when stale, and Checkpoint B
  passes only with `stale: []` for every reported result. Max 2 heal iterations.
- **Parallelism never changes a TC's status** (user decision, 2026-10-19): a FAIL beside other tests is
  re-run alone before it counts (isolation check — a classification step, not a retry; `retries: 0`
  stays, the parallel attempt is kept and reported); a refusal by the application's rate limit is never a
  verdict (`rate_limited`, INCOMPLETE, never a bug); limits are detected and learned, never asked, and
  pace only the limited call (`helpers/rate-limit.ts` from `PW_RATE_LIMITS`) — every test still logs in
  through the UI (no storageState, code-craft §15). A serial `describe` is written only for a true
  chain; every other serial group is its tag plus its own `--workers=1` command.
- Never report PASS for a check that did not run — unprobed items are `NOT_RUN` (skill 1) or
  `unresolved` / `N/A + reason` (skill 5). This applies to both validators and to every checklist.
- No secrets in files, logs, chat, command lines or the learning file. "No code / no JSON in deliverables" has
  exactly one exception: the Arabic strings sidecar `TC-REVIEW-STRINGS-{feature}.ar.json`
  (human-readable strings only, written by the renderer and by filling its `ar` values).
- Skills 2/10/11 are read-only on source code and never modify specs.
- The `docx` MCP entry **must** carry `--with mcp<2`; unpinned `mcp` 2.x crashes the server on
  import. The legacy `word` server (`office-word-mcp-server`) is superseded and migrated by sync.

## Known state / quirks

- `docs/steering/` here holds the source documents under **non-canonical filenames**
  (`L1-testing-foundation-v1.1 1.md`, `L2-Testing-QA-Standards-v2.md`,
  `L3-final-integration-testing 2.md`). Skill 1 renames them to
  `L1-testing-foundation.md` / `L2-testing-qa-standards.md` / `L3-project-testing.md` in the
  consumer project. There is no `docs/steering/README.md` here — the template lives at
  `skills/1-.../assets/steering-readme.template.md`.
- L1 and L2 must stay product-generic; `validate-setup.mjs` flags product tokens in them.
- `.claude/agents/` is empty (a second working directory of agents may be attached to a session;
  it is not part of this repo).
- Consumer projects automated before the run-report layout still hold skill 5's older artifacts
  (`reports/[SPEC-*/]US-{id}/phase-N.json + .html`, `merged-results.json`, `run-plan.json`,
  `coverage-dashboard.html`, …). The skill treats them as read-only legacy history (phase
  numbering, `Earlier phases` line) and never migrates, moves or deletes them; the renderer lists
  them and never reads them as run data.

## Git

Branch `main`; commit and push only when asked. Projects pick changes up on their next
`/sync-skills`, so a push here is effectively a release — add an entry under `## [Unreleased]` in
`CHANGELOG.md` (one sub-list per skill touched; it doubles as the PR description), make sure
`SKILL.md`, `INPUT.txt`, `lib.mjs` and `README.md` are consistent, a changed versioned skill bumped its
`metadata.version`, a changed plugin bumped `plugin/plugin.json` with its `WHATS-NEW.md` section, and that all twenty-eight self-test harnesses pass (the plugin build's `plugin/selftest-plugin.mjs`; skill 1's
`selftest.mjs`; skill 5's validator, run-report, watchdog,
config-inventory, tc-hash, run-stage, impact, scratch, references, profile-run, check, run-data, coverage,
capacity, parallel-plan, dispatch, admission, redact, cli-heal and api-db harnesses — the api-db one, like admission, on a local
Playwright test runner (its NOT_RUN is not a pass) — run-stage in both variants, default and `QA_LEDGER_SELFTEST=on`,
the admission one on a local Playwright test runner (its NOT_RUN is not a pass), one harness after another, each with
its own temp folder and `QA_CAPACITY_DIR`; the mirrored one in skills 3 and 4 including its
mirror case; and skill 5b's `selftest-run-report.mjs` — the run-report mirror — and
`selftest-manual-run.mjs`; skill 14's `selftest.mjs`; skill 16's `selftest.mjs`), before committing.

## Azure loop conventions (skills 7 to 9)

Three optional skills after publishing / automation; explicit invocation only
(`disable-model-invocation: true`), compact orchestrator `SKILL.md` (≤ 150 lines) + `INPUT.txt` +
the mirrored `references/qc-contract.md`. They share ONE learning section,
`### Azure Sync Model (skills 7 to 9)`. Rules the three encode:
- **MCP only.** `mcp__azure-devops` for every Azure read and write (skill 9 drives the application through skill 5's
  `run-stage.mjs` for automated TCs and `playwright-cli` for the rest — never the Playwright MCP); never a PAT, a `.env`, REST or
  a shell HTTP call. 401 → "fully quit VS Code and
  relaunch", never "reconnect". Test-plan capabilities exist on the cloud server only; a missing capability
  is `NOT_RUN` with the reason, never a fallback.
- **Evidence attachments are laddered, identity-checked and verified** (contract §3 / §6 / §6b, 2026-10-13):
  upload only through an MCP tool that takes a FILE PATH — the attached `azure-devops` server's own
  (self-hosted), else the optional `azure-devops-attachments` server (cloud; skills 8 / 9 list exactly
  `create_work_item_attachment` / `delete_work_item_attachment` in `allowed-tools`, never another use), else
  `NOT_RUN (no upload-capable MCP server)` pending in the ledger Note with the manual instruction; never REST,
  never an inline base64 upload. Before any upload the evidence files are sha256-hashed: two bugs sharing one
  byte-identical image is a producer defect — the image goes to the bug whose Actual result it shows, the other
  gets the correct image from the same attempt folder (`evidence_substituted=`) or stays pending; the producer
  report is never edited. Name `BUG-{n}-{TC-ID}-phase-{N}-{original}`, comment `BUG-{n} evidence - …`, no duplicate
  names, and an upload counts only after read-back (`AttachedFile` relation with that name, `resourceSize` = local
  byte size). Delete only a file this skill added in error. Note keys `attachments=`, `pending: attach …`,
  `evidence_substituted=`.
- **Skill 8 is one skill with a direction gate**: `--direction md-to-azure | azure-to-md | both`, otherwise ONE
  question with a ledger-derived recommendation, answered per run and never persisted. `both` pulls first.
- **Asymmetric truth rule.** Azure DevOps is the truth for `open` (a developer-side reopen is mirrored at
  once); an actual successful retest (skill 9) is the only source of a local `resolved`; an Azure Resolved is
  recorded as *awaiting retest*; a local resolved without retest evidence is never pushed.
- **The ledger `ADO-BUG-MAP.md`** lives beside `ADO-MAP.md` in the story's TestCases folder — never in the
  reports folder (skill 5's whitelist). Identity is (source path, Bug ID); rows are never dropped; local and
  Azure baselines are kept apart; ADO ids never go into a bug entry.
- **Producer documents stay the producers'.** In `BUG-REPORT-{feature}.md` only `Status`, appended
  `History` lines and the recomputed `**Bugs:**` header change (the renderer's vocabulary: `open` ·
  `resolved (phase N)` · `not-checked-this-run`); skill 9 may append a new `### BUG-{n}` entry. **Skill 9 alone updates
  the LATEST run-report phase in place** (user decision, 2026-10-19): the rows of TCs it re-ran in full with a
  product verdict, a `{Stage} (retest — skill 9)` Stages row and the Total, the Outcome, the `### Bugs` table, one
  `- **Retest:**` bullet, `### Deviations` lines, the header and the phase's run-history row, and
  `.runs/phase-N.json` to match (`retests[]` append-only); never an earlier phase, never a row added or removed,
  never automation code; the page is re-rendered by skill 5's renderer and delivered only at gate PASS
  (procedure: skill 9 `references/report-update.md`; skill 5 `run-report.md` §3). UI reports
  are read-only (their state lives in the ledger). TC documents and `ADO-MAP.md` are never edited (the publisher —
  the Link QC Workbench app — owns the `Suite` column).
- **No project value** (assignee, tags, story title, path, selector, language label) is a default: task input
  → learning-file `[type: env]` → MCP discovery → ask once.
When adding or renaming a member: the three contract mirrors, `SKILLS` / `SKILL_RENAMES`, the learning
section and `LEARNING_LEGACY_HEADINGS`, the INPUT files, the skill 12 overlay and README.
