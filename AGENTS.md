# AGENTS.md

Guidance for Codex when working **inside this repository**.

## What this repo is

`Link_AI_Pro` is the **canonical source** for a suite of Codex QA skills that carry a User
Story from requirement review → manual test cases (design) → optional live validation →
implementation audit → Azure DevOps publishing → Playwright automation. It contains **no
application code, no package.json, no build and no application test suite** — the deliverable is
prompt/instruction content plus zero-dependency Node scripts (five `.mjs` + two pairs of user-run
shell scripts under skill 1, five under skill 5, and the review-page renderer + its self-test
mirrored under skills 3 and 4).

Consumer projects pull the skills from here with `/sync-skills`. Nothing project-specific ever
belongs in this repo. The sync set is `SKILLS` in `lib.mjs`: nineteen folders named `link-qc-{N}-{purpose}` in
test-cycle order — 1 setup, 2 review, 3 / 4 manual TCs and their live validation (3L and 4L: the single-file twins of 3 and 4 — a lite twin carries its main skill's number + `L`), 5 automation,
5L the lightweight automation twin of 5 (single file), 6 UI audit (beside the chain, gates nothing), 7-9 the optional Azure loop (TC outcomes, two-way bug sync,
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
| Content | `.Codex/skills/`, `.Codex/commands/`, `docs/steering/` | `Testing/`, `docs/steering/`, `.mcp.json`, synced `.Codex/skills/` |
| Your job here | edit skill instructions, scripts, templates | run the skills |

Paths like `Testing/qa-manifest.json`, `Testing/project-learning.md`,
`Testing/Requirements/US-{id}-{name}/` described throughout the skills refer to the **consumer
project**, not to this repo. Do not create them here.

## Layout

```
.Codex/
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
    link-qc-5-test-run-automation/                 Playwright POM generation (automation inventory first) + staged run (one run-stage.mjs call and one message per stage, isolation check inside) + targeted re-run of the TCs a fix touched (impact.mjs) + 2 compliance gates
      SKILL.md (≈170 lines: orchestrator — workflow with activity names, every-activity rules, block index; `metadata.version` = the skill's semver) INPUT.txt references/ (19, one per activity: intake, results-and-evidence, azure-devops, code-generation, run-plan-and-config, open-questions, coverage, test-data-readiness, test-data-preparation, execution, final-run, structured-returns, compliance-checkpoints, automation-rules, code-craft, validator, run-report, scratch-investigation, azure-mcp-troubleshooting) scripts/ (18 + fixtures/: the 16 below plus tc-hash — mirror of skill 4's — and selftest-tc-hash) assets/ (10: run-report body partial + report-shell mirror, 8 *.template.ts copied into consumer projects)
    link-qc-13-test-run-manual-cli/                (was link-qc-5b-…) manual twin of 5: every TC of an APPROVED document run in full through playwright-cli (no MCP), smoke gate without heal, `AI Oracle` TCs judged by rubric; writes skill 5's report set into skill 5's story folder — report only, gates nothing
      SKILL.md INPUT.txt references/ (10: intake, browser-cli, run-plan, execution-rules, test-data-preparation, ai-response-rules, run-report-manual, open-questions, learning-file, self-review) scripts/ (render-run-report, selftest-run-report, scan-lib + fixtures/run-report/ — mirrors of skill 5's; selftest-manual-run + fixtures/manual-run/ — 5b-only) assets/ (2: run-report body partial + report-shell — mirrors)
    link-qc-6-ui-testing/                          visual UI audit of one implemented screen vs its design (Playwright MCP; optional Figma MCP) or, with no design, vs tokens / consistency / WCAG / RTL — beside the chain, gates nothing
      SKILL.md (≈420 lines, orchestrator) INPUT.txt references/ (10: capture-and-files, no-design-audit, measurement-passes, coverage-passes, bug-metadata, annotation, annotation-fallback, report-template, learning-and-coverage-index, second-round) — no scripts
    link-qc-7-sync-tc-status-to-azure/             Azure loop: latest TC outcomes → ONE Test Plan run (cloud test-plan tools; otherwise NOT_RUN) — SKILL.md INPUT.txt references/qc-contract.md (mirror)
    link-qc-8-sync-bugs-azure/                     Azure loop: two-way bug sync, direction gate (md → Azure creates + pushes · Azure → md pulls · both), ADO-BUG-MAP.md ledger; evidence attached through the contract's capability ladder after the §6b identity check, verified by read-back
      SKILL.md INPUT.txt references/ (qc-contract.md — CANONICAL copy, md-to-azure.md, azure-to-md.md)
    link-qc-9-retesting/                           Azure loop: retest bugs — automated TCs re-run from skill 5's code (run-stage.mjs), the rest through playwright-cli, never the Playwright MCP; the LATEST run-report phase updated in place (pass rate); close / reopen in Azure, THEN the evidence upload; incidental bugs — SKILL.md INPUT.txt references/ (qc-contract.md mirror, automation-rerun.md, browser-cli.md, report-update.md)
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

Every skill folder has `SKILL.md` (what Codex follows) and `INPUT.txt` (what the user must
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
node .Codex/skills/link-qc-1-generate-update-testing-structure/scripts/preflight.mjs      --root <project> --pretty
node .Codex/skills/link-qc-1-generate-update-testing-structure/scripts/validate-setup.mjs --root <project> --pretty [--mcp k=PASS,…] [--sync-report x.json]
node .Codex/skills/link-qc-1-generate-update-testing-structure/scripts/sync-qa-skills.mjs --check|--apply --pretty [--target <dir>] [--only <skill>]… [--replace --yes | --force] [--no-mcp] [--tools] [--branch main]
node .Codex/skills/link-qc-1-generate-update-testing-structure/scripts/selftest.mjs --pretty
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
  `azure-devops-attachments` (`node .Codex/mcp-launchers/azure-devops-attachments.cjs`, template block
  `_optional_azure_devops_attachments_server`, placeholders only, no PAT key) whose launcher runs the
  pinned `@tiberriver256/mcp-server-azure-devops@0.1.49` and derives `AZURE_DEVOPS_PAT` in memory from
  `AZURE_DEVOPS_PAT_B64` when the raw variable is absent. Skills 8 / 9 use it for
  `create_work_item_attachment` / `delete_work_item_attachment` ONLY. Self-hosted projects need
  nothing (their entry already uploads). The launcher asset lives in `assets/mcp-launchers/` and is
  copied by skill 1 Mode B to `.Codex/mcp-launchers/` — outside the sync set, so `/sync-skills` never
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
- `selftest.mjs` (15 cases over `fixtures/mcp/`; case 8 `planReplace` — only our folders replaced / removed; cases 9-12 the optional attachments server: scanner states, migration guard, launcher asset, the validator row on scratch roots; case 13 skill versions: the `metadata.version` parser, semver compare, the status matrix, `scanSuite().versions` and the two validate-setup rows; case 14 the sync arguments: every repeated `--only` (`argValues` — `parseArgs` keeps the last) and the `summary` keys (`syncSummary`: `missing_in_source`, `local_only`)) **exits non-zero on mismatch by design**: the
  sync guard (azure-devops and azure-devops-attachments byte-identical, cloud and self-hosted), the plan never naming
  either, `detectAdoHosting`, `scanMcp` inline-token detection, `scanPat` session-vs-machine
  (probe-injected, never the registry) and the template's placeholder-only check. Run it after
  any change to `lib.mjs`, the template, the launcher asset or the PAT handling.
- `set-playwright-secrets.ps1` / `.sh` (optional, skills 4, 5b and 9) are likewise user-run: per-role
  `{ROLE}_USER` / `{ROLE}_PASSWORD` lines in `~/.link-ai-pro/playwright-secrets.env` and the
  user-level `PLAYWRIGHT_MCP_SECRETS_FILE` pointing at it. `scanBrowserSecrets` checks existence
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
node .Codex/skills/link-qc-5-test-run-automation/scripts/validate-automation.mjs --root <project> --pretty [--files a,b] [--tc-ids <csv|file>] [--req-ids <csv|file>] [--inventory <automation-inventory.md>] [--require-steps] [--strict]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/tc-hash.mjs --tc <TEST-CASES md> [--data <TEST-DATA md>] [--ids a,b] --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-tc-hash.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/render-run-report.mjs --report <TEST-RUN-REPORT-{feature}.md> [--bugs <BUG-REPORT-{feature}.md>] [--runs <dir>] [--out <html>] [--write] [--force] [--strict] [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-run-report.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/watchdog.mjs --plan <group-or-run-plan.json> [--group <name>] --heartbeat <jsonl> [--results <jsonl>] [--now <ISO>] [--grace <ms>] [--stop-reason <text>] [--out <watchdog.json>] [--write] [--strict] [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-watchdog.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/run-stage.mjs --run-file <.runs/phase-N.json> --stage setup|smoke|positive|negative --run first|rerun --stage-tcs <TC,…> --ceilings <group=ms,…> --grace <ms> --log <progress log> --project <name> --cwd <automation root> [--spec <files>] [--groups <names>] [--tcs <TC,…>] [--burn-in <TC,…>] [--extra repeat-each=N,last-failed,workers=N] [--cooldown <ms>] [--cooldown-max <ms>] [--label <text>] [--headless] [--cli <cli.js>] [--cmd "<run command>"] [--stage-json-source <path>] [--strict] [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-run-stage.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/impact.mjs fingerprint|select --root <automation root> [--spec <files>] [--tcs <TC,…>] [--progress <results_root>/artifacts/progress] [--run-file <.runs/phase-N.json>] [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-impact.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/config-inventory.mjs --root <project> [--automation-root <dir>] --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-config-inventory.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/scratch.mjs run --root <automation root> --spec <root>/test-results/qa-scratch/<name>.spec.ts [--config <shared config>] [--project <name>] [--grep <text>] [--timeout <ms>] [--headless] [--results-root <dir>] [--cli <cli.js>] [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/scratch.mjs clean --root <automation root> [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-scratch.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-references.mjs --pretty
node .Codex/skills/link-qc-5-test-run-automation/scripts/cli-heal.mjs start|record|status --results-root <story folder> [--cwd <automation root> --tc <TC-ID>] [--result fixed --root-cause "<text>" --files <a,b> | --result skipped --reason <code> [--note <text>]] [--pretty]
node .Codex/skills/link-qc-5-test-run-automation/scripts/selftest-cli-heal.mjs --pretty
```

- `scan-lib.mjs` is the text engine (comment/string stripper that preserves line numbers, brace
  balancing, relative-import resolution, sha256). It is **self-contained** — never import skill
  1's `lib.mjs` across skill folders, because `/sync-skills` copies one skill folder at a time;
  `parseArgs` and `print` are copied verbatim and must stay behaviourally identical.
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
  pass Checkpoint A / B.
- `selftest.mjs` **exits non-zero on mismatch by design** (it is a harness, not a reporting
  script). Run it after any validator change. Its eighteen cases include the false-PASS guards
  and, for the three timing rules (`wait-network-idle`, `positional-unscoped`, `step-missing`
  behind `--require-steps`), true positives, false-positive guards and false-negative guards on
  `timing*.fixture.ts`; when adding a rule, add the fixture case with it. The fingerprint hashes
  one hop of each config's relative imports (`timeouts.ts`) — case 17.
- `watchdog.mjs` is the freeze decision + result reconstruction for one stage command: it reads
  the heartbeat (`helpers/steps.ts`) and the incremental results (`helpers/progress-reporter.ts`)
  and declares a worker `FROZEN` only when an open step is past its OWN deadline + grace with no
  progress, no newer worker record and no newer result — console silence and a stale stage JSON
  never count. Dry-run by default; `--write` produces the `*.watchdog.json` (completed /
  interrupted / not_started). A heartbeat `tc` of a test covering several TCs ("TC-01,TC-02") counts
  for each; `--stop-reason` names a non-freeze stop (run-stage's outer-ceiling kill) in the reasons.
  It is imported by `run-stage.mjs`, never polled by the model. `selftest-watchdog.mjs` (12 cases,
  golden under `fixtures/watchdog/golden/`) exits non-zero on mismatch.
- `run-stage.mjs` runs ONE stage of a run (`--stage setup|smoke|positive|negative`, `--run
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
  stage message (`update`). **Parallelism never changes a status:** a FAIL from a command with
  workers > 1 (or with a refused request inside its failing step) is re-run ALONE inside the same call
  after a cool-down (max `Retry-After`, `--cooldown` / `--cooldown-max`) — the isolation check: pass
  alone = parallel interference (`interference[]`; the tests that overlapped it are re-run alone too),
  refused again = INCOMPLETE `rate_limited`, more than max(3, 30 %) failures = breaker, no isolation;
  refusals in a command cool the rest of the stage down with half the workers and a scaled ceiling; a
  serial-chain follower Playwright skipped is NOT_RUN `not started: depends on …`. Cumulative counts
  and the smoke gate are phase-wide (all summaries by start time; smoke fail % over TCs with a verdict).
  Every summary carries the per-TC code fingerprint (`impact.mjs`, imported lazily; a failure there is
  a warning, never a stop) at call start and end. Every command gets its OWN Playwright outputDir
  (`artifacts/test-output/phase-{N}/{stage}-{group}[-attempt{n}]/`, `groups[].outputDir`) — Playwright wipes only
  that folder, so no later command deletes an earlier one's traces and failure screenshots; `pruneOutput` removes
  earlier phases' folders and the old flat layout at each call and keeps the phase's newest `OUTPUT_KEEP` (100,
  `output_pruned[]`); `--extra last-failed` gets the previous command's `.last-run.json` seeded. The model starts it as one background command per
  stage and never polls it. `selftest-run-stage.mjs` (22 cases over `fixtures/run-stage/` — a fake
  Playwright that filters `suite.json` with the real regexes and misbehaves on purpose: freeze with a
  grandchild process, quiet long step, malformed heartbeat, hang past the ceiling, missing / stale
  JSON, no tests, secret output, `0xC0000142`, failures only beside other tests, false passes, 429s
  with `Retry-After`, mass failure, a serial chain, flaky repeats, the fingerprint read back by `impact.mjs select`, an outputDir wiped per command like the real one) exits non-zero on mismatch; the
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
  by several TCs —, `outside_scope[]`, `unknown[]`). Read-only, fail-safe (over-selects, never
  under-selects), imports only `scan-lib.mjs`. `selftest-impact.mjs` (40 cases over `fixtures/impact/`,
  a mini POM project) exits non-zero on mismatch.
- `config-inventory.mjs` lists every `playwright*.config.*`, every reference to each (package
  scripts, CI, docs, other configs, code — comments and code fences count) and the settings that
  block a merge; `deletable[]` is the ONLY authority for removing a consolidated config. It never
  deletes. `selftest-config-inventory.mjs` (7 cases over `fixtures/config-inventory/`) exits
  non-zero on mismatch.
- `scratch.mjs` is the **investigation runner** (`references/scratch-investigation.md`, `<scratch_investigation>`):
  ONE temporary probe from `{automation_root}/test-results/qa-scratch/` run with the consumer project's OWN
  `@playwright/test` through a generated overlay `scratch.config.ts` over the shared config (1 worker, no
  retries, list + json reporter, trace + screenshot on, no globalSetup / globalTeardown, one project; the name
  never matches `playwright*.config.*`), with the run-stage variables removed. It refuses a probe outside that
  folder or one that captures evidence, screenshots itself, uses `storageState`, writes files, reads
  `process.env`, prints a credential or names a TC, and refuses while a stage's progress file is fresh; output is
  credential-filtered, a write outside `test-results/` is `violation`, the payload is `kind: investigation,
  officialResult: false`. `test-results/` is in every scanner's skip list, so the validator, `impact.mjs` and
  `config-inventory.mjs` never see a probe. Never a result, evidence, re-run, burn-in or freshness proof;
  `clean` before Checkpoint B (compliance item 50). `selftest-scratch.mjs` (13 cases over
  `fixtures/scratch/` + the impact fixture project) exits non-zero on mismatch.
- `selftest-references.mjs` (3 cases, read-only) checks the contracts BETWEEN the instruction files: Heal Log
  columns cited by name and matching `automation-rules.md` §5 (with the run-report fixture's header and
  `heal_log[]` keys), everything the smoke-gate STOP needs loaded by the stopping activity (block index → file,
  the Workflow Load column), and the block index against the blocks. Run it after editing the Workflow table, the
  block index, a Heal Log passage or a stop path; it exits non-zero on mismatch.
- `assets/*.template.ts` (`playwright.config`, `timeouts`, `steps`, `progress-reporter`,
  `console-guard`, `network-guard`, `rate-limit`, `test-data`) are TypeScript the skill copies INTO a
  consumer project when the equivalent is absent (`network-guard` and `rate-limit` always — they do
  nothing without `PW_RATE_LIMITS`, so learning a limit changes the run plan, never code). They are never executed here; the consumer-project acceptance probe in
  `<shared_config>` is what verifies them, and it is reported `NOT_RUN` in this repo.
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
  the provenance line gains an optional `comments=` hash (v1.0 pages still verify). The contract
  lives in `references/run-report.md` (§9b comments, §10 templates).
- `selftest-run-report.mjs` exits non-zero on mismatch by design; its 32 cases (23 PARTIAL rows, 24 reviewer comments, 25 one shell per page, 26 shell + kit mirror with 3 / 4, 27 the `ai_rubric_failure` classification, 28 the full mirror with 5b — renderer, harness, scan-lib, both templates, run-report fixtures, 29 the test-data readiness decisions counted per phase, 30 the TC status tracker, 31 navigation markup, 32 `rate_limited` and the documented `interrupted:` / `not started:` / `cleanup_incomplete` reasons accepted without a warning) run on a temporary
  copy of `scripts/fixtures/run-report/automation/` (a story with two phases, two bugs and PNG
  stubs) and compare against `scripts/fixtures/run-report/golden/`. Regenerate the golden only for
  a deliberate change (command in the fixture README).

### `skills/link-qc-13-test-run-manual-cli/scripts/`

```bash
node .Codex/skills/link-qc-13-test-run-manual-cli/scripts/render-run-report.mjs --report <TEST-RUN-REPORT-{feature}.md> [--bugs <BUG-REPORT-{feature}.md>] [--runs <dir>] [--out <html>] [--write] [--force] [--strict] [--pretty]
node .Codex/skills/link-qc-13-test-run-manual-cli/scripts/selftest-run-report.mjs --pretty
node .Codex/skills/link-qc-13-test-run-manual-cli/scripts/selftest-manual-run.mjs --pretty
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
node .Codex/skills/link-qc-3-generate-manual-test-cases/scripts/render-tc-review.mjs --tc <TEST-CASES-{feature}.md> [--data <TEST-DATA.md>] [--out <html>] [--lang en|ar] [--strings <json>] [--comments <md>] [--write] [--write-skeleton] [--emit-keys] [--force] [--strict] [--pretty]
node .Codex/skills/link-qc-3-generate-manual-test-cases/scripts/selftest.mjs --pretty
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
script enforces it — check with `sha256sum .Codex/skills/link-qc-*/references/azure-mcp-troubleshooting.md`
(eight identical hashes) before a commit. Each in-scope `SKILL.md` carries one short "Azure MCP failure"
block that links the guide and keeps the skill's own outcome wording (STOP / BLOCKED / `NOT_RUN` / drop to
`local`); the guide's §4 steps must match the prompts of `set-azure-devops-pat.ps1` / `.sh` word for word.
Row 7 (the optional `azure-devops-attachments` server) names the pinned package in its warm-up command — change it
together with `ADO_ATTACHMENTS_PACKAGE_PIN`, the launcher asset and `mcp-setup.md` §2d, then re-copy all eight.

## Mirrored files — skills 7, 8 and 9

`references/qc-contract.md` is byte-identical in `link-qc-7-sync-tc-status-to-azure`, `link-qc-8-sync-bugs-azure`
(canonical copy) and `link-qc-9-retesting`; its MIRROR banner says so. No script enforces it — check with
`sha256sum .Codex/skills/link-qc-{7,8,9}-*/references/qc-contract.md` (three identical hashes) before a commit.
Skill 9 applies skill 8's push and create procedures inline (it reads
`../link-qc-8-sync-bugs-azure/references/md-to-azure.md` when present and falls back to contract §§4–6);
change a procedure there and re-read skill 9's steps 5–7.

## Conventions to keep

**Skill front-matter** needs `name` and `description`. The `description` is the trigger — keep its
trigger phrases when editing, and keep it in step with `INPUT.txt`. Add `argument-hint` where
useful, `model: Codex-opus-5` where the skill already sets it, `metadata: version: "x.y.z"` where the skill is
versioned (skill 5), and
`disable-model-invocation: true` for skills with side effects or session-wide effect (1, 12). Skill 1's
`allowed-tools` pre-approves only the three read-only script invocations — every mutation must go
through the normal permission flow. Skill 3 pre-approves only its two scripts
(`Bash(node *render-tc-review.mjs*)`, `Bash(node *selftest.mjs*)`) and has no Playwright MCP
at all. Skill 4 pre-approves the same two scripts plus
`Bash(playwright-cli *)` and `Bash(npx --no-install playwright-cli *)` and has **no MCP server of
any kind** — never add `mcp__playwright` to it. Skill 5b
pre-approves its three scripts (`Bash(node *render-run-report.mjs*)`, `Bash(node *selftest-run-report.mjs*)`,
`Bash(node *selftest-manual-run.mjs*)`) plus the same two `playwright-cli` forms and likewise has **no MCP
server of any kind** — never add `mcp__playwright` to it. Skill 9 pre-approves skill 5's three scripts it
calls by path (`Bash(node *run-stage.mjs*)`, `Bash(node *impact.mjs*)`, `Bash(node *render-run-report.mjs*)`),
the same two `playwright-cli` forms, `mcp__azure-devops` and exactly the two attachment tools — never
`mcp__playwright` (user decision, 2026-10-19).

**When adding or renaming a skill**, update all of: `scripts/lib.mjs` (`SKILLS`,
`SKILL_RENAMES` — the old folder → new folder map that `sync-qa-skills.mjs --apply` uses to remove a
consumer's legacy folder and `validate-setup.mjs` reports as a WARN row —, `LEARNING_MODEL_SECTIONS`,
`LEARNING_LEGACY_HEADINGS` when a heading number changes, and, when it owns a folder, `TESTING_FOLDERS`),
`assets/project-learning.template.md`, the skill's own `SKILL.md` + `INPUT.txt`, skill 1's
`SKILL.md` / `INPUT.txt` counts, its `references/` (`testing-layout.md` chain + folder table,
`validation-contract.md` counts, `mcp-setup.md`, `project-learning-protocol.md`, `run-modes.md`,
`skills-sync.md`, `toolchain.md` when it needs a tool), `.Codex/commands/sync-skills.md`, the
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

**When changing the TC document contract** (header lines incl. `Tag convention`, frozen anchors,
the per-TC shape incl. the optional `Tags` field, the `[A{n}]` / `[E{n}]` / `[D{n}]` reference
tokens and the `(intentional input)` escape, the `[HUMAN]` step marker, the six validation states
and their draft reasons (incl. `human step pending`), the PB / Q shapes, the stamp metadata keys
`tool` / `outcome-check` / `screenshot`, the TEST-DATA `## 0. Environment` / `## 1. Accounts`
tables, the optional `AI Oracle` field — after `Data Oracle`: Intent · Must contain · Must not contain ·
Language · Max length · Repeats / Pass threshold), keep in step: skill 3 `references/deliverables.md` + `tc-design.md` + `self-review.md`,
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
`<bug_report_format>` (`references/final-run.md`) / `<checkpoint_b>` (`references/compliance-checkpoints.md`
§4a) blocks and the checklist (`references/structured-returns.md`), `INPUT.txt`,
skill 1's `references/testing-layout.md` and `README.md`.

**When changing skill 5's compliance rules**, keep these five in step: the `<checkpoint_a>` /
`<checkpoint_b>` blocks (`references/compliance-checkpoints.md` §3a / §4a) and `<quality_checklist>`
(`references/structured-returns.md`), with the every-activity rules of `SKILL.md`, the derived checklist in
`references/compliance-checkpoints.md`, the `[M]` / `[R]` tags in `references/code-craft.md`, the
rule catalogue in `scripts/validate-automation.mjs` (`RULES` + `LIMITS`) and the exemptibility lists in
`references/validator.md`. A new rule needs a `scripts/fixtures/` case and a `selftest.mjs`
expectation — a true positive, a false-positive guard and a false-negative guard — or it is
unverified.

**When changing skill 5's shared config / timeout contract** (the setting table, the env-var
names, the timeout keys, the heartbeat / results record shapes, the watchdog verdicts, the
consolidation procedure, the stage messages), keep in step: `<shared_config>`
(`references/run-plan-and-config.md`) / `<live_progress>` / `<staged_execution>` / `<first_run>`
step 2b (`references/execution.md`) and the Timeout policy section (`references/structured-returns.md`),
`references/code-craft.md` §8-9 and §14, the eight `assets/*.template.ts`, `scripts/watchdog.mjs` +
`selftest-watchdog.mjs` + its fixtures, `scripts/run-stage.mjs` + `selftest-run-stage.mjs` +
`fixtures/run-stage/`, `scripts/impact.mjs` + `selftest-impact.mjs` + `fixtures/impact/` (the summary
`code{}` shape and the part ids), `scripts/config-inventory.mjs` + its harness,
`references/run-report.md` (§3 folder contract, §7 `timeouts` / `watchdog_events` /
`merged.stages[].source`), `INPUT.txt`, skill 1's `references/testing-layout.md` and `README.md`.
Deliberate departures from community Playwright practice are listed in code-craft §15 — change
one only on an explicit user instruction, and update the row.

**Progressive disclosure.** `SKILL.md` stays compact and delegates detail to `references/*.md`
loaded per step (skill 1 ≈ 110 lines over 9 references; skill 5 ≈ 180 lines over 18 references,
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
  on the final code, both of which must PASS for the delivered scope. The scanner gate is not the
  compliance gate — open `review[]` / `notRun[]` items must be closed by semantic review or the
  checkpoint is BLOCKED.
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
- **Skill 5 runs from ONE shared `playwright.config.ts`** (Chrome, headed, 2 workers,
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
- `.Codex/agents/` is empty (a second working directory of agents may be attached to a session;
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
`metadata.version`, and that all sixteen self-test harnesses pass (skill 1's
`selftest.mjs`; skill 5's validator, run-report, watchdog,
config-inventory, tc-hash, run-stage, impact, scratch and references harnesses; the mirrored one in skills 3 and 4 including its
mirror case; and skill 5b's `selftest-run-report.mjs` — the run-report mirror — and
`selftest-manual-run.mjs`; skill 16's `selftest.mjs`), before committing.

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
