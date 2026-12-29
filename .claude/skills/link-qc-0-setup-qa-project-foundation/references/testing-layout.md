# Testing layout — the `Testing/` root

Load when the run may create folders (new project, Mode B/C) or when the audit reports a
layout FAIL/WARN and you need to explain it.

## Canonical structure

```text
Testing/
├── project-learning.md      ← shared knowledge base (assets/project-learning.template.md)
├── qa-manifest.json         ← machine-readable structure contract (assets/qa-manifest.template.json)
├── Test-Strategy/
├── Requirements/
├── Manual_Test/
│   └── TestCases/
├── Automation/
│   ├── pages/
│   ├── tests/
│   ├── reports/
│   ├── screenshots/
│   └── automation-logs/
├── White_Box_Testing/
└── UI-Testing/
```

Create empty folders only. Never author requirements, test cases, page objects, tests or
white-box plans during setup. A short `README.md` per top-level folder is allowed when the
project has no conventions yet.

## What each folder is for (and who writes into it)

| Folder | Purpose | Written by |
|---|---|---|
| `Test-Strategy/` | per project, not per story: `test-strategy.md` (approach, priorities, scope, governance — for stakeholders and the QC Lead), `detailed-testing-plan.md` (requirements matrix, priority per requirement in its section 5.1, level allocation, end-to-end scenarios, execution waves and the run sheet in section 8.1), `questions-and-assumptions.md` (every question and assumption of the strategy) and `capability-assessment.md`. Optional: an empty folder is healthy, and no skill waits for these files. Skills 2, 3L, 5.1, 5.2, 13 and 8 only READ the plan for priorities — never write here | skill 1; skill 4 writes the updates a tester approved with a run plan |
| `Requirements/` | one folder per User Story: `US-{id}-{kebab-name}/` holding `REQ-{id}-{name}.md`, `US-{id}-review.md`, `US-{id}-code-rules.md`. Stories extracted from a spec FILE are grouped under a parent folder `SPEC-{spec-name}/` (spec file stem, kebab-case) that also holds `SPEC-REVIEW-SUMMARY.md` / `CODE-RULES-SUMMARY.md` for multi-story specs; ADO / Word / pasted stories sit directly under `Requirements/`. Both `SPEC-*/` and `US-*/` children are valid — never flag them as deviations | skills 2, 11 |
| `Manual_Test/TestCases/` | one folder per User Story: `TEST-CASES-{feature}.md` (source of truth), `TEST-DATA-{feature}.md`, `TC-REVIEW-{feature}.html` / `TC-REVIEW-STRINGS-{feature}.ar.json` / `REVIEW-COMMENTS-{feature}.md` (history only — the review page of the retired full validator; no skill writes them now, the Link QC Workbench app shows the test cases as pages), `TEST-CASES-{feature}-beautified.md`, `ADO-MAP.md`, `ADO-BUG-MAP.md` (source-qualified bug identities; never in reports), `evidence/` (skill 5.1 bug screenshots). Mirrors `Requirements/`: stories from a spec file live under `SPEC-{spec-name}/US-{id}-{kebab-name}/` (with `TC-GENERATION-SUMMARY.md` inside the spec folder); others directly under `TestCases/US-{id}-{kebab-name}/` | skills 3L, 5.1; the Link QC Workbench app (`ADO-MAP.md`, the beautified copy, `ADO-BUG-MAP.md`); skill 8 (bug-map rows) |
| `Automation/pages/` | Page Object Model files (`+ pages/components/`) | skill 5.2 |
| `Automation/tests/` | Playwright specs in `{Area}_Tests/` folders | skill 5.2 |
| `Automation/reports/` | `[SPEC-{spec-name}/]US-{id}-{kebab-name}/`, mirroring the story's `Manual_Test/TestCases/` position with the same leaf. Skill 5.2 writes `TEST-RUN-REPORT-{feature}.md` (one `## Run {n}` section per run) + `BUG-REPORT-{feature}.md`, markdown only. Skill 5b (manual CLI run) writes the run report set: `TEST-RUN-REPORT-{feature}.md` (one `## Phase N` section per run) + `BUG-REPORT-{feature}.md` + `TEST-RUN-REPORT-{feature}.html` (both rendered into one page), `.runs/phase-N.json` (immutable per phase — only skill 8 updates the LATEST one in place: TC rows, totals, pass rate, bug Status / History, re-rendered page) and the reviewer's optional `REVIEW-COMMENTS-{feature}.md`; a report in the other skill's shape is never rewritten. Older `US-{id}/` leaves, `coverage/`, `artifacts/`, gate records and top-level `phase-N.*` / `merged-results.json` are legacy, read-only — never flag them | skills 5.2 and 5b; skill 8 |
| `Automation/screenshots/` | `[SPEC-{spec-name}/]{UserStoryName}/phase-{N}/{TC-ID}/{variant}/attempt-{a}.png` (+ `attempt-{a}-failed.png`), immutable history — never replaced or deleted (skill 5b: variant `manual-cli--none--r{k}`, plus `reply.md` beside the screenshot of an AI chatbot TC). Same `SPEC-*` mirroring; both children valid | skills 5b and 8 |
| `Automation/automation-logs/` | `[SPEC-{spec-name}/]US-{id}-{name}/run-progress-{stamp}.log`, never overwritten. Same `SPEC-*` mirroring; both children valid | skill 5b |
| `Automation/ci/` | OPTIONAL — only in a project whose automation runs in an Azure DevOps Classic pipeline: the pipeline runner scripts, `modules.json`, `env-map.json`, `production-safety-approvals.json` (`ci-out/` is git-ignored). Written by skill 16 after the user confirmed the commit; never created by setup, no manifest key, absent = nothing to report | skill 16 |
| `White_Box_Testing/` | `.project-profile.md` at the root (shared with skill 11); reports nested per story `[SPEC-{spec-name}/]US-{id}-{kebab-name}/{ID}-{Feature}-analysis.md`, mirroring `Requirements/`. Both `SPEC-*/` and `US-*/` children are valid — never flag them as deviations; older flat reports at the root are legacy, read-only | skills 10, 11 |
| `UI-Testing/` | per screen, not per story: `Expected-UI/<page-slug>_<lang>.png` + `_sources.md` (approved design images), `Actual-UI/<page-slug>_<lang>.png` (+ `_segments/`, `_history/` for earlier captures), `Reports/UI-Visual-QA-<page-slug>.md` + `Reports/evidence/<page-slug>_<lang>/bugNN_*.png`, `Learning-UI.md` (confirmed UI rules), `Coverage-Index.md` (which screens were ever audited). A project whose bug reports live elsewhere keeps that convention — the report states where it was written | link-qc-6-audit-ui-against-design |
| `Spell-Check/` | OPTIONAL — not created by setup and never required: skill 9 creates it on its first run. One folder per run, `{scope}-{date}/`: `SPELLING-REPORT-{scope}.md` (findings `SP-{n}`, translation gaps `TG-{n}`, coverage, what was not reached), its CSV copy `SPELLING-REPORT-{scope}.csv` and, when there are gaps, `TRANSLATION-GAPS-{scope}.csv` (both made by the skill's script). An earlier run's folder is never overwritten | skill 9 |
| `Test-Execution/` | OPTIONAL — not created by setup and never required: skill 4 creates it on its first run. Per story `[SPEC-{spec-name}/]US-{id}-{name}/`: `RISK-SCENARIOS-{feature}.md` (the special sequences found in the code, cached by spec hash + commit), `TC-LEDGER-{feature}.md` (the last real execution of each test case) and one folder per run `run-{n}/` — `RUN-PLAN-{feature}.md`, `RUN-STATUS-{feature}.md`, `EXECUTION-SUMMARY-{feature}.md` `additional/` (the draft of the test cases it proposes; approved ones are added to the story's TC document) and `group-{name}/` (a slice of the TC document, `ANSWERS.md`, that group's own report, `LEARNING-NOTES.md`). `FORM-VALIDATION-{feature}.md` beside the risk file when the spec has a form. The merged story report is NOT here: it is written to the story's standard report folder. No manifest key; absent = nothing to report | skill 4 |
| `Journeys/` | OPTIONAL — not created by setup and never required: skill 4 creates it. `specs/US-{id}-{name}.md` (the journey steps one spec adds — one file per spec), `iterations/{name}.md` (the confirmed specs of an iteration), `JOURNEY-MAP.md` (the general map, built by script and git-ignored — never edit it), `run-{n}/` (an iteration or project run with `JOURNEY-SUMMARY.md`), and `definitions.md` only when the strategy has no section 6. A complete journey's test case is in `Manual_Test/TestCases/JOURNEY-E2E-{nnn}-{name}/`. No manifest key; absent = nothing to report | skill 4 |

## Existing structure rules

* An existing Playwright project (any folder with `playwright.config.*`) is **reused** as the
  automation root — never create a parallel `Testing/Automation/`. Record the actual path in the
  manifest (`paths.automationRoot`) and as a deviation if it is not canonical.
* Legacy lowercase names under `Testing/` are valid structure: extend in place, record the
  deviation.
* Relocations (root-level `automation/`, `pages/`, `tests/`, `reports/`, `screenshots/` living
  elsewhere) happen only in Mode C with a confirmed move plan.

## Playwright configuration expectations (checked, created only when required)

* TypeScript; tests under the `tests` path and page objects under the `pages` path recorded in
  the manifest.
* Screenshots on failure (`screenshot: 'only-on-failure'`); `trace: 'retain-on-failure'` (skill 5.2
  runs with `retries: 0`, so `on-first-retry` would never fire); video off.
* **Reporters are additive.** Whatever the project configures — Playwright's own `html`
  reporter into `reports/`, a JUnit reporter for CI, a custom one — is kept.
* **One shared `playwright.config.ts`, never a per-story file.** Skill 5.2 changes it only to add
  what is missing (`retries: 0`, screenshot and trace on failure) and creates one only when none
  exists; base URL, environment values and credentials come from variable names. Skill 0 only
  checks the file exists.
* Optional `automation.layers` block in the manifest (`pages`, `fixtures`, `helpers`, `utils`,
  `specGlob`) when the project's layer names differ from the defaults — the automation then
  follows the project's real architecture.
* Optional `execution.maxWorkers` in the manifest — a project limit that can only LOWER the
  Auto machine ceiling for the browsers of skills 8 and 13 (`toolchain.md` "Execution limits"); never written by this skill, never a way to
  raise anything.
* No application URLs or credentials in the config — environment variables or the project's
  env layer only.
* Before modifying an existing `playwright.config.ts`, read it and preserve every valid
  project setting; change only what the manifest paths require.

## Spec-driven chain this layout serves

`Steering (docs/steering) → Test strategy (skill 1, optional, gates nothing — the later skills read its plan for priorities when it exists) → Requirements (skill 2) → Rules in code (skill 11) → Manual TCs
(skill 3L, design only) → Live validation (skill 5.1, through playwright-cli — optional, same files patched in place) →
White-box audit (skill 10) → human sets APPROVED (or answers skill 5.2 / 5b's "approve now") → Publish to Azure DevOps (optional, outside the skills — the Link QC Workbench app) →
Automation (skill 5.2) → Manual CLI run (5b, optional, report only, same story report folder) → Reports / Screenshots`. Beside the chain, per screen and at any point:
`Visual UI audit (link-qc-6-audit-ui-against-design, Playwright MCP + optional Figma MCP) → UI-Testing/`. Also beside the chain, once the
automation is on a branch: `Self-hosted agent (skill 15, optional — this Windows machine becomes a pipeline agent) → Classic
pipeline (skill 16, optional) → Automation/ci/` — they gate nothing, read the organization and project from `.mcp.json`, and
have no learning-file section. And at any time: `Spelling and grammar check (skill 9, optional — Arabic / English; the text from the
code first, the running site through playwright-cli only as a fallback) → Spell-Check/` — it gates nothing. Above the chain,
optional: `Run control (skill 4 — one approved run plan, then skills 13, 5.1 and 5.2 run as unattended workers on one spec) →
Test-Execution/ + the story's merged report` — it gates nothing and replaces no skill. Every other skill reads
`project-learning.md` before asking and writes back after learning; every skill reads
`qa-manifest.json` for paths first.

After a run, bugs reach Azure DevOps through the Link QC Workbench app (*Upload bugs* — it also writes `ADO-BUG-MAP.md` in TestCases and places published TCs in a suite); the optional skill 8 then retests the fixed ones through playwright-cli (never the Playwright MCP), closes or reopens them in Azure and updates the latest phase in place. It gates nothing. UI bug Status / History live in the bug map only.
