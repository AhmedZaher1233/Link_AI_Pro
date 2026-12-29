# CLAUDE.md

Guidance for Claude Code when working **inside this repository**.

## What this repo is

`Link_AI_Pro` is the **canonical source** for a suite of Claude Code QA skills that carry a User
Story from requirement review → manual test cases (design) → optional live validation →
implementation audit → Playwright automation or a manual run → retest. It contains **no
application code, no build and no application test suite** — the deliverable is
prompt/instruction content plus zero-dependency Node scripts (five `.mjs` + three pairs of user-run
shell scripts under skill 0, the run-report renderer + its two
self-tests under skill 13, the coordination layer and the TC hash hosted under skill 5.2, skill 14's page tool, skill 16's
pipeline scripts, skill 9's report-to-CSV script, skill 4's run-control script + its self-test) and skill 15's PowerShell. The root `package.json` / `.gitignore` are AUTHORING tooling only (the three
plugin scripts `build:plugin` / `check:plugin` / `test:plugin` — no dependency, nothing to install); never synced.

Consumer projects pull the skills from here with `/sync-skills`. Nothing project-specific ever
belongs in this repo. The sync set is `SKILLS` in `lib.mjs`: seventeen folders named `link-qc-{N}-{purpose}` in
test-cycle order — 0 setup, 1 the risk-based test strategy (optional, project level, gates nothing; the later skills read the plan it generates for priorities), 2 review, 3L manual TCs (design), 4 run control (below), 5.1 the optional live validation of the TCs (one file — the only validator),
5.2 automation (single file), 6 UI audit (beside the chain, gates nothing), 8 retest of fixed bugs (Azure DevOps),
9 the spelling and grammar check of the interface text in Arabic / English (beside the chain, optional, gates nothing; text from the code first,
playwright-cli only as a fallback; added 2026-12-23 as skill 17), 10 white-box, 11 business rules, 12 the ADHD chat output style (beside the chain, chat only,
writes nothing), 13 the manual CLI run (report only; was `link-qc-5b-test-run-manual-cli`, prose still calls it "5b"),
14 the visual planner (a plan / spec → interactive HTML breakdown, beside the chain), 15 the Azure DevOps self-hosted agent setup
(this Windows machine becomes a pipeline agent), 16 the Classic pipeline that runs the automation in Azure DevOps (both beside the chain,
optional, gate nothing — the number 15 once belonged to the Workbench app, never released as a skill), and 4 run control (one lead in the main conversation + worker subagents that run skills 13, 5.1, 5.2, 3L and 10 on ONE spec behind one approved run plan — above the chain, optional, gates nothing, replaces no skill; added 2026-12-24 as skill 18). Every folder name equals its frontmatter `name`. Prose says
"skill N" with these numbers; earlier folder names live only in `SKILL_RENAMES` (consumer migration). **Renumbered 2026-12-03 (user
decision):** the publish skill (the old skill 4, `link-qc-4-publish-test-cases-azure`) was deleted — publishing to Azure DevOps is done by the
Link QC Workbench app, and `SKILL_RENAMES` maps its folder to `null` (retired: never downloaded again, removed from a consumer project by the next
sync); the validator took number 4 (was 3c); the lite twins were renamed 3-lite → 3L, 3c-lite → 4L, 5c → 5L. In older text and in documents
stamped before that date "3c" means the full validator (later skill 4, itself retired on 2026-12-23), and "the publisher" in the skills means the Workbench app. **Renamed 2026-12-16 (user decision):** the purpose part of every folder now says what the skill does (e.g. `link-qc-1-generate-update-testing-structure` → `link-qc-1-setup-qa-project-foundation`); the previous names are in `SKILL_RENAMES`. Earlier CHANGELOG entries keep the old names.
**Renumbered 2026-12-23 (user decision):** setup moved from number 1 to 0 (`link-qc-1-setup-qa-project-foundation` → `link-qc-0-setup-qa-project-foundation`, in `SKILL_RENAMES`; the learning heading `### Setup Model (skill 1)` → `### Setup Model (skill 0)`, renamed in place through `LEARNING_LEGACY_HEADINGS`) and number 1 went to the new test-strategy skill `link-qc-1-create-risk-based-test-strategy` (learning section `### Test Strategy Model (skill 1)`, folder `Testing/Test-Strategy/`). In CHANGELOG entries, release notes and consumer documents written before that date "skill 1" means setup. The helper skill `testing-strategy` was deleted the same day.
**Retired 2026-12-23 (user decision):** the full skills 3 (manual TC design with the rendered review page), 4 (the full live
validator and, at the end, the owner of the review-page renderer), 5 (the gated Playwright automation with its runner), 7 (TC
outcomes → Azure Test Plan) and 8 (two-way bug sync) were deleted; the numbers 3 and 5 are not reused, 4 went to run control and 8 to the retest skill on 2026-12-25 (7 is taken by the draft performance and accessibility skill, not in `SKILLS` yet), and
`SKILL_RENAMES` maps the five folders and every earlier name of theirs (3b and 3c included) to `null`. What remains of them: the
lite skills 3L, 5.1 and 5.2 do the design, the live validation and the automation — 5.1 reads nothing from the full validator's folder, so it
needed no change; skill 13 owns the run-report renderer and the report shell; the scripts other skills still call by path
(`capacity.mjs`, `tc-hash.mjs`) are hosted in 5.2's `scripts/`; bugs reach Azure DevOps through the Link QC Workbench app and
skill 8 retests them; nothing pushes TC outcomes to a Test Plan. **No skill renders a `TC-REVIEW-*.html` review page any more**
— the review renderer, its template, harness and fixtures left this repository with the full validator, and the Workbench app shows test
cases as pages from its own copy. There is no `--revision` mode any more — a design change is a re-run of skill 3L with the
corrections. The learning-file headings `(skill 3)`, `(skill 5)` and `(skills 7 to 9)` keep their names on purpose (3L / 5.2 / 8 write
them; renaming needs a consumer migration). Earlier CHANGELOG entries describe the retired skills.
**Renumbered 2026-12-25 (user decision):** run control 18 → 4 (`link-qc-4-plan-and-run-all-tests-for-a-spec`), the live validator
4L → 5.1 (`link-qc-5.1-validate-test-cases-live-in-app-lite`), the automation 5L → 5.2
(`link-qc-5.2-automate-and-run-playwright-tests-lite`); only the numbers changed, the old folders are in `SKILL_RENAMES`, 3L keeps its
name. **"Skill 4" is now run control**: where an older text, document or CHANGELOG entry says "skill 4" it means the retired full
validator (before that the publish skill), "4L" means 5.1, "5L" 5.2, "18" run control. The learning heading `### CLI Validation Model
(skill 4)` → `(skill 5.1)` (`LEARNING_LEGACY_HEADINGS`; skill 5.1 also renames it in place) and the header stamp is `by 5.1 on …`.
A bare "5.1" can also be section 5.1 of the detailed testing plan: write "section 5.1" for the plan and "skill 5.1" where both occur.
**Renumbered again 2026-12-25 (user decision):** the retest 9 → 8 (`link-qc-8-retest-fixed-bugs`), the spelling check 17 → 9
(`link-qc-9-check-spelling-and-grammar-arabic-english`); old folders in `SKILL_RENAMES`, `### Spelling Check Model (skill 17)` → `(skill 9)` in
`LEARNING_LEGACY_HEADINGS`. **In an older text, report, ledger or learning file "skill 9" means the retest** (now 8), "skill 17" the spelling
check, and "skill 8" the retired bug sync. The retest marks its report rows `(retest — skill 8)`; an older `(retest — skill 9)` row is its
own and stays as written (no script parses the number).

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
    link-qc-0-setup-qa-project-foundation/   QA foundation: audit / repair / restructure
      SKILL.md INPUT.txt references/ (10, incl. azure-mcp-troubleshooting.md — CANONICAL, mirrored in 2, 8, 11) scripts/ (4 .mjs + selftest.mjs + fixtures/mcp/ + set-azure-devops-pat + check-azure-devops-pat + set-playwright-secrets .ps1/.sh) assets/ (4 templates + mcp-launchers/azure-devops-attachments.cjs)
    link-qc-1-create-risk-based-test-strategy/   OPTIONAL, project level: specification / RSD → `Testing/Test-Strategy/` test-strategy.md + detailed-testing-plan.md + questions-and-assumptions.md + capability-assessment.md (risk-based priorities; plan section 5.1 Traceability and 8.1 Run sheet are frozen tables other skills read) — gates nothing
      SKILL.md INPUT.txt references/ (4: analysis-rules, organization-skills — the suite skills and files it reads —, product-based-projects, section-rules) assets/ (3 templates) — no scripts, no MCP; learning section `Test Strategy Model (skill 1)`
    link-qc-2-review-requirements-for-testability/                 story/spec → REQ-*.md + review
    link-qc-3L-design-manual-test-cases-lite/     manual TCs in one pass from ONE SKILL.md, DESIGN ONLY — no renderer, no HTML page; writes TEST-CASES / TEST-DATA in the frozen format skills 5.1, 5.2 and 13 read; learning section `Manual TC Model (skill 3)`
      SKILL.md only — no INPUT.txt, references, scripts or assets
    link-qc-4-plan-and-run-all-tests-for-a-spec/         run control for ONE spec: code + risk analysis (skill 10's method, special sequences, old-bug patterns) → additional test cases drafted by 3L → a read-only readiness look → `RUN-PLAN-{feature}.md` (ordered tasks, each with its skill; every TC routed once: 13 · 5.1>5.2 · 5.2 · the lead's own re-run; checked against the strategy) → ONE approval → the additional cases added to the story's TC file (status unchanged) + the approved strategy updates → worker subagents with `--answers` / `--unattended` → verdict checks → ONE merged report per story in skill 13's `## Phase N` shape — above the chain, gates nothing
      SKILL.md INPUT.txt references/ (8: risk-and-sequences, form-validation-checklist, journeys, grouping-and-lanes, run-plan, answers-file, worker-briefs, execution-and-summary) scripts/ (run-control.mjs, tasks.mjs, additional.mjs, strategy.mjs, journeys.mjs, forms.mjs, selftest.mjs + fixtures) — no assets, no MCP; `disable-model-invocation: true`; learning section `Run Control Model (skill 4)`
    link-qc-5.1-validate-test-cases-live-in-app-lite/ OPTIONAL live validation of a TC doc through playwright-cli from ONE SKILL.md (no MCP, no scripts, no page, no session hold) — the only validator; NO scope gate (walks every TC); patches TEST-CASES / TEST-DATA in place; learning section `CLI Validation Model (skill 5.1)`
      SKILL.md only — no INPUT.txt, references, scripts or assets
    link-qc-5.2-automate-and-run-playwright-tests-lite/           approved TCs → POM automation → smoke / positive / negative behind the 30 % gate → markdown run + bug report, from ONE SKILL.md (no subagents, no HTML page; on this PC or as a story run on the team's Azure pipeline through skill 16)
      SKILL.md + scripts/ (HOSTED for other skills, never named or run by 5.2: capacity, ledger-exec, scan-lib, tc-hash, selftest-capacity, selftest-tc-hash, fixtures/capacity + fixtures/tc-hash) — no INPUT.txt, references or assets
    link-qc-13-run-manual-tests-with-playwright-cli/                (was link-qc-5b-…) every TC of an APPROVED document run in full through playwright-cli (no MCP), smoke gate without heal, `AI Oracle` TCs judged by rubric; writes the run report set (TEST-RUN-REPORT md + rendered HTML, BUG-REPORT) — report only, gates nothing; OWNER of the run-report renderer and its contract
      SKILL.md INPUT.txt references/ (12: intake, browser-cli, run-plan, execution-rules, test-data-preparation, ai-response-rules, run-report (the contract), run-report-manual, open-questions, learning-file, self-review, unattended — the `--answers` / `--unattended` mode) scripts/ (render-run-report, selftest-run-report, selftest-manual-run, scan-lib + fixtures/run-report/ + fixtures/manual-run/) assets/ (2: run-report body partial + report-shell)
    link-qc-6-audit-ui-against-design/                          visual UI audit of one implemented screen vs its design (Playwright MCP; optional Figma MCP) or, with no design, vs tokens / consistency / WCAG / RTL — beside the chain, gates nothing
      SKILL.md (≈420 lines, orchestrator) INPUT.txt references/ (10: capture-and-files, no-design-audit, measurement-passes, coverage-passes, bug-metadata, annotation, annotation-fallback, report-template, learning-and-coverage-index, second-round) — no scripts
    link-qc-8-retest-fixed-bugs/                           retest bugs through playwright-cli only (never the Playwright MCP, never automation code); the LATEST run-report phase updated in place (pass rate); close / reopen in Azure, THEN the evidence upload; incidental bugs; its own environment lease + one session hold per browser through 5.2's capacity.mjs — SKILL.md INPUT.txt references/ (qc-contract.md and md-to-azure.md — single copies, owned here; browser-cli.md, report-update.md, coordination.md, azure-mcp-troubleshooting.md mirror)
    link-qc-9-check-spelling-and-grammar-arabic-english/  spelling / grammar / punctuation / style check of the interface text, Arabic / English / both (the language is its FIRST question); text from the project's code by default, the running site through playwright-cli (never the Playwright MCP) only for a language the code cannot serve; translation gaps with both languages from code; writes a Markdown report + CSV in `Testing/Spell-Check/` — beside the chain, gates nothing, read-only on source code
      SKILL.md INPUT.txt references/ (4: text-from-code, browser-cli, language-rules, report — the report contract) scripts/ (report-to-csv.mjs, selftest.mjs + fixtures/sample + fixtures/golden) assets/ (page-text.js — the page reader loaded by `playwright-cli run-code --filename`) — learning section `Spelling Check Model (skill 9)`
    link-qc-10-audit-implementation-vs-requirement/                  code audit against a requirement
    link-qc-11-find-undocumented-business-rules/            code-enforced rules (EARS) not in the spec
    link-qc-12-adhd-friendly-chat-output/                  ADHD chat output style + QA-pipeline overlay (was `i-have-adhd`); chat only, writes no file
      SKILL.md INPUT.txt references/qa-pipeline.md — no scripts, no learning section, no MCP
    link-qc-14-visualize-plan-as-html/                      plan / spec / PRD → one interactive HTML breakdown beside the document (optional Egyptian Arabic, in-page answers + comments; Save writes answers to clarification_register.md, the plan, or nowhere) — beside the chain, gates nothing
      SKILL.md INPUT.txt README.md references/ (3: arabic-egyptian, design-system, interactive-elements) scripts/ (launch.ps1 / .sh, page-tool.mjs, selftest.mjs) assets/ (review-system.css / .js)
    link-qc-15-setup-azure-devops-self-hosted-agent/      this Windows machine → an Azure DevOps self-hosted pipeline agent (PowerShell; pool list / create, verified download, Windows service, online check, troubleshoot, remove) — beside the chain, gates nothing; REST with the suite's PAT
      SKILL.md (`metadata.version`) INPUT.txt README.md references/ (3: pat-and-permissions, troubleshooting, smoke-test-pipeline.yml) scripts/ (AzDoAgent.Common.psm1 + 10 .ps1) — no assets, no learning section, no MCP
    link-qc-16-create-azure-classic-playwright-pipeline/  an Azure DevOps CLASSIC build pipeline (never YAML) that runs the Playwright automation on an agent pool: variable group per environment, TestModule, reruns of failed tests behind a threshold, Tests tab + HTML report, Production gate, one-story runs for 5.2 — beside the chain, gates nothing; REST with the suite's PAT
      SKILL.md (`metadata.version`) INPUT.txt README.md references/ (7, incl. story-run.md and suite-automation.md — the CI profile of a suite automation project) scripts/ (azdo, check-permissions, inspect-repo, build-definition, pipeline-run, lib/pat.mjs, selftest.mjs + fixtures/) assets/ci/ (the files copied into the consumer's {automation root}/ci/)
    find-skills/ and any other folder not in `SKILLS`     helper or in-progress skills (not part of the sync set — `SKILLS` is the only authority)
  commands/sync-skills.md                  thin wrapper over scripts/sync-qa-skills.mjs
docs/steering/                             L1 / L2 / L3 quality-authority documents
README.md                                  the full user-facing documentation — keep it current
plugin/                                    the Claude Code plugin `link-qc` — manifest, tester release notes, what's-new hook, build + self-test (its output goes to `~/.link-ai-pro/plugin-build/`, outside the repository)
```

Every skill folder has `SKILL.md` (what Claude follows); the full skills also have `INPUT.txt` (what the user must
provide / gets back) — the lite skills (3L, 5.1, 5.2) are ONE file by design. Read `README.md` for the pipeline diagram and the shared conventions; it is
the most complete description of the system and is treated as part of the product.

## Scripts

Node ≥ 18, ESM, zero dependencies, result returned as a JSON payload (`--pretty` for
human output); read-only unless stated. Skill 0 owns the project-setup scripts, skill 13
the run-report renderer (the review-page renderer left the repository with the full validator); skill 5.2's `scripts/` hosts the machine-wide coordination layer (`capacity.mjs`) and the canonical
TC hash, called by other skills by path. No script of the suite starts the consumer project's Playwright any more (5.2 runs
`npx playwright test` itself, as its SKILL.md says, and so does skill 4's lead for its own re-runs); the scripts that write are the run-report renderer (only behind `--write`),
`capacity.mjs` (only its own coordination directory under `~/.link-ai-pro/`), skill 14's page tool (its own HTML page),
skill 9's `report-to-csv.mjs` (the CSV copies beside its report, only behind `--write`), skill 4's `run-control.mjs` (its run folder, the story's merged report and the ledger; after the approval also the story's TC files and the detailed testing plan; only behind `--write`) and skill 16's Azure DevOps scripts (below).

### `skills/link-qc-0-setup-qa-project-foundation/scripts/`

The three `.mjs` entry points always exit 0 — the result lives in the payload; `selftest.mjs` is
the harness and exits non-zero on mismatch.

```bash
node .claude/skills/link-qc-0-setup-qa-project-foundation/scripts/preflight.mjs      --root <project> --pretty
node .claude/skills/link-qc-0-setup-qa-project-foundation/scripts/validate-setup.mjs --root <project> --pretty [--mcp k=PASS,…] [--sync-report x.json]
node .claude/skills/link-qc-0-setup-qa-project-foundation/scripts/sync-qa-skills.mjs --check|--apply --pretty [--target <dir>] [--only <skill>]… [--replace --yes | --force] [--no-mcp] [--tools] [--branch main]
node .claude/skills/link-qc-0-setup-qa-project-foundation/scripts/selftest.mjs --pretty
```

- `lib.mjs` holds every shared scanner and **all the canonical constants** (`SKILLS`,
  `TESTING_FOLDERS`, `STEERING_CANONICAL`, `LEARNING_*`, `MCP_REQUIRED`, `DOCX_*`, `MANIFEST`).
  Change a name there first, then everywhere it is echoed in prose.
- **Skill versions** (`skillVersion` / `compareSemver` / `versionStatus` in `lib.mjs`): the ONE source of a
  skill's version is its SKILL.md front-matter `metadata:` → `version: "x.y.z"` (Agent Skills form; only the two
  pipeline skills declare one: 15 — 2.0.0, 16 — 3.0.0). `sync-qa-skills.mjs` reports `versions[]` (installed vs source, `versionStatus` current ·
  update-available · ahead-of-source · not-installed · pre-versioning · unversioned; `--apply` adds
  `installedAfter` / `statusAfter`, a self re-run `installedBefore`); `scanSuite().versions` feeds the
  `QA Skills` row and a version behind the source makes `Skills current` WARN. Bump rule: **MAJOR** — a
  consumer must change something or an existing delivery stops passing (a flag, script, output file or
  schema such as `skill6-run/1` / the report shape / the folder whitelist removed or
  renamed, stricter gate semantics, a newly required input or MCP server); **MINOR** — a backward-compatible
  capability (new flag, script, reference, optional field); **PATCH** — wording, token trimming, pointer
  fixes, a script fix with unchanged contracts. Bump in the same change and name `link-qc-16 x.y.z` in
  the CHANGELOG entry.
- `sync-qa-skills.mjs` **refuses to run when the git origin is this repo** — use `git pull` here.
  It is the single implementation of sync; `sync-skills.md` must stay a wrapper and never
  re-describe the algorithm in prose.
- **Clean replace** (`--apply --replace --yes`): deletes each of OUR skill folders (`SKILLS` + legacy
  `SKILL_RENAMES`) and re-downloads it whole (staged, old folder restored on failure), and overwrites
  `sync-skills.md`; local edits and extra files in those folders are lost. `planReplace()` in `lib.mjs` is
  the only decider — any other skill folder is `keep`, a folder missing in the source is `refused`. The
  script refuses `--replace` without `--yes`; `/sync-skills` and skill 0 (Mode B / C / new) ask ONCE with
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
  `AZURE_DEVOPS_PAT_B64` when the raw variable is absent. Skill 8 uses it for
  `create_work_item_attachment` / `delete_work_item_attachment` ONLY. Self-hosted projects need
  nothing (their entry already uploads). The launcher asset lives in `assets/mcp-launchers/` and is
  copied by skill 0 Mode B to `.claude/mcp-launchers/` — outside the sync set, so `/sync-skills` never
  writes it; the scanner reports `launcherExists` / `launcherCurrent` (sha256 vs the asset, CRLF
  normalised) and the `Azure DevOps attachments MCP` row is WARN at worst (absent on cloud, launcher
  missing / not referenced / outdated, literal token) and PASS "not needed" on self-hosted. Bump the pin in
  `ADO_ATTACHMENTS_PACKAGE_PIN` AND the launcher together (selftest case 11 asserts they agree).
- `selftest.mjs` (18 cases over `fixtures/mcp/`; case 17 the plugin install — `scanPluginInstall` by the scripts' own location, the suite read from the plugin, `Skill delivery`, a sync that fetches and writes nothing; case 16 the automation type definitions — `scanAutomationTypes` and the `Automation types` row; case 15 the execution limits — `scanExecutionLimits` (the coordination directory, the Auto ceiling on a fixed host with `config.json` as its bound, the fallback, a saved `QA_LEDGER`, lower-only overrides, `QA_LEDGER=off` = exclusive, a torn ledger) and the `Execution limits` / `Coordination directory` rows, constants read from skill 5.2's hosted `capacity.mjs` (either folder name); case 8 `planReplace` — only our folders replaced / removed; cases 9-12 the optional attachments server: scanner states, migration guard, launcher asset, the validator row on scratch roots; case 13 skill versions: the `metadata.version` parser, semver compare, the status matrix, `scanSuite().versions` and the two validate-setup rows; case 14 the sync arguments: every repeated `--only` (`argValues` — `parseArgs` keeps the last) and the `summary` keys (`syncSummary`: `missing_in_source`, `local_only`)) **exits non-zero on mismatch by design**: the
  sync guard (azure-devops and azure-devops-attachments byte-identical, cloud and self-hosted), the plan never naming
  either, `detectAdoHosting`, `scanMcp` inline-token detection, `scanPat` session-vs-machine
  (probe-injected, never the registry) and the template's placeholder-only check. Run it after
  any change to `lib.mjs`, the template, the launcher asset or the PAT handling.
- **Automation type definitions** (`AUTOMATION_DEV_PACKAGES` = `@types/node` + `typescript`, `scanAutomationTypes` →
  preflight `automationTypes`, row `Automation types`, WARN at worst): automation code imports `node:*` and reads
  `process.env`, and skill 5.2's compile check runs the project's own `tsc --noEmit`; the scanner finds the automation root (manifest
  `paths.automationRoot` → `Testing/Automation` → root) and needs each package declared AND installed (`node_modules`
  searched upward, never above the project root); only a Playwright project counts. Mode B/C/new installs the missing ones
  in the automation root (`npm install --save-dev …`, normal permission flow, `toolchain.md`). Selftest case 16.
- `set-playwright-secrets.ps1` / `.sh` (optional; the playwright-cli skills 5.1, 13, 8 and 9) are likewise user-run: per-role
  `{ROLE}_USER` / `{ROLE}_PASSWORD` lines in `~/.link-ai-pro/playwright-secrets.env` and the
  user-level `PLAYWRIGHT_MCP_SECRETS_FILE` pointing at it. `scanExecutionLimits` (rows `Execution limits` /
  `Coordination directory`, `references/toolchain.md` "Execution limits") reads the machine ceiling and the
  coordination directory of skills 8 and 13 with the rules of 5.2's hosted `capacity.mjs` — read-only; skill 0 never
  writes `config.json` or raises a limit. `scanBrowserSecrets` checks existence only; nothing in this repo ever reads
  the secrets file.
- `sync-qa-skills.mjs --apply --tools` (opt-in) installs `@playwright/cli` globally, runs
  `playwright-cli install-browser` and adds `.playwright-cli/` to `.gitignore` (skills 5.1, 13, 8 and 9), and
  runs `<python> -m pip install pillow numpy` **only when `scanPython` found an interpreter**
  (link-qc-6-audit-ui-against-design's static-image annotation; the interpreter itself is never installed) — the only
  machine-level installs the suite performs; `planTools()` in `lib.mjs` is the single read-only
  plan shared with `preflight.mjs` / `validate-setup.mjs` (rows `Playwright CLI*` and
  `Python + Pillow` WARN at worst). None of it is a prerequisite for any other skill;
  `--check` only reports.
- MCP servers: `MCP_REQUIRED` (`playwright`, `azure-devops`, `docx`) are FAIL when missing;
  `MCP_OPTIONAL` (`figma`, link-qc-6-audit-ui-against-design only — Figma's hosted server at `FIGMA_MCP_URL`, `"type":
  "http"`, OAuth through `/mcp`, never a token in a file) is reported under `mcp.optional` and
  its `Figma MCP` row is WARN at worst. The template keeps it under
  `_optional_figma_server_for_qc_ui`; skill 0 adds it only on request. `MCP_OPTIONAL` also lists
  `azure-devops-attachments` (cloud projects only, added with every cloud entry without asking — see
  the attachments bullet above); its row is WARN at worst too.

### `skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/` — hosted here, never run by 5.2

```bash
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs status|config|sweep|reclaim [--dry-run] [--capacity-dir <dir>] [--pretty]
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs lease acquire --env <url,…> [--test-data <TEST-DATA md>] [--aliases a=b,…] --run-file <f> [--run-id <id>] [--wait <ms>] [--no-dns] | lease status|release (--env <…> | --env-id <id>) [--run-file <f>] [--quiet-ms <ms>]
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs hold acquire --run-file <f> [--run-id <id>] --session <playwright-cli -s= name> [--wait <ms>] [--label <text>] [--strict] | hold track --token <t> | hold release (--token <t> | --run-file <f> [--run-id <id>] [--session <name>]) [--wait <ms>] [--strict]
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/selftest-capacity.mjs --pretty
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/tc-hash.mjs --tc <TEST-CASES md> [--data <TEST-DATA md>] [--ids a,b] [--layers] --pretty
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/selftest-tc-hash.mjs --pretty
```

- **Why they live here** (user decision, 2026-12-23): they were skill 5's; when skill 5 was retired the scripts other skills
  call by path moved into the folder of the automation skill that stays. **5.2's `SKILL.md` names none of them, runs none of
  them and must never grow for them** — the lite files' token use must not rise. A caller reaches them by the project path
  (`.claude/skills/link-qc-5.2-…/scripts/capacity.mjs`; the plugin build translates it); 5.2 absent → the caller is BLOCKED
  with the `/sync-skills` hint. Put another shared script here only on the same terms.
- `scan-lib.mjs` is the text engine (comment/string stripper that preserves line numbers, brace balancing, relative-import
  resolution, sha256) plus `parseArgs` / `print`, copied verbatim from skill 0's `lib.mjs` and behaviourally identical. It is
  **self-contained** — never import skill 0's `lib.mjs` across skill folders, because `/sync-skills` copies one skill folder
  at a time. Byte-identical with skill 13's copy (skill 13's `selftest-run-report.mjs` case 28); skill 16's self-test case 9
  runs its `stripSource` over `assets/ci/**/*.mjs`.
- `capacity.mjs` (+ `ledger-exec.mjs`) is the machine-wide coordination layer, in `{QA_CAPACITY_DIR |
  ~/.link-ai-pro/capacity}/`. What the suite uses today:
  - **Session holds** (`hold acquire | track | release`) — the playwright-cli browsers of skills 13 and 8: one slot per
    `--session` name under the machine ceiling, taken BEFORE the browser's `open`, owned by the Claude Code process, reused
    (never counted twice) when the same session is acquired again, released only when a fresh process table shows the
    session's daemon and browser ended (`--strict`: 0 acquired / released · 1 no free slot / still running · 2 error).
  - **The environment lease** (`lease acquire | status | release`) — skill 8: canonical host identity with alias / CNAME /
    shared-address grouping, exclusive per OVERLAPPING environment, liveness owner = the Claude Code host process,
    reclaimed only when that owner is dead and nothing it owns is alive.
  - **The ceiling** — AUTO from host memory / CPU (`autoCeiling` / `resolveCeiling`; `AUTO_MAX` 8, `START_WORKERS` = 4 =
    `AUTO_FALLBACK`; `config.json` `machineMaxWorkers` written by hand only bounds it; `QA_MAX_WORKERS` and the manifest's
    `execution.maxWorkers` only lower). Skill 0 mirrors the constants read-only (`scanExecutionLimits`; its selftest case 15
    reads the literals from this file under both folder names).
  - **`QA_LEDGER=off` is never "uncoordinated"**: a hold is then EXCLUSIVE (granted only while nothing else runs); an
    unwritable coordination directory or an unreadable ledger → the caller is BLOCKED "no safe coordination".
  - `status | config | sweep | reclaim | release` are diagnostics / user-run recovery (`reclaim` ends only recorded orphaned
    trees; `release --token --force` is the user-run escape).

  The file still carries the command-reservation API of the retired runner (`reserve` / `activate` through `ledger-exec.mjs`,
  `releaseConfirmed`, committed-demand admission, the pressure monitor, the rate-limit books, the `backend` kind) and the
  harness still covers it; nothing in the suite calls it. Do not build on it, and do not strip it without re-baselining the
  harness. 5.2's own `npx playwright test` runs are OUTSIDE the ledger and the lease (its SKILL.md is not grown for it):
  skill 8's `coordination.md` tells the user not to retest and run 5.2 on one environment at the same time.
- `selftest-capacity.mjs` (28 cases; injected process tables / clocks / DNS; cases 15-16, 19, 22, 26 and 28 start real `node`
  children) **exits non-zero on mismatch by design**. Run it alone, with its own temp folder and `QA_CAPACITY_DIR`, after any
  change to `capacity.mjs` / `ledger-exec.mjs`.
- `tc-hash.mjs` + `selftest-tc-hash.mjs` (16 cases; case 13 fails on a second copy anywhere under `.claude/skills/`): the
  **canonical TC hash** (`tc-hash/1`) — the ONE copy in the suite. The behaviour fields (Locale, Requirement, Preconditions,
  Steps, Expected Result, Data Oracle, Data effect, Shared data) with quoted literals kept byte-for-byte and only the text
  outside quotes normalised, plus a fingerprint of the referenced TEST-DATA rows (account role + note, item name + "Must look
  like", environment "What") — usernames, URL values, statuses, `Validation`, the evidence stamp, `Smoke`, `Automation
  Candidate`, `Tags` and `Description` never enter it; an `AI Oracle=` part ONLY when the optional field is present.
  `tcLayer(tc)` (`--layers`) derives a TC's layer — `ui` · `api` · `db` · `api+db` · `hybrid` · `unknown` — from its `[API]` /
  `[DB]` Steps markers (the retired review renderer kept a step-for-step copy; the app's copy of it still does). No skill calls it today: the Link QC Workbench app
  vendors it (the source hash of `ADO-MAP.md`), and `automated_tc_sha256` values in existing run files were written with it.
  Regenerate the golden hash only for a deliberate change (bump `HASH_VERSION`).

### `skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/`

```bash
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/render-run-report.mjs --report <TEST-RUN-REPORT-{feature}.md> [--bugs <BUG-REPORT-{feature}.md>] [--runs <dir>] [--comments <path>] [--tracker <path>] [--base <story folder>] [--gate <gate record>] [--out <html>] [--write] [--force] [--strict] [--pretty]
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-manual-run.mjs --pretty
```

- Skill 13 **owns** the run-report renderer, its harness, the body template, the fixtures and the contract
  `references/run-report.md` (all were skill 5's until 2026-12-23). Skill 8 calls the renderer by path and reads the contract.
  The report shell `assets/report-shell.template.html` and the "report-shell kit" block inside the renderer are single
  copies here too — the full validator, their other holder, was retired the same day.
- `render-run-report.mjs` is the **only** way a `TEST-RUN-REPORT-*.html` page is produced — never hand-written. It reads the
  story's `TEST-RUN-REPORT-{feature}.md` (test-case status, one `## Phase N` section per run) **and**
  `BUG-REPORT-{feature}.md` (the defects), enriches from `.runs/phase-N.json`, and renders one page with separate Test
  Results and Bugs sections. Dry-run by default, writes only behind `--write`, `--force` for a hand-edited page, provenance
  comment with a self-hash (report / bugs / runs sha256), `mismatches[]` when a header line, run-history row, stage total,
  run-file total, bug count or bug cross-reference disagrees with the tables, `—` never `0`, `--strict` PASS 0 · MISMATCH 1 ·
  BLOCKED 2 · NOT_RUN 3. Screenshots are linked by RELATIVE path (thumbnail + "View screenshot" viewer in the template's own
  `<dialog>` + inline script); a `data:` URI BLOCKs, a missing file only warns. Legacy artifacts (`phase-N.*`,
  `merged-results.json`, …) are listed, never rendered. Two passes: the body partial `assets/run-report.template.html`, then
  `assets/report-shell.template.html` around it — the one general page (one stylesheet, one script: theme toggle, viewer,
  filter bars, reviewer comments). Reviewer comments: every bug and phase card and one general box take a comment; the page
  saves `REVIEW-COMMENTS-{feature}.md` beside itself (the reviewer's file, the only extra entry in the story-folder
  whitelist). `--base` and `--gate` are still accepted, and a phase written by the retired automation skill (gate records,
  drafts, API / DB records, `XFAIL`, `NO VERDICT`) is still rendered — legacy shapes the parser keeps reading; nothing in
  the suite produces them any more.
- `selftest-run-report.mjs` (37 cases) and `selftest-manual-run.mjs` (5 cases — the manual-run fixture through the same
  renderer) **exit non-zero on mismatch by design**; they run on temporary copies of
  `scripts/fixtures/run-report/automation/` and `scripts/fixtures/manual-run/` and compare against the goldens. Case 28:
  `scan-lib.mjs` ≡ 5.2's copy (it also fails when 5.2 ever holds a second copy of the renderer or the body template); it
  accepts the plugin's short folder name and reports `skipped` when 5.2 is absent. Case 26 — the shell + kit mirror with
  the full validator — was removed with it. Regenerate a golden only for a deliberate change (command in the fixture README).
- **Another shape is never rewritten:** a `TEST-RUN-REPORT-{feature}.md` in 5.2's shape (`## Run {n}` sections, no run file —
  defined in 5.2's `SKILL.md`) makes skill 13 stop BLOCKED before writing and ask the user to move / rename it; skill 8
  never edits such a file.

### The review-page renderer — gone with the full validator

`render-tc-review.mjs`, its harness (34 cases), fixtures and goldens, `assets/tc-review.template.html` and the full validator's
references (`tc-format-contract.md`, `validation-states.md`, `html-page.md`, `open-questions.md`, `learning-file.md`,
`patch-rules.md`, `test-data-resolution.md`, …) were deleted with the skill on 2026-12-23 and have no owner in this
repository. No script here produces a `TC-REVIEW-*.html` page or the Arabic strings sidecar
`TC-REVIEW-STRINGS-{feature}.ar.json`, and no skill takes `--lang ar` for a TC page. The Link QC Workbench app shows test
cases as pages from its own vendored copy of that renderer — now the only copy (see the companion-app section). A
`TC-REVIEW-*.html`, a sidecar or a `REVIEW-COMMENTS-{feature}.md` of a review page that a consumer project already holds
is history: no skill regenerates, edits or deletes it.

### `skills/link-qc-15-setup-azure-devops-self-hosted-agent/scripts/` and `skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/`

```bash
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/inspect-repo.mjs --root <project> [--testing Testing] [--out inspection.json]
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/check-permissions.mjs --org <url> --project <p> --repo <r> --branch <b> --queue <pool> --groups <ids|names> [--api-version 6.0] [--out preflight.json]
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/azdo.mjs auth|GET|POST|PUT|PATCH|DELETE "<path relative to the organization URL>" [--org <url>] [--body f.json] [--save out.json] [--api-version 6.0]
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/build-definition.mjs --config pipeline-config.json --tasks tasks.json --env-map <ci/env-map.json> --out-dir defs
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/pipeline-run.mjs status|choice|push|queue|wait --env <name> … (flags in its header)
```

- **The two skills that call Azure DevOps by REST with the PAT** (user decision, 2026-12-03 — like the Workbench app, a
  documented exception: no MCP tool registers an agent or creates a Classic definition). Skill 8 keeps its MCP-only rule;
  never add REST to it and never add an MCP dependency to 15 / 16. Neither is in `allowed-tools` of any
  other skill, with ONE exception: 5.2 pre-approves `Bash(node *pipeline-run.mjs*)` (story runs, below).
- **One PAT, the suite's** (`scripts/lib/pat.mjs` in 16, `AzDoAgent.Common.psm1` in 15): the `.mcp.json` `azure-devops` entry
  (never `azure-devops-attachments`) — `PERSONAL_ACCESS_TOKEN` (cloud) or `AZURE_DEVOPS_PAT` (self-hosted) —, then the
  variables `AZURE_DEVOPS_PAT`, `AZURE_DEVOPS_PAT_B64`, legacy names. `toRawPat()` / `ConvertFrom-EncodedPat` turn skill 0's
  stored form `base64(":" + PAT)` back into the raw PAT (round-trip check, leading `:`); without it the value is encoded twice
  and Azure DevOps rejects it. Change the two decoders together. The token is sent only in the Authorization header: never
  printed, logged, written or passed on a command line; a missing PAT → the user runs skill 0's `set-azure-devops-pat`.
- Skill 16's scripts are zero-dependency ESM like the rest, but NOT read-only: `azdo.mjs` POST / PUT / PATCH / DELETE (DELETE only with `--i-have-user-approval true`) writes to Azure
  DevOps (the SKILL.md puts a confirmation before each); `inspect-repo.mjs` reads `.env` NAMES only and reports the
  suite profile (`linkQcSuite`, `runnerEnv` — the undeclared `PW_*` variables of the retired runner, never mapped into a pipeline).
  `assets/ci/*` is copied into the consumer repository and runs on the agent, never here.
- **Story runs — skill 5.2 on the team pipeline** (user decision, 2026-12-22; 16 2.1.0, `references/story-run.md`): skill 16 stays
  a separate skill; 5.2 calls `scripts/pipeline-run.mjs` by path (its ONLY pre-approved script of 16 — never `azdo.mjs`, which can
  write and delete). One pipeline per environment, found by the learning-file pointer, then by the name
  `{project}-Playwright-{env}` in Azure DevOps — the truth, because testers work on their own branches; never a second one. The
  tester's choice lives on the PC (`~/.link-ai-pro/run-on.json`), never in the repository. `push` commits named automation
  files only, never forced, never to a shared branch; `queue` runs the tester's own branch, one build at a time, and cancels
  only a build it queued itself; `wait` is bounded to 9 minutes. The selection reaches `run-playwright-ci.mjs` as `QC_STORY_*`
  environment variables (never in a script line — injection), is validated on both sides, and is not declared on a definition
  that can run Production. `wait` needs `--out`. The stage runs of the retired skill 5 (`pipeline-run.mjs stage`,
  `wait --run-file`, the stage bundle) were removed with it (16 3.0.0) — a story run is the only run a skill starts.
- `references/suite-automation.md` (16) is the CI profile of an automation project in a pipeline — one written with the
  retired full automation skill (shared config, helpers that are inert without the old runner's `PW_*` variables) or 5.2's
  (§7): `PW_HEADLESS=1` as a required constant (that shared config does not read `CI`), Chrome on the agent, ONE shared
  config (modules by `paths` / `grep` / `projects`), stages `@setup` → `@run:parallel` → each `@run:serial-{group}`, the
  `E{n}` / `A{n}` variable names, data-changing `[API]` / `[DB]` tests never in a pipeline (no exception),
  passed-after-rerun = a finding, and the agent being outside the capacity ledger and the lease. **When changing how 5.2
  names its config, tags or environment variables, re-read that file.**
- `selftest.mjs` (16; 20 cases, 0-19 — 10-13 the story and module runs of `run-playwright-ci.mjs` over a fake Playwright, 14 the definition's story variables, 15-19 `pipeline-run.mjs` over a fake Azure DevOps and real git in a temp folder; no network beyond 127.0.0.1, fake tokens only, exits non-zero on mismatch): folder = `name` + version, `toRawPat`,
  the cloud / self-hosted / no-server `.mcp.json` fixtures, the env fallback, `getValidatedPat` with an injected validator,
  `inspect-repo.mjs` on `fixtures/suite-repo/`, the example `modules.json` / `env-map.json`, a placeholder-only URL scan of
  the whole folder, and case 9: every `assets/ci/**/*.mjs` passes the `stripSource` of 5.2's hosted `scan-lib.mjs` (run
  when 5.2 is a sibling under either folder name, `skipped[]` otherwise). **Why:** `ci/` lands inside the automation root,
  and a scanner built on that stripper (the retired validator, still installed in older consumer projects) does not
  detect regex literals, so a quote inside one makes the file unscannable. In `assets/ci/` write a quote inside a regex literal as `"` / `'` / ```. Skill 15 is PowerShell and has no harness here: after a change, parse every `.ps1` / `.psm1` and call
  `ConvertFrom-EncodedPat` with fake values (no network, never a real token). A real agent install, Azure DevOps call and
  pipeline run are `NOT_RUN` in this repo.
- Templates, examples and fixtures carry placeholders only — no organization, project, repository, branch, pool or
  variable-group name of a real project; a variable group per environment is user input, never a default.

### `skills/link-qc-9-check-spelling-and-grammar-arabic-english/scripts/` and `assets/`

```bash
node .claude/skills/link-qc-9-check-spelling-and-grammar-arabic-english/scripts/report-to-csv.mjs --report <SPELLING-REPORT-{scope}.md> [--out <findings csv>] [--write] [--strict] [--pretty]
node .claude/skills/link-qc-9-check-spelling-and-grammar-arabic-english/scripts/selftest.mjs --pretty
```

- `report-to-csv.mjs` is the **only** way the CSV copies are produced — never hand-written. It reads the report's header and
  the two tables (`## 1. Findings`, `## 2. Translation gaps` — the shape in `references/report.md`), checks them (header counts
  = table rows, `SP-{n}` / `TG-{n}` in order, the fixed vocabulary of language / type / severity / priority / confidence /
  element / gap, the cell count of every row) and writes `SPELLING-REPORT-{scope}.csv` and, only when there are gap rows,
  `TRANSLATION-GAPS-{scope}.csv`: UTF-8 with a BOM (Excel then shows Arabic), CRLF, RFC 4180 quoting. Dry-run by default,
  writes only behind `--write` and never on a mismatch; `--strict` PASS 0 · MISMATCH 1 · BLOCKED 2. Self-contained — it
  imports nothing from another skill.
- `selftest.mjs` (8 cases; **exits non-zero on mismatch by design**; temporary copies of `fixtures/sample/`, goldens in
  `fixtures/golden/`): the goldens (compared with LF line ends — git and the plugin build store them so; CRLF and the BOM
  are asserted on the script's own output in case 2), the dry run, a count mismatch, the row checks, a report without gaps or
  without findings, BLOCKED, and folder = `name` (the plugin's short name accepted). Regenerate a golden only for a
  deliberate change (command in the harness header).
- `assets/page-text.js` is the one read of a page in the fallback crawl, loaded with
  `playwright-cli run-code --filename=…`: it returns the visible strings with their element kind and the same-origin links,
  keeps what it already returned in memory on the session's page object (`page.__qc9` — a later page returns only new
  strings and the ids of repeated ones), and only reads — no click, navigation, storage or file. No harness covers it (it
  needs a browser); after a change, run it by hand against a local page through playwright-cli.
- **When changing the report shape** (header lines, the two tables' columns or vocabulary), keep in step:
  `references/report.md`, the constants and `parseReport` in `report-to-csv.mjs`, the fixture report and both goldens,
  `INPUT.txt` and `README.md`.

### `skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/`

```bash
node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/run-control.mjs inventory|forms|journeys|strategy|tasks|check|add-tcs|slice|answers|status|timer|verify|merge … [--write] [--strict] [--pretty]   (flags in its header)
node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/selftest.mjs --pretty
```

- `run-control.mjs` is the deterministic half of the run-control lead (schema `run-control/1`): it starts no browser
  and never starts the project's Playwright — the lead and its workers do; the script reads what they left. One JSON
  payload per command, nothing written without `--write`, exit 0 done · 1 `ok: false` with `--strict` · 2 bad
  arguments. Self-contained except ONE import by path at run time: 5.2's hosted `tc-hash.mjs` (the ledger's automation
  hash; either folder name; absent → the ledger keeps the earlier hash or `—`).
  - `inventory` — one read of the documents, the ledger, the strategy's section 5.1, the links table, `git diff`
    since each TC's last real execution, the story report folder (its shape and latest phase), the next free TC / E / A / D IDs.
  - `tasks` (`tasks.mjs`) — builds the plan's `## Tasks` table from its groups, data items, additional cases and strategy
    updates, so the list cannot disagree with them; with `--status` it adds State and Result, `--into` puts it on top of the
    summary. `check` refuses a missing or outdated list.
  - `add-tcs` (`additional.mjs`) — after the approval, adds the approved cases of the draft `run-{n}/additional/` to the story's
    `TEST-CASES` / `TEST-DATA`: the `Status:` line and every existing TC block and Summary row stay equal by BYTES (it reads
    its result back and refuses otherwise), counts and the coverage tables follow, one Enhancement Log row per case, an existing
    spec-folder copy is refreshed. A taken ID or a conflicting data row is refused; a second run changes nothing.
  - `strategy` (`strategy.mjs`) — lists every row of the detailed testing plan linked to the spec (requirement → TR → TA / E2E /
    OPT / RS); `check --strategy` refuses a plan that leaves one out of `## Strategy check` or differs without a reason or a
    `U-{n}`; `--apply` writes the approved updates only (a priority changes in 1, 2, 3, 5.1 and 8.1 together; a cell that no
    longer holds its "Now" value is refused; everything else equal by bytes) and, unless the strategy is a Draft, one version row.
  - `journeys` (`journeys.mjs`, loaded only by this command; it imports `run-control.mjs`, never the other way at load time) —
    the project journeys: section 6 of the strategy's detailed plan (read, never written; the fallback `definitions.md` only when
    it has no rows) joined with the part files `Testing/Journeys/specs/US-*.md` (one per spec); states, readiness with reasons
    (ledger, reports, this run's plan / status), what the current spec adds or completes; with `--write` the git-ignored map, the
    test-case document of a COMPLETE journey (steps copied by bytes; one TC `TC-9{nnn}`; `Built from:` hash), iteration lists
    and the summary. An approved document is never overwritten (`--draft`, then `--promote` after the yes); `--back` carries
    5.1's wording into the part files.
  - `forms` (`forms.mjs`) — checks `FORM-VALIDATION-{feature}.md` against `references/form-validation-checklist.md`: the ID exists,
    each level has a named test that is in the file and not skipped; computes priority and decision and each test case's `Dev
    test` cell. It reads tests, it never runs one.
  - `check` — the plan gate. `route()` is the ONLY implementation of the routing rules (1-15, 5a + the consumed-data rule)
    and `check` re-derives every Routing row from its facts; it refuses a TC in two groups or in none, a wrong skill, a
    group over the step cap (`STEP_CAP` 150), a risk / AI-reply group on a cheaper model, an account shared while data
    changes, one account in two browsers when that was not proven, shared data changed in parallel, two automation
    writers, a `Consumes: once` TC in a `5.1>5.2` group (`consumed-data-in-5.1`), a smoke TC left out, a
    "not selected" TC with no earlier pass, a `dev-covered` TC that is smoke / journey / happy-path or whose test file is
    not there (`--root`), and a journey that is not ready, not confirmed (`--approved`), smoke, or not after the other
    groups. Accounts are compared by username across documents.
  - `slice` — one group's TC document cut from the source and checked by BYTES (every TC block and Summary row equal,
    header counts recomputed, `Spec-folder copy: —`); never by hash — the TC hash leaves out Smoke / Stage / Tags.
  - `answers` — writes / checks a worker's answers file against `ANSWER_KEYS`; refuses an unknown key, a URL with
    user information and anything under a login key that is not secret NAMES or `attended`.
  - `status` — `RUN-STATUS-{feature}.md`, the source of truth of a run (groups, per-TC results, tokens, wall time);
    a group set to done / stopped / failed brings its own results in from its folder (`groupResults`; `--root`) —
    without them the smoke gate and `--resume` would not know what ran;
    returns the ONE smoke gate (`smokeGate`: passed · no gate · classify first · stopped) and what `--resume` selects.
  - `timer` — the background command that wakes the lead at a group's time limit (capped at `TIMER_MAX_MS` 2 h).
  - `verify` / `merge` — read each group folder in its own shape (skill 13's `## Phase N` + run file; 5.2's `## Run {n}`
    + the Playwright result files under `## Result files`; the lead's `rerun-*.json`), apply the three verdict checks
    (PASS without evidence → `INCOMPLETE`; a FAIL's re-check state; a failed `derived` case → "needs confirmation"),
    and write ONE `## Phase N` into the story's standard folder with the run file (`framework: "merged — skill 4"`),
    stable bug ids (same TC + similar symptom), evidence copied to `screenshots/{story}/phase-N/`, and the ledger
    `TC-LEDGER-{feature}.md` (moved only by a real execution). It refuses a story folder that holds a report in 5.2's
    shape (`story-report-in-5.2-shape`). The page is rendered afterwards by skill 13's renderer — never by this script.
- `selftest.mjs` (35 cases, `--only <text>` runs a part; **exits non-zero on mismatch by design**; a temporary copy of `fixtures/` — kept shallow: the plugin library refuses files more than 11 folders deep — a
  neutral sample project with one story, 13 TCs, a plan and the group folders of a finished run): folder = `name`
  (the plugin's short name accepted), the parsers, every routing rule with its deciding input, the plan gate and its
  refusals, slices by bytes, the answers-file guard, the status file and resume, the smoke-gate cases, change-based
  selection over three runs, the verdict checks, merge of phase 1 and of a changed-only phase 2, the 5.2-shape refusal,
  case 17 the merged report through skill 13's renderer with `--strict` (`skipped` when skill 13 is not a sibling),
  case 19 the unattended agreement — the answer keys and the `Unattended defaults applied:` line in skills 13, 5.1, 5.2
  and 3L against `ANSWER_KEYS` —, cases 20-24 the journeys (three specs, readiness, approval, two branches in real git —
  `skipped` without git —, the plan gate), cases 25-26 form validation and rule 5a, a placeholder-only host scan, and the additional cases, the task
  list, test data without approval, the strategy check / updates and the whole flow (`fixtures/additional/`, `fixtures/strategy/`).
- **When changing** an answers key, the defaults line, 5.2's `## Run {n}` report shape or its `## Result files` list,
  skill 13's report shape / run file, the routing rules or the plan tables, keep in step: `run-control.mjs`, its
  fixtures, skill 4's references (`answers-file.md`, `grouping-and-lanes.md`, `run-plan.md`), skill 13's
  `references/unattended.md` and the unattended text in the three lite `SKILL.md` files.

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
  `.claude/skills/link-qc-13-…` → `{suite}/13-…`, plus one notice at the top of every `SKILL.md` that defines
  `{suite}` as the parent of `${CLAUDE_SKILL_DIR}` (a reference file is read raw, so it cannot carry a variable).
  **The plugin ships every skill under its SHORT name** (user decision, 2026-12-15): the folder and the front-matter
  `name` without the suite prefix (`lib.mjs` `pluginSkillFolder`: `link-qc-13-run-manual-tests-with-playwright-cli` →
  `13-run-manual-tests-with-playwright-cli`), because the plugin name is already in front of every skill (`/link-qc:13-run-manual-tests-with-playwright-cli`);
  in the same instruction text, the commands file and `WHATS-NEW.md` every full skill name becomes the short one
  (`renameSkills`: a name typed as a command, `/link-qc-13-…`, becomes `/link-qc:13-…`; a longer legacy name is left alone).
  The SOURCE folders keep `link-qc-…` — a project copy has no plugin name in front, and `SKILLS` / `SKILL_RENAMES` /
  `/sync-skills` are unchanged.
  Scripts, assets, fixtures and goldens are byte-identical with the source, so mirrors stay mirrors and every harness
  passes inside the build. It verifies the result (name = folder, the notice once, no project path and no full skill name left
  (`skill-name-left`), every `{suite}/…` and `../{skill}/…` reference exists, hook parses) and exits 1 on FAIL, leaving no build behind; it
  replaces only an earlier build of the same plugin. `claude plugin validate <out folder>` is the second check.
- **Keep writing project paths in the skills** (`.claude/skills/link-qc-N-…/scripts/x.mjs`, sibling references as
  `../link-qc-N-…/`) — the build translates them; never write `{suite}`, `${CLAUDE_PLUGIN_ROOT}` or a cache path into
  a skill. A path the build cannot resolve fails it (`broken-reference`).
- **Skill 0 decides the delivery from where its scripts run** (`lib.mjs` `scanPluginInstall`:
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
  skill 0 inside the build. Run it after a change to `plugin/`, to `SKILLS`, to a path form in a skill or to skill 0's
  sync / scan code.
- **A script that looks for a SIBLING skill by folder name must accept both names** (`link-qc-N-…` in a project,
  `N-…` in the plugin): today `lib.mjs` `pluginSkillDir`, skill 15's `Get-PatNotFoundGuidance`, and the harness cases
  that read a sibling — skill 0 case 15 and skill 16 case 9 (5.2's hosted scripts) and skill 13 case 28 (the
  `scan-lib.mjs` mirror). A harness whose sibling is absent reports `skipped` — never a failure, never a pass.
- **Publishing is outward-facing and the user's call:** build, then publish the out folder to the organization's
  library only when asked; installing from the library, the published plugin's notice and a tester's update are
  `NOT_RUN` in this repo.

## Mirrored files — what is still duplicated

`/sync-skills` copies one skill folder at a time, so skills never import from each other; what two skills share is
duplicated **byte-for-byte** and must be edited in every copy. After the 2026-12-23 retirements two mirrors remain:

| What | Copies | Checked by |
|---|---|---|
| `scripts/scan-lib.mjs` | 5.2 ↔ skill 13 | skill 13 `selftest-run-report.mjs` case 28 |
| `references/azure-mcp-troubleshooting.md` | skill 0 (canonical), 2, 8, 11 | no script — `sha256sum .claude/skills/link-qc-*/references/azure-mcp-troubleshooting.md` (four identical hashes) |

- **Azure guide:** the `SKILL.md` files of skills 0, 8 and 11 carry one short "Azure MCP failure" block that links the
  guide and keeps the skill's own outcome wording (STOP / BLOCKED / `NOT_RUN` / drop to `local`); skill 2 holds the copy
  without such a block. The guide's §4 steps must match
  the prompts of `set-azure-devops-pat.ps1` / `.sh` word for word. Row 7 (the optional `azure-devops-attachments` server)
  names the pinned package in its warm-up command — change it together with `ADO_ATTACHMENTS_PACKAGE_PIN`, the launcher
  asset and `mcp-setup.md` §2d, then re-copy all four.
- **Single copies now — no mirror to keep:** skill 13 alone holds the run-report renderer, harnesses, body template,
  fixtures, `references/run-report.md`, the report shell `assets/report-shell.template.html` with the renderer's
  "report-shell kit" block (the one general page: one stylesheet, one script — theme toggle, viewer, filter bars,
  reviewer comments; a shell or kit change regenerates skill 13's goldens, fixture README) and the twelve test-data
  principles + the consent table (`references/test-data-preparation.md`); skill 8 alone holds
  `references/qc-contract.md` and `references/md-to-azure.md`; 5.2 alone holds `tc-hash.mjs`, `capacity.mjs` and
  `ledger-exec.mjs`. A second copy of any of these is a defect, not a mirror. The review renderer, its template and
  the full validator's references exist nowhere in this repository.
- Prose that must stay the same in more than one place: the frozen TC / TEST-DATA format (3L §4-5 — the writer — and
  what 5.1, 5.2 and 13 read), the validation states and draft reasons (5.1 `SKILL.md` §4 — it never writes `inferred`;
  skill 13 `references/intake.md` reads them as context),
  the coverage sentence ("Validation alone does not change design coverage; discovering a genuine coverage gap or
  updating cases may change it"), and the test-strategy sentence — the one that starts "**Test strategy (optional):** if `Testing/Test-Strategy/detailed-testing-plan.md` exists" — word for word in
  six files: the `SKILL.md` of 2, 3L, 5.1, 5.2 and 8 and skill 13's `references/intake.md` §2c (each adds its own short tail after it).

## The companion app — Link QC Workbench (a separate project, not a skill)

`LinkQC-Upload.exe` — the app that shows a project's test cases, run reports and bugs as pages and uploads them to Azure
DevOps by REST — lives in its own project, **LinkQC-Workbench** (beside this repository, its own git repository). Nothing
in this repository imports it, builds it or tests it. **The app is the publisher:** it alone creates the Test Case work
items, writes `ADO-MAP.md` (and the beautified upload copy), places the TCs in a Test Plan suite, uploads the bugs of a
report and writes their ledger rows in `ADO-BUG-MAP.md`. No skill publishes test cases, pushes TC outcomes to a Test Plan
or uploads a report's bugs any more — skill 8 only reads `ADO-MAP.md`, works on bugs that are already in Azure and
creates only the incidental defects it observes itself. What this repository still owes the app:

- **The review page and its button left this repository** (2026-12-23): the review renderer, `html-page.md` §7d and
  the `linkqc-upload://open?page=…&tc=…` link were the full validator's. The app's vendored `render-tc-review.mjs` +
  `tc-review.template.html` are now the ONLY copies — the app owns them, the link shape and its `parseProtocolUrl`;
  nothing here is kept in step with them.
- **The app holds COPIES of files owned here**, recorded by hash and refreshed only by its `scripts/sync-engines.mjs`:
  skill 13's `render-run-report.mjs` + `scan-lib.mjs` + `run-report.template.html` + `report-shell.template.html` + the
  `fixtures/run-report/automation` story, and 5.2's `tc-hash.mjs`. It calls `render({ …, template, shell })` with the
  templates as text and reads `pageState` and the provenance comment — a change to those signatures, to the frozen TC /
  TEST-DATA format (its review renderer and the hash parse it), to the 5.2 report's `## 9. Report` shape (the app
  normalises it to the `## Phase N` shape) or to the `ADO-BUG-MAP.md` contract (skill 8's `qc-contract.md`; the app
  writes the same ledger) needs a refresh and a rebuild of the app.
- **Open item (2026-12-23):** the app's source map (`sync-engines.mjs`, `vendor/engines.json`) still names the retired
  full skill 3 / 4 / 5 folders, so its next refresh finds nothing. The map must move to skill 13 (run-report
  renderer, body template, report shell, `scan-lib.mjs`, fixtures) and 5.2 (`tc-hash.mjs`); its entries for the review
  renderer and the review body template have NO source here any more and must leave the map (the app keeps those files
  as its own code) — a change in the app's repository, not here.
- **Its PAT rule is its own** (the app saves the PAT in the two user-level variables of skill 0's
  `set-azure-devops-pat`); skill 8 keeps its MCP-only rule — the app has none, and no `APPROVED` gate.

## Conventions to keep

**Skill front-matter** needs `name` and `description`. The `description` is the trigger — keep its trigger phrases when
editing, and keep it in step with `INPUT.txt` where the skill has one. Add `argument-hint` where useful,
`model: claude-opus-5` where the skill already sets it (2, 10, 11, 13) — **never on a lite skill**, which inherits
the model selected for the session (a forced model switches the model at every invocation and rewrites the whole prompt
cache) —, `metadata: version: "x.y.z"` where the skill is versioned (15, 16), and `disable-model-invocation: true` for
skills with side effects or session-wide effect (0, 4, 8, 12). `allowed-tools` — keep each list as narrow as it is:

- Skill 0 pre-approves only its three read-only script invocations — every mutation goes through the normal permission
  flow.
- Skills 5.1, 5.2, 8 and 13 pre-approve the read-only hash commands `Bash(sha256sum *)` / `Bash(shasum -a 256 *)` (the
  spec-version check); 3L has no `allowed-tools` line.
- Skill 13: its three scripts (`Bash(node *render-run-report.mjs*)`, `Bash(node *selftest-run-report.mjs*)`,
  `Bash(node *selftest-manual-run.mjs*)`), `Bash(node *capacity.mjs*)` (5.2's folder, called by path, for its session
  holds), `Bash(playwright-cli *)` and `Bash(npx --no-install playwright-cli *)`. 5.1: the two `playwright-cli` forms
  only. Both have **no MCP server of any kind** — never add `mcp__playwright` to them.
- Skill 8: the two scripts it calls by path (`Bash(node *render-run-report.mjs*)` — skill 13's —, `Bash(node
  *capacity.mjs*)`), the two `playwright-cli` forms, `mcp__azure-devops` and exactly the two attachment tools — never
  `mcp__playwright` (user decision, 2026-10-19).
- Skill 9: its script (`Bash(node *report-to-csv.mjs*)`), `Bash(node *capacity.mjs*)` (5.2's folder, for its one session
  hold) and the two `playwright-cli` forms. **No MCP server of any kind** — never add `mcp__playwright` to it.
- Skill 4 (the lead): its script (`Bash(node *run-control.mjs*)`), `Bash(node *capacity.mjs*)` (the lease, the machine
  count), `Bash(node *render-run-report.mjs*)` (skill 13's, for the merged page), the Playwright forms of its own
  re-runs (`Bash(npx playwright *)`, `Bash(npx --no-install playwright *)`, `Bash(PLAYWRIGHT_JSON_OUTPUT_FILE=* npx
  playwright *)`), the two `playwright-cli` forms (only `list` and the `close` of a stopped worker's sessions), three
  read-only git forms and the two hash commands. No MCP server, no `Bash(node *)` wildcard. Its workers are subagents
  and have no pre-approved list of their own — the plan names the rules the tester must allow before leaving.
- 5.2: `Bash(npx playwright *)`, `Bash(npx tsc *)`, `Bash(npx --no-install playwright *)`, the two `playwright-cli` forms
  and `Bash(node *pipeline-run.mjs*)` (skill 16's story runs — the only script of another skill it may call; never
  `azdo.mjs`). No seed runner is ever pre-approved anywhere.

**The lite skills are one file each.** 3L, 5.1 and 5.2 are `SKILL.md` only — no `INPUT.txt`, references or assets, and 5.2's
`scripts/` folder is hosting, not content. Everything a lite skill knows is paid for in tokens on every run: add a rule
only when it changes behaviour, never a pointer to the hosted scripts, and report the byte size before / after when you
touch one.

**When adding, renaming or retiring a skill**, update all of: `scripts/lib.mjs` (`SKILLS`, `SKILL_RENAMES` — the old
folder → new folder map that `sync-qa-skills.mjs --apply` uses to remove a consumer's legacy folder and
`validate-setup.mjs` reports as a WARN row; `null` = retired —, `LEARNING_MODEL_SECTIONS`, `LEARNING_LEGACY_HEADINGS`
when a heading number changes, and, when it owns a folder, `TESTING_FOLDERS`), `assets/project-learning.template.md`,
the skill's own `SKILL.md` (+ `INPUT.txt`), skill 0's `SKILL.md` / `INPUT.txt` counts, its `references/`
(`testing-layout.md` chain + folder table, `validation-contract.md` counts, `mcp-setup.md`,
`project-learning-protocol.md`, `run-modes.md`, `skills-sync.md`, `toolchain.md` when it needs a tool),
`.claude/commands/sync-skills.md`, the skill 12 pipeline overlay (`link-qc-12-adhd-friendly-chat-output/SKILL.md` +
`references/qa-pipeline.md`), `plugin/WHATS-NEW.md` + `plugin/plugin.json`, `README.md`, `AGENTS.md` and this file.
Before retiring a skill, find every script, reference and asset another skill calls or mirrors and give it a new owner
first. Learning-file headings keep their historical numbers on purpose (`### Manual TC Model (skill 3)`,
`### Automation Model (skill 5)`, `### Azure Sync Model (skills 7 to 9)`,
`### Manual Run Model (skill 5b)`) — consumer files already carry them. Three headings were renumbered with their skill: `### Setup Model (skill 1)` → `(skill 0)` on 2026-12-23 and `### CLI Validation Model (skill 4)` →
`(skill 5.1)` and `### Spelling Check Model (skill 17)` → `(skill 9)` on 2026-12-25; skill 0's repair renames them in place.

**link-qc-6-audit-ui-against-design specifics.** `SKILL.md` is the compact orchestrator (step table → one reference per
step); the verbatim method detail lives in `references/` — don't inline it back. Its `browser_evaluate` snippets take
**no parameters** (the Playwright MCP calls the function with none) — keep selectors inlined. `Testing Type`, the Bug
Trigger / Impact / Classification lists in `references/bug-metadata.md` and the EN + AR assumption are suite defaults,
overridable from the project's learning file — never hard-code a project into them. No-design mode replaces only the
ground truth (Step 2A); Steps 2C / 2D / 3 / 3A / 3B always run. The Match Score is Σ(category score × weight)/100 with
each category starting at 100. Pass 1b (axe-core from the cdnjs CDN, one bug per violated rule, `incomplete` never
counted), Pass 2b (source trace: `Source:` is a real `file:line` or `not traced` — never guessed) and the per-action
`audit-log.md` (written as the audit runs; Coverage counts derive from it) are contracts shared by
`measurement-passes.md`, `capture-and-files.md`, `bug-metadata.md` and `report-template.md` — change them together.

**When changing the TC document contract** (header lines incl. `Tag convention`, the two record lines `Source version` /
`Spec-folder copy` and the exported-copy marker line — parsed by no script —, frozen anchors, the per-TC shape incl. the
optional `Tags` field, the `[A{n}]` / `[E{n}]` / `[D{n}]` reference tokens and the `(intentional input)` escape, the
`[HUMAN]` step marker, the `[API]` / `[DB]` step markers, the six validation states and their draft reasons (incl.
`human step pending`, `api/db step — automation only`), the PB / Q shapes, the stamp metadata keys `tool` /
`outcome-check` / `screenshot`, the TEST-DATA `## 0. Environment` / `## 1. Accounts` tables and status words, the
optional `AI Oracle` field), keep in step: 3L `SKILL.md` §4-5 (the writer), 5.1 (§1 what it reads, §4 the states, §5
the stamp and what it writes back), 5.2 (§1 / §3: what it reads and how it resolves the tokens), skill 13
`references/intake.md` + `ai-response-rules.md`, skill 8 step 1, and 5.2's hosted `tc-hash.mjs` where it parses the
field. No renderer in this repository parses the document any more; the Link QC Workbench app does, with its own copy
of the review renderer and its vendored `tc-hash.mjs` — a contract change is a change for the app too.

**When changing the run report contract** (the markdown shapes, the `skill6-run/1` run file, the folder whitelist, the
renderer's gates or the viewer), keep in step: skill 13's `references/run-report.md` (the contract) +
`run-report-manual.md`, the parser and view model in `scripts/render-run-report.mjs`, `assets/run-report.template.html`,
`assets/report-shell.template.html` + the report-shell kit (single copies), the fixture markdown / run files / golden pages, `selftest-run-report.mjs` and
`selftest-manual-run.mjs`, skill 13's `INPUT.txt`, skill 8's `references/report-update.md`, skill 0's
`references/testing-layout.md`, `README.md`, and the Workbench app's vendored copy. 5.2's own report (`## Run {n}`, its
`SKILL.md` §9) is a different shape the renderer does not read.

**When changing the strategy lookup contract** — the three frozen tables of `detailed-testing-plan.md`: section 6
(`ID | Scenario | Roles in order | Journey (…) | Requirement IDs | Test data | Priority | Linked TA | Status` — skill 4's
`journeys.mjs` `parseJourneyRows` and `references/journeys.md`), section 5.1
Traceability (`Requirement IDs | TR | Priority | TA | E2E | Existing test cases | Gap`) and section 8.1 Run sheet
(`Order | Wave | Skill | Scope | Priority | Runs after | Parallel with | Ready | Linked TA / E2E`), the file names, the
folder (`TESTING_FOLDERS.testStrategy`, manifest `paths.testStrategy`) or the four priority words — keep in step: skill 1
`references/section-rules.md` + `analysis-rules.md` + `assets/detailed-testing-plan-template.md`, the test-strategy
sentence in the six files named under "Mirrored files", skill 13 `references/run-plan.md`, skill 0
`references/testing-layout.md` and `README.md`. Sections 1 (Expected Coverage) and
4 (accounts, data items) are not frozen, but 3L reads them by column heading: renaming a heading there means editing 3L's §1.
Skill 4's `strategy.mjs` finds sections 1, 2, 3, 4, 5.1, 6, 7, 8.1 and 10.1 by section number, row ID and column heading, to check its run
plan and to write approved updates: a renumbered section or renamed heading means editing it and `fixtures/strategy/`. It checks
the run sheet (8.1) but builds its own plan.

**Progressive disclosure.** A full skill's `SKILL.md` stays compact and delegates detail to `references/*.md` loaded per
step (skill 0 ≈ 130 lines over 10 references; skill 8 ≈ 145 lines over 6). Load each reference once and keep it. Don't
inline reference content back into a `SKILL.md`.

**Hard rules the skills encode** (preserve them when editing):
- **Human gates:** on the TC document, 5.2 and 13 proceed at once on `APPROVED` and on anything else ask ONCE —
  **approve now** (the skill rewrites the `Status:` line to `APPROVED`, nothing else in the document), **run without
  approval** (document untouched; recorded on the report, in its Deviations and in the final message) or **stop**
  (BLOCKED); `--approve` / `--unapproved` answer in advance, a pipeline run with neither is BLOCKED, the choice is per run
  and never persisted (user decision, 2026-10-12). Each is unlocked independently. Skill 11's findings need PO approval +
  `--apply-approved`; skill 0 Mode C needs a confirmed move plan. **Publishing is not a gate for anything**, and neither
  are skills 5.1, 8, 9 and 13.
- **The test strategy is never a gate, and skills depend on its files, never on skill 1** (user decisions, 2026-12-23):
  skills 2, 3L, 5.1, 5.2, 13 and 8 read `detailed-testing-plan.md` section 5.1 at intake when the file exists and take each
  requirement's priority from it — skill 2 tags the criteria the plan rates Critical / High and cites a question already open
  in the strategy, 3L sets test depth (never fewer than one TC per in-scope acceptance criterion; the thinned ones are
  named) and designs from the plan as a second input (user decisions, 2026-12-24: sections 1, 4, 5.1 and 6, used Draft or
  approved; the priority goes into the existing `Tags` field; **the spec wins**, a difference is an open finding, the plan's
  open questions become open questions of the document), 5.1 / 13 / 8 and 5.2 only order their work Critical first. No file, no matching row or not readable → the skill
  works as before and says `strategy: not used`. Never a question, a wait, a BLOCKED, a pipeline stop or a write to the
  strategy files because of it (one exception: skill 4 writes the updates a tester approved with the run plan, below); no TC field, report shape or hash changes (`Tags` is outside the TC hash). Skill 1 itself never edits steering,
  specs or another skill's output — it writes its four files and confirmed answers in its own learning section.
- **Skill 1 — content rules** (from the updated source skill, 2026-12-27 and 2026-12-29): no existing bug, test case status or test result in any of
  its files, nor as rating evidence (skills 5.2 / 13 reports: run times only); project-level risks only; questions and
  assumptions live only in `questions-and-assumptions.md` (skills 2, 3L and 12 name that file; an older strategy has them in
  its section 4.4); specification order / parallel conflicts in Strategy 4.2, as constraints `C-###`, not risks; accessibility default WCAG Level AA; the
  deprecated tools of `references/organization-skills.md` part 5 are never named in an output. The risk register (4.1) takes only
  project facts — asked once, "Asked {date}, not confirmed" is evidence —, never a feature, rule or product failure. Azure DevOps
  is a fixed default, no question and no A-ID. An item never approved by the QC Lead is removed completely, an approved one stays
  "Retired in {version}"; **ours, keep in the next merge:** a row skill 4 added to an Approved strategy counts as approved, and
  a number is never reused while a run plan or journey file cites it (skill 4 keys its journeys on `E2E-###`).
- **3L is design-only; validation is optional.** 3L opens no browser, never asks for a URL or a password, never reads
  application source to decide what to test, and writes only `draft — not app-validated`; there is no `--revision` mode —
  a design change is a re-run of 3L with the corrections (it stops and asks before overwriting an `APPROVED` document).
  Skill 5.1 sets the other states from observation with evidence stamps (`tool: cli`); 5.2 and 13 accept an all-`draft`
  document and never ask for validation. The validator never adds a TC or changes a design field; a scenario the design
  missed is a coverage gap reported for 3L.
- **5.1 is the only validator and has no scope gate.** It walks every TC on every run (smoke first, each common flow
  once, then every unique tail) and never writes `inferred`; a narrowing request gets "this skill walks every TC". The
  only TCs left unobserved are the ones the application or the tool keeps out of reach (not implemented, data changes
  not authorized, data missing or not creatable, screen could not be driven, a `[HUMAN]` or `[API]` / `[DB]` step, a
  stale open question), each with its reason. History: skill 3b (the Playwright MCP twin) was retired on 2026-12-03 and
  the full skill 4 on 2026-12-23 — a stamp with `tool: mcp` or no `tool` key in an older document is legacy 3b
  evidence, and the full validator's `--scope` / `--full` handling, its legacy-stamp re-validation rule and its hash
  freshness went with it (5.1 writes `content-sha256` / `req-sha256` as `not computed (lite)`).
- **The playwright-cli skills (5.1, 13, 8, 9) never receive a password** (attended login, or secret NAMES from the
  user-run secrets file), never install anything (`/sync-skills --tools` does), never use the Playwright MCP, never
  switch tool mid-run; no playwright-cli → BLOCKED. A TC is `validated` / `PASS` only after its expected result was
  positively observed (`outcome-check` — "a successful command alone does not prove the expected result"); data-changing
  TCs run only with the per-run "yes" and are reconciled.
- **Skill 13 ("5b") is a real run, report only.** Every TC of the document is executed in full and separately through
  playwright-cli — smoke first behind the 30 % smoke gate with NO self-heal (application-error majority → stopped and
  reported), then positive, then negative; statuses PASS / FAIL / INCOMPLETE / SKIP / NOT_RUN; a `[HUMAN]` step ends
  `PARTIAL — human step pending`, never PASS. The TC document (its `Status:` line under *approve now* excepted), TEST-DATA,
  an existing review page and `ADO-MAP.md` are read-only for it; a design problem is a Deviation routed to 3L. It writes only the
  run-report set (`## Phase N` shape, phase counter and `BUG-{n}` sequence continued from what the folder holds) and is
  not a gate for anything.
- **Skill 8 retests through playwright-cli only — never the Playwright MCP, never an automation re-run** (user decisions,
  2026-10-19 / 2026-12-23): the full TC when it has a row in the latest run-report phase, else the bug's own steps; one
  way per bug, never switched mid-bug; an `[API]` / `[DB]` reproduction is NOT_RUN `api/db step — out of tool`. Before
  anything touches the environment it takes its own environment lease and one session hold per browser
  (`references/coordination.md`; 5.2's folder absent → BLOCKED) and releases both at the end, also on a stop. The result
  updates the LATEST phase in place (see the Azure conventions below); in Azure the evidence is uploaded only AFTER the
  verified close / reopen. A legacy phase's gate records are never edited and the amended page is rendered without
  `--gate`; a report in 5.2's shape is never edited — its bug is retested by its own steps, ledger only.
- **`[API]` / `[DB]` lines:** 3L adds one only when the UI cannot show the stated outcome or the requirement has no UI.
  The manual tools report them out of tool and never PASS on them — skill 5.1 `draft — not app-validated (api/db step
  — automation only)`, skill 13 `PARTIAL — api/db step pending` (a TC with no UI line: `NOT_RUN`). 5.2 automates one only
  through the project's existing API client / DB helper, and never runs an `[API]` / `[DB]` write in a pipeline.
- **AI Oracle** (optional TC field after `Data Oracle`: Intent · Must contain · Must not contain · Language · Max length
  · Repeats / Pass threshold): no skill of the suite designs it today (3L never writes it — added by the tester or kept
  from an older document); 5.1 leaves the field as written, skill 13 judges it from the reply text — hard checks + rubric
  against the pass threshold, never from a screenshot; a hard-check miss is `app_bug`, a rubric miss
  `ai_rubric_failure`, both a bug entry, every reply stored verbatim in `reply.md` beside the screenshot; no secret in
  the prompt or the rubric; it enters the TC hash only when present.
- **Missing test data is prepared, not skipped — the twelve principles** (user decision, 2026-10-13; skill 13
  `references/test-data-preparation.md` with its consent table — the single copy since the full validator was retired): for every `MISSING` / `UNKNOWN` item the skill searches a way in the order learning file → the
  automation project's helpers → the application's create endpoints read from its source code (skill 10's
  `.project-profile.md` first) → a UI journey → a DB helper → manual; "available" only by code, a screen seen live or a
  recorded decision. **Consent follows the way:** a UI journey needs no question; an existing helper runs under the
  run's data-changes "yes"; an endpoint from the source code and a DB write each need an explicit "yes" naming the item,
  asked ONCE together; keep / clean-up is asked ONCE after the run (default keep); production named in the environment
  note stops every preparation. The seed is a temporary script in the session scratch folder (never new code in the
  repository); an item is `READY` only after its oracle confirmed it; system-stamped values are read back and each
  substitution is a Deviation / step-wording finding, never a silent rewrite; evidence that a state cannot exist is
  `NOT CREATABLE — {evidence}` (the fifth TEST-DATA status — skill 13 reports it as `skip — not creatable` and never
  writes it); a permission-layer refusal stops the step and is reported, never worked around; no secret is printed,
  logged, stored or passed on a command line; a pre-existing record is never modified. Skill 13 records every item in
  the readiness table / `data_readiness` (`READY` · `prepared (api|ui|db)` · `skip — data_missing` · `skip — not
  creatable` · `skip — QC declined`) and never writes `TEST-DATA`.
- **5.1 and test data — the application's own screens only:** one read-only look per `[D{n}]` item sets `READY` /
  `MISSING` / `UNKNOWN`; a `MISSING` item it can create through the app's screens is created before its TCs under the
  run's data-changes "yes", verified, kept and stamped `data: prepared this run (e2e scenario)`; no way to create it →
  `draft — not app-validated (data missing — D{n})`; proven impossible → `(data not creatable — D{n})` and the
  TEST-DATA status `NOT CREATABLE`. It runs no helper, endpoint or DB write — the full validator's resolution order
  (`e2e scenario → api → db → set directly → manual`) was retired with the full validator.
- **Approved documents and the validator:** on `Status: APPROVED` 5.1 validates read-only — it writes nothing, reports
  what would change and offers revision ONCE (`--authorize-revision` or a "yes" is the authorization); `Status` becomes
  `PENDING HUMAN REVIEW` only when an authorized patch actually changed something. Besides 5.2 / 13's user-instructed
  `APPROVED`, the only status flip any skill may make.
- **A changed spec is an alert, never a block** (user decision, 2026-12-10): 3L writes the header line
  `Source version: {source} — {version}` (a project file: `sha256` + the first 12 characters of its hash; otherwise `not
  versioned`); no other skill writes it. Skills 5.1, 5.2, 13 and 8 compare it at intake with the source as it is now:
  changed → ONE warning line in the first and the final message (runners also a Deviations bullet); no line / file gone /
  not readable by that skill → `not checked`, never `unchanged`. Never a question, a wait, a BLOCKED, a pipeline stop, a
  status / validation / verdict change or a write because of it. The hash comes from one read-only command, never
  invented.
- **The spec-folder copy is the tester's choice** (user decisions, 2026-12-10): only when the source is a spec FILE in
  the project outside the QA tree AND the precedent scan (a Glob of the project's other spec folders for test-case
  markdown) has a hit does 3L ask ONCE whether `TEST-CASES` + `TEST-DATA` are ALSO copied to `{spec folder}/test-cases/`
  (answer saved in the learning file and reused; no hit → no question and no copy). The
  copy is written last, starts with the marker line `<!-- EXPORTED COPY — source: {path} · exported {date} by skill {n} ·
  do not edit … -->` followed by the source bytes, is recorded in the header line `Spec-folder copy:`, is overwritten
  only when its marker names the same source, and is refreshed by a 3L re-run and by 5.1 after a patch (it
  never creates one). It is NEVER an input: every consumer handed a marked file uses the source it names; approval,
  validation, automation and publishing stay on the manual test-cases folder; an *approve now* is not mirrored into it.
  Nothing else in the spec folder is ever written, the spec least of all.
- **Coverage is requirement-based:** "Validation alone does not change design coverage; discovering a genuine coverage
  gap or updating cases may change it." App validation progress is the separate observation number.
- **Open questions:** search first (the document, the spec, the learning file), one shape with a recommendation, never
  act on an unanswered recommendation, only confirmed answers reach the learning file (skill 13:
  `references/open-questions.md`; the full validator's reference of that name is gone). The lite skills ask in one batch at the
  start (3L and 5.1: at most four, each with a recommended option; 5.2: below).
- **Freshness:** 5.1 walks every TC on every run, so a state is always that run's observation — a TC that ends
  unobserved loses its stamp (the stamp-hash freshness of the full validator was retired with it); enhancement-log and
  Potential-Bug history is appended, never replaced; a PB is resolved only after an actual successful retest.
- **The run-report page is rendered, never hand-written** — by skill 13 (and by skill 8 through skill 13's renderer);
  the lite skills produce no page, and no skill produces a `TC-REVIEW-*.html` review page any more (the Workbench app
  shows test cases as pages). The reviewer's channel back is `REVIEW-COMMENTS-{feature}.md`, saved from
  the page: a skill never creates, rewords, reorders or drops a comment — it only sets a handled entry's Status
  (`applied` / `answered` / `declined {date}`) and Response; a comment is never a status source (a bug is resolved only
  by a passing retest) and never a design change.
- **Output language is English unless the current run asks otherwise** (skill 2): `--lang ar` or an explicit
  sentence in the task input decides; the source language never does (the TC document's `Review page language:` line is a record
  — 3L writes `English — no review page (lite)` —, never an input). Narrative English, application labels in the
  application's language. The languages a TC
  set TESTS are a different matter — 3L takes them from the spec or the learning file (one TC with a language pass).
- **Configuration by reference, inputs inline** (3L → 5.1 / 5.2 / 13): environment URLs / hosts, account usernames and
  shared datasets live only in TEST-DATA (`E{n}` / `A{n}` / `D{n}` rows) and a TC names them by token beside the plain
  name; each token resolves to its OWN row (never role → account, never "E1 = the URL"); typed test inputs and exact
  expected outputs stay inline. The tokens survive into Azure (the publisher's per-TC "Test data" block).
- **Tool limits never reduce coverage:** an out-of-browser outcome (mail, SMS / OTP, logs, a background job) or a long
  wait gets a complete TC — an ordinary step when the project has a test interface or time control, otherwise a `[HUMAN]`
  step (3L asks once). Four separate axes: design coverage, automation candidacy (`Automation Candidate: NO`), execution
  (5.2 `MANUAL`; skill 13 `PARTIAL — human step pending`, never PASS) and validation status (skill 5.1 `draft — not
  app-validated (human step pending)`, never `validated`).
- **Browsers run inside the machine's capacity** (user decision, 2026-10-25): the playwright-cli browsers of skills
  13, 8 and 9 each take one session hold in 5.2's hosted `capacity.mjs` before their `open` and release it after a confirmed
  close; skill 8 also holds the environment lease, and so does skill 4's lead for its whole run (its workers never take one). 5.1 and 5.2's own runs are outside it — never grow their `SKILL.md` to
  add it.
- **Skill 9 — language first, code first** (user decisions, 2026-12-23): its FIRST question is always the language
  (Arabic / English / Both; only `--lang` answers in advance, the learning file never does). The text comes from the
  project's code by default; playwright-cli opens only for a language the code cannot serve (`no application source` ·
  `no text for this language` · `text not in the repository` · `files not readable`) or on `--source live|both` — never the
  Playwright MCP. A missing tool, a missing 5.2 folder, an unreachable site or a failed login makes that language `NOT_RUN`
  with its reason while the rest runs; BLOCKED only when no selected language could be checked. The crawl follows links
  and reads — never a form submit or a data-changing click. Findings are judgment (no rule IDs; an uncertain case is
  `needs review`); translation gaps are reported only with both languages from code and never counted as findings; the
  skill edits no source or resource file and files nothing in Azure DevOps.
- **Unattended mode — skills 13, 5.1, 5.2 and 3L** (user decision, 2026-12-24; the ONE purpose for which the lite files
  grew): `--answers <file>` (plain `key: value`, secret NAMES only) and `--unattended` (never ask, never wait).
  **Without the flags every skill behaves exactly as before.** A missing key takes its fixed default; three points are
  never defaulted and cost only their own TCs — an attended login, an environment not known to be test or staging
  (treated as Production: no data change, no preparation), overwriting an approved TC document (3L). Every applied
  default is on the last line of the final message, `Unattended defaults applied: …` (or `… none`). A worker never
  prepares test data in this mode (a 5.2 test's own precondition fixture is part of the test, not preparation). 5.2 unattended writes a Playwright result file per stage (`qc-results/`, listed under
  `## Result files`) — the evidence of an automated PASS. The table lives in skill 13's `references/unattended.md`;
  the lite skills carry their own short block; skill 4's self-test case 19 holds the four in step.
- **Skill 4 — one stop, then nobody waits** (user decisions, 2026-12-24): the lead is a skill in the main
  conversation (only there can a plan be approved); the workers are subagents that READ a skill's `SKILL.md` — never
  the Skill tool (skill 13 pins a model). Before the approval no test case runs and no data changes (the readiness
  look only logs in and looks). After it the lead never asks: **only the smoke gate and an unreachable environment
  end a run early**; anything else costs its own TCs. Every TC is planned once (`check` must pass before the plan is
  shown); a TC that consumes data which cannot be prepared again goes straight to 5.2, never through 5.1 first; test
  data is prepared once, by the data lane only; workers get slices (byte-checked) and never the tester's document; a
  PASS needs evidence (screenshot, or the Playwright result entry), a FAIL is re-checked once — by the worker that
  found it or in ONE re-check group, never one worker per TC; expected results come from the spec, never from the
  code, and a failed `derived` case is "needs confirmation". Bug history comes from project files only; with no strategy
  it continues with its own rating. It writes one report per story in skill 13's shape and never beside a report in
  5.2's shape. Production: no data change, whatever anyone answers; the class is asked once when nothing states it. It gates nothing and replaces no skill. The plan
  warns from Strategy 4.2 (a spec to test first, or not at the same time; found by the section's title) and quotes a waiting
  journey's question from `questions-and-assumptions.md` — information only, no routing change (user decision, 2026-12-27).
- **Skill 4 — tasks, additional cases, strategy, test data** (user decisions, 2026-12-29): the plan opens with **ordered tasks**, each
  naming its skill, in the chat and in the file; the final message shows the same list with State and Result. Test cases the
  code check finds are shown in the plan and, **after the approval, added to the story's own `TEST-CASES` file without changing its
  `Status:`** or any existing case (this replaced the separate `US-…-risk` document of 2026-12-24; an existing one is still
  run, no new one is made). The plan **follows every strategy row of the spec** and proposes a `U-{n}` update when the spec
  detail or the code shows something better — never with a bug or a test result as evidence; approving the plan updates the
  detailed testing plan, **an Approved strategy stays Approved** with one version row, a Draft gets none, and the content of
  `test-strategy.md` is only ever recommended for skill 1. **Creating test data on test / staging is allowed by default and never
  asked for** in a run started by skill 4; skills 13 and 5.1 started alone keep their one data question.
- **Project journeys — skill 4** (user decisions, 2026-12-24): the list is the strategy's section 6 only, never a second one and
  written by skill 4 only as an approved `U-{n}` update (it takes effect in the next run); written now, run only when complete; one part file per spec (testers never share a hand-written
  file), the map is built and git-ignored; the plan of the last spec asks "run it?" in the approval round, no answer = no; never
  smoke, always after the other groups; iterations are proposed by the skill and confirmed by the tester. The summary is
  information, not a release decision.
- **Form validation — skill 4** (user decisions, 2026-12-24): developers' tests are READ, not run; a TC whose points are all
  covered is left out and listed with the test's name, never counted as passed, never a smoke / journey / happy-path TC; a
  Critical / High gap gets an additional test case, every gap is listed for the developers. The checklist IDs are the
  developers' too — never renumber one.
- **5.2 asks everything in ONE opening round, then never again** (user decision, 2026-12-22 — testers start it at night
  and leave). Its §2 table gives every open point a default for "not answered" or "found later"; `--pipeline` (or no
  question tool) skips the round: not approved without `--approve` / `--unapproved` → BLOCKED, everything else costs
  only its own TC (`SKIP` / `NOT_RUN` with the reason). A new question in 5.2 goes into that table with its default,
  never later in the run. **Data changes: on a QC / test environment they are allowed by default** (create, edit, delete
  — what the TC describes; never a bulk delete, a reset or data no TC mentions), staging per TC, production / unknown
  class never. Runs use pre-approved Bash forms only and `--global-timeout`, so neither a permission prompt nor a hung
  test holds the night. Where it runs — this PC or the team's Azure pipeline — is a row of the same table (skill 16's
  story runs, above).
- **5.2 tests own their data** (user decision, 2026-12-25): every precondition or `[D{n}]` row that needs a record is created
  by the test's fixture with a unique prefix and removed after it — also when the environment already has such a record,
  smoke and regression first of all. Way: the project's existing API client / helper, else the screens; on the Azure
  pipeline the screens only; never an endpoint read from source, never a DB write. Only the URL, the accounts and fixed
  lookup values come from the environment, by variable. What cannot be created is found by state at run time, read only,
  and reported `environment-dependent`; none found → `SKIP (data_missing)`. It counts as a data change also for a
  `read-only` TC, so the staging / production rules above apply. Checkpoint A checks it. A failed setup is never a bug of
  the TC under test. This is 5.2 only: skills 5.1 and 13 keep their own data rules.
- **No project, product or customer name and no real host in any skill**: neutral examples (`Administrator`,
  `admin.user`, `Open Products`), placeholders in templates and fixtures.
- Never report PASS for a check that did not run — unprobed items are `NOT_RUN` (skill 0), `SKIP` / `NOT_RUN` with the
  reason (5.2, 13), a `skipped` case in a harness. This applies to every validator and every checklist.
- No secrets in files, logs, chat, command lines or the learning file. "No code / no JSON in deliverables" has no
  exception left: the Arabic strings sidecar `TC-REVIEW-STRINGS-{feature}.ar.json` belonged to the retired review
  renderer and no skill writes it.
- Skills 2 / 10 / 11 are read-only on source code and never modify specs.
- The `docx` MCP entry **must** carry `--with mcp<2`; unpinned `mcp` 2.x crashes the server on import. The legacy `word`
  server (`office-word-mcp-server`) is superseded and migrated by sync.

## Known state / quirks

- `docs/steering/` here holds the source documents under **non-canonical filenames** (`L1-testing-foundation-v1.1 1.md`,
  `L2-Testing-QA-Standards-v2.md`, `L3-final-integration-testing 2.md`). Skill 0 renames them to
  `L1-testing-foundation.md` / `L2-testing-qa-standards.md` / `L3-project-testing.md` in the consumer project. There is
  no `docs/steering/README.md` here — the template lives at
  `.claude/skills/link-qc-0-setup-qa-project-foundation/assets/steering-readme.template.md`.
- L1 and L2 must stay product-generic; `validate-setup.mjs` flags product tokens in them.
- **Retired skills leave history in consumer projects.** A project that used the full designer, the full validator, the full automation
  skill or the Azure-loop skills still holds their output: TC documents (read by skills 5.1 / 5.2 / 13 as before), rendered review
  pages and Arabic sidecars (history — no skill reads or regenerates them), an automation project with the full skill's helpers and shared config (it keeps running with its own
  Playwright; skill 16's `suite-automation.md` describes it for a pipeline), run reports with
  `## Phase N` sections, gate records, `artifacts/` folders and older flat artifacts (`phase-N.json + .html`,
  `merged-results.json`, `run-plan.json`, `coverage-dashboard.html`, …), and `ADO-BUG-MAP.md` ledgers with rows the
  bug-sync skill wrote. All of it is read-only history: skills 8 and 13 continue the phase counter and never migrate,
  move or delete it; the renderer lists what it does not read. "Skill 3" / "skill 4" / "skill 5" / "3c" / "the
  publisher" in a stamped document or a learning file mean those retired skills (3c = the full skill 4; a `by 4` stamp or a
  `(skill 4, {date})` answer written after 2026-12-23 is the validator's, now 5.1 — never run control's; the publisher = the Workbench app).
- `capacity.mjs` and its harness are larger than the suite's use of them (the retired runner's reservation API is still
  inside) — see the 5.2 scripts section before touching either.
- `.claude/skills/` also holds folders that are NOT in `SKILLS` (`find-skills` and other helper or draft skills): they
  are never synced, never built into the plugin and not described here. Do not add one to `SKILLS` without the full
  "adding a skill" list above.

## Git

Branch `main`; commit and push only when asked. Projects pick changes up on their next `/sync-skills`, so a push here is
effectively a release — add an entry under `## [Unreleased]` in `CHANGELOG.md` (one sub-list per skill touched; it
doubles as the PR description), make sure `SKILL.md`, `INPUT.txt`, `lib.mjs` and `README.md` are consistent, a changed
versioned skill (15, 16) bumped its `metadata.version`, a changed plugin bumped `plugin/plugin.json` with its
`WHATS-NEW.md` section, and that all **ten** self-test harnesses pass before committing — one after another, each with
its own temp folder and `QA_CAPACITY_DIR`:

```bash
node plugin/selftest-plugin.mjs --pretty
node .claude/skills/link-qc-0-setup-qa-project-foundation/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/selftest-capacity.mjs --pretty
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/selftest-tc-hash.mjs --pretty
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-manual-run.mjs --pretty
node .claude/skills/link-qc-14-visualize-plan-as-html/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-9-check-spelling-and-grammar-arabic-english/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/selftest.mjs --pretty
```

Also before a commit: the four `azure-mcp-troubleshooting.md` hashes and the
byte size of any lite `SKILL.md` you touched. Skill 15 (PowerShell) has no harness — parse its scripts as described above.
A real browser run, a consumer-project run, an Azure DevOps call and a published plugin stay `NOT_RUN` in this repo;
so does a skill 4 run with real workers (its script and its fixtures are what the harness covers).

## Azure conventions — skill 8, the one skill left of the Azure loop

Skills 7 (TC outcomes → a Test Plan run) and 8 (two-way bug sync) were retired on 2026-12-23; uploading test cases and
bugs is the Link QC Workbench app's job. Skill 8 is explicit invocation only (`disable-model-invocation: true`), a
compact orchestrator `SKILL.md` (≤ 150 lines) + `INPUT.txt` + its references, and writes to the learning section
`### Azure Sync Model (skills 7 to 9)` (heading kept). The contract is `references/qc-contract.md` — the single copy.
Rules it encodes:
- **MCP only.** `mcp__azure-devops` for every Azure read and write; never a PAT, a `.env`, REST or a shell HTTP call
  (REST with the PAT belongs to skills 15 / 16 and to the Workbench app only). 401 → "fully quit VS Code and relaunch",
  never "reconnect". A missing capability is `NOT_RUN` with the reason, never a fallback.
- **Candidates, not a pull.** It retests explicit bug IDs or the ledger rows whose Azure state, read now, is fixed /
  reopened (contract §4); a bug that is not in Azure is `Skipped (not in Azure — upload it with the Link QC Workbench app
  first)`. It creates a work item only for an incidental defect it observed itself (`references/md-to-azure.md`).
- **Evidence attachments are laddered, identity-checked and verified** (contract §3 / §6 / §6b): upload only through an
  MCP tool that takes a FILE PATH — the attached `azure-devops` server's own (self-hosted), else the optional
  `azure-devops-attachments` server (cloud; exactly `create_work_item_attachment` / `delete_work_item_attachment` in
  `allowed-tools`, never another use), else `NOT_RUN (no upload-capable MCP server)` pending in the ledger Note with the
  manual instruction; never REST, never an inline base64 upload. Before any upload the evidence files are
  sha256-hashed: two bugs sharing one byte-identical image is a producer defect — the image goes to the bug whose Actual
  result it shows, the other gets the correct image from the same attempt folder (`evidence_substituted=`) or stays
  pending; the producer report is never edited. Name `BUG-{n}-{TC-ID}-phase-{N}-{original}`, no duplicate names, and an
  upload counts only after read-back (`AttachedFile` relation with that name, `resourceSize` = local byte size). Delete
  only a file this skill added in error.
- **Asymmetric truth rule.** Azure DevOps is the truth for `open` (a developer-side reopen is mirrored at once); an
  actual successful retest is the only source of a local `resolved`; an Azure Resolved is recorded as *awaiting retest*;
  a local resolved without retest evidence is never pushed.
- **The ledger `ADO-BUG-MAP.md`** lives beside `ADO-MAP.md` in the story's TestCases folder — never in the reports
  folder. The Workbench app writes it when it uploads bugs; skill 8 updates the rows it worked on and writes it last.
  Identity is (source path, Bug ID); rows are never dropped; local and Azure baselines are kept apart; ADO ids never go
  into a bug entry.
- **Producer documents stay the producers'.** In `BUG-REPORT-{feature}.md` only `Status`, appended `History` lines and
  the recomputed `**Bugs:**` header change (the renderer's vocabulary: `open` · `resolved (phase N)` ·
  `not-checked-this-run`); skill 8 may append a new `### BUG-{n}` entry. **Skill 8 alone updates the LATEST run-report
  phase in place** (user decision, 2026-10-19): the rows of TCs it re-ran in full with a product verdict, a `{Stage}
  (retest — skill 8)` Stages row and the Total, the Outcome, the `### Bugs` table, one `- **Retest:**` bullet,
  `### Deviations` lines, the header and the phase's run-history row, and `.runs/phase-N.json` to match (`retests[]`
  append-only, way `playwright-cli`); never an earlier phase, never a row added or removed, never automation code; the
  page is re-rendered by skill 13's renderer (missing → BLOCKED for a report with phases) and delivered only at gate PASS
  (procedure: `references/report-update.md`; contract: skill 13 `references/run-report.md`). UI audit reports and 5.2's
  reports are read-only (their state lives in the ledger). TC documents and `ADO-MAP.md` are never edited.
- **No project value** (assignee, tags, story title, path, selector, language label) is a default: task input →
  learning-file `[type: env]` → MCP discovery → ask once.
