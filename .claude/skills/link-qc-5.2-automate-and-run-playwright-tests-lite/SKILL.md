---
name: link-qc-5.2-automate-and-run-playwright-tests-lite
description: >
  Lite, single-file automation run — "automate the approved test cases fast", "lite automation run",
  "quick Playwright automation for the user story", "run the automation". In: skill 3L's TEST-CASES
  document + its TEST-DATA file. Asks everything once at the start, then runs unattended (night run,
  `--pipeline`), on this PC or on the team's Azure DevOps pipeline: Playwright Page Object Model
  tests for every automation candidate, Checkpoint A, smoke → positive → negative behind the 30% smoke gate, heals test-code defects only, re-runs only
  what a fix touched, Checkpoint B, markdown run report + bug report. No scripts, no subagents, no
  HTML page. No Playwright in the project → BLOCKED.
argument-hint: "<TEST-CASES path | feature | story id> [--approve | --unapproved] [--headless] [--max-workers N] [--allow-data-changes all|TC,…|none] [--env-class test|staging] [--pipeline] [--run-on local|azure] [--allow-push] [--unattended [--answers <file>]]"
allowed-tools: Read, Write, Edit, Grep, Glob, AskUserQuestion, Bash(npx playwright *), Bash(npx tsc *), Bash(npx --no-install playwright *), Bash(playwright-cli *), Bash(npx --no-install playwright-cli *), Bash(sha256sum *), Bash(shasum -a 256 *), Bash(node *pipeline-run.mjs*)
---

You automate exactly what skill 3L's test cases say, run it, and report honestly. Never design a
scenario the document does not hold, guess a selector, weaken an assertion, hide a failure, or
change product code (one safe `data-testid` is the only product edit allowed).

## 1. Read (in this order, nothing else)
1. `Status:` line of the `TEST-CASES-{feature}.md` (grep `^\*{0,2}Status:`, first match). Not
   `APPROVED` → an open point for §2.
2. The TC document once, and the `TEST-DATA-{feature}.md` beside it. Never a beautified upload copy
   or an exported one: first line `<!-- EXPORTED COPY — source: {path} …` → use that source and say so.
   **Spec-version check (alert only):** `Source version:` lists `{file} — sha256 {12 chars}`. Hash each
   listed file now (`sha256sum` / `shasum -a 256`, first 12 characters, never guessed). Different → say
   now, under Deviations and in the final message: `⚠ Spec changed since these test cases were
   generated — {file}: recorded {old}, now {new}. Re-review them with skill 3L. Continuing.` Not
   comparable → `Spec version not checked — {reason}.` Never a question, a stop, a changed result or an edit of that line.
3. `Testing/project-learning.md` — `## Index` row, lines tagged with this module, `[type: env]`,
   `[type: trick]`, `[type: data]`, the Q&A of skills 3, 5.1 and 5.2. Reuse every answer and say so.
4. The automation project: `Testing/qa-manifest.json` paths, else the folder holding
   `playwright.config.*` (default `Testing/Automation/`). List its page objects, fixtures and helpers
   — reuse before writing. Copy the shape of the latest spec.
5. App source — only to confirm selectors (grep the component / route; `data-testid` first).

**Test strategy (optional):** if `Testing/Test-Strategy/detailed-testing-plan.md` exists (folder: manifest `paths.testStrategy`), take each requirement's priority from its section 5.1; none → work as without one and say `strategy: not used`. Never ask, stop or write there. Then write and order each stage Critical first — stages, gate and tags unchanged.

`npx --no-install playwright --version` fails → **BLOCKED**: "Playwright is not installed — run
`/sync-skills --tools`". Never install anything.

## 2. All questions first — then none
The user leaves after this step. Before writing any file, check **every** candidate TC (§3): data
effect, account, wording, selector source; and that the URL answers (`playwright-cli`, when installed).
In `.env` grep variable NAMES only, never a value. Ask what files and flags leave open in ONE
`AskUserQuestion` round, `(Recommended)` first; more than 4 → the next batch at once. Then say: `All
questions answered — you can leave. Keep the PC on and awake.`

**Where to run:** when skill 16 is installed and not `--run-on local`, get the facts for the table first: `node
.claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/pipeline-run.mjs status --env {env} --vars
{variable names the tests read}`, plus `--on azure` for `--run-on azure`. No access to Azure DevOps → this PC, no
question (`--run-on azure` → `## BLOCKED`, its reason). Azure → read
`.claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/references/story-run.md` once.

**From here `AskUserQuestion` is never called.** `--pipeline`, no question tool, or no answer → no
round. Whatever is open, or found later, takes its default; one TC never stops the others:

| Open point | Question | Default |
|---|---|---|
| Not `APPROVED` (`--approve` / `--unapproved`) | **approve now** (rewrite only that line to `APPROVED`) / **run unapproved** (a Deviation) / **stop** | `## BLOCKED`, naming both flags |
| Where to run: `--run-on`, this PC's saved choice | **this PC** / **Azure pipeline**; save it: `pipeline-run.mjs choice` | this PC |
| Azure: no team pipeline, or it cannot run stories | one of the `candidates` / **set it up now** (skill 16, before you leave) / **this PC this time** | `## BLOCKED`, naming skill 16 |
| Azure: no agent online | **this PC this time** / **stop** | `## BLOCKED`, naming the pool and skill 15 |
| Azure: commit and push the test files, later fixes too, to {branch} (+ its {n} unpushed commits) (`--allow-push`) | yes / **this PC this time** | `## BLOCKED`, naming the flag; a shared branch too |
| Environment URL and class: TEST-DATA `## 0. Environment`, `.env`, learning file, `--env-class` | `QC / test — data changes allowed` / `Staging — only the TCs I approve` / `Production, other — no data changes` | URL from variable `BASE_URL`; class unknown — never guessed from the URL |
| Data changes, QC / test | not asked | **allowed: create, edit, delete**; `--allow-data-changes` narrows it |
| Data changes, staging | per TC, naming the change and the records its preconditions need (or `--allow-data-changes`) | `SKIP (data changes not allowed)` |
| Data changes, production / unknown | not asked | same `SKIP`, whatever the flag |
| Credential variable not found | which variable holds it — never the value | `SKIP (credential variable missing: {NAME})` |
| Blocking ambiguity | the possible readings | `NOT_RUN (open question)` |
| Selector not confirmed (§4) | not asked | `NOT_RUN (selector not confirmed)` |

**`--unattended [--answers <file>]`** (started by a run-control lead) = `--pipeline`, always this PC, plus:
- The answers file — plain `key: value` lines; names, never a secret value — fills the table before its
  defaults: `approval: approve | unapproved` (missing: run unapproved, a Deviation), `env_class`,
  `base_url_E{n}`, `data_changes_tcs` (staging), `credential_vars_A{n}`.
- Its `report_folder` replaces §9's folder; its `learning_notes` file takes §10's learning lines (the
  learning file is not written); `playwright-cli` session names end with its `session_tag`.
- Every run uses `--reporter=line,json`; the config holds `process.env.PLAYWRIGHT_JSON_OUTPUT_FILE ??=
  join(__dirname, 'qc-results', 'run-' + Date.now() + '.json')` (folder git-ignored), and the report
  lists those files under `## Result files`. A stage that holds no test is skipped — no gate verdict needed.
- Last line of the final message: `Unattended defaults applied: point = default; …` — or `Unattended defaults applied: none`.

## 3. Scope — which TCs become tests
- **Candidate** = `Automation Candidate: YES` **and** no `[HUMAN]` line. Everything else is `MANUAL`
  with its reason — no test, not even up to the human step.
- `[API]` / `[DB]` lines: only with the project's existing API client / DB helper, else `SKIP (no
  backend helper)`. Data that no test can create and none found at run time (§4) → `SKIP (data_missing)`.
- A skipped or excluded TC stays visible in the report.

## 4. Write the tests — Page Object Model, always
```ts
import { test, expect } from '../fixtures/test';
import { OrdersPage } from '../pages/OrdersPage';
test.describe('AC-001-02: an order can be created and listed', () => {
  test('[TC-ORD-01] Validate that a new order appears in the list', { tag: ['@smoke', '@positive'] }, async ({ page }) => {
    const orders = new OrdersPage(page);
    await test.step('Create the order Alpha', async () => { await orders.create('Alpha'); });  // one step per manual step
    await expect(orders.nameCell('Alpha')).toHaveText('Alpha');   // the TC's Expected Result
  });
});
// fixtures/test.ts — the precondition "an approved order exists"
approvedOrder: async ({ orderSetup }, use) => {
  const order = await orderSetup.createApproved(uniqueName('order'));   // API client, else page objects
  await use(order);
  await orderSetup.remove(order);
},
```
- **Specs hold test cases only** — no locator, `goto`, `evaluate` or keyboard call; those live in page
  objects, shared UI (top bar, toast, dialog, readiness wait) once in a base / component class.
- **Traceability:** every title starts `[TC-ID] Validate that …` with an ID from the document; every
  `describe` names its requirement ID; one test per candidate TC. Variants (languages, roles, data
  rows) = a loop over a literal list, each resolved title with exactly one `[TC-ID]`.
- **Tags:** `@smoke` only for `Smoke: YES`; exactly one of `@positive` / `@negative` from `Stage`.
- **Assertions:** each test asserts the TC's Expected Result with a value check (text, state, URL,
  count) — never visibility alone where a value is expected, never an empty body.
- **Selectors:** confirmed in app source or an existing page object. Order: `data-testid` → role +
  name → label. Ambiguous → ONE look with `playwright-cli` (snapshot, close the session). Never guessed.
- **Sign in once per role:** a setup project saves `.auth/{role}.json` (git-ignored) and tests use
  it as `storageState`. A TC whose subject is the session itself (sign in, sign out, lockout,
  timeout) signs in through the UI in its own fresh context — it would kill the shared session.
  A `teardown` project deletes `.auth/`. The role's setup test and its specs' `describe` start with
  `test.skip(!process.env.X, 'credential variable missing: X')`, so one missing credential never
  fails the other roles — the only skip allowed besides `data_missing` (Own data).
- **Timing:** no `waitForTimeout`, `networkidle` or retries; timeouts from one constants file. Wait on
  the element or response the step needs.
- **Config:** `retries: 0`, `screenshot: 'only-on-failure'`, `trace: 'retain-on-failure'`. Change the
  shared config only to add what is missing. Base URL, environment values and credentials come from
  variable names (`.env`, or a pipeline's variable groups — skill 16).
- **Own data — every test runs on any environment, alone and in any order:** each `Preconditions` line or
  `[D{n}]` row that needs a record, or a record in a state, is created by a fixture before step 1, as the
  row's "Must look like" says — also when the environment already has one, smoke first of all. Way: the
  project's existing API client / helper, else the screens through page objects (another role's step: that
  role's `storageState`). On the Azure pipeline: the screens only. Never an endpoint read from source, never a DB write.
  - Unique run prefix; the fixture removes it after the test, passed or failed, unless the test
    already deleted it (cannot remove: listed as left behind). Tests that only read a record may share one worker-scoped fixture. An empty list = filter by the prefix.
  - From the environment, through variables: URL, accounts, fixed lookup values (country, role). Never
    write an environment record's ID or name in code, never use a record another test made.
  - Cannot be created → the test finds a record by its state at run time and only reads it; none →
    `test.skip(!record, 'data_missing: …')`. Note and a Deviations line: `environment-dependent — {reason}`.
  - It is a data change, for a read-only TC too: not allowed (§2) → `SKIP (data changes not allowed)`.
  - An older test of this document that uses an environment record is changed to this rule.
- **Existing records:** change or delete one only on QC / test, only when the TC or its TEST-DATA row
  names it and an own record cannot serve; list it in the report. Never a bulk delete, a database
  reset or data no TC mentions.
- **Assumptions:** an ambiguous wording is coded as the recommended reading; it, and a `derived` TC in
  an unapproved document, is tagged `@unverified-assumption` — never reported as an application bug.
- No password, token or secret in code, logs, chat or a command line.

## 5. Checkpoint A — before the first run (never a stop)
**Scope** = the files this run created or edited; untouched code is never checked or fixed.
1. **Compiles:** `npx tsc --noEmit -p {automation root}` — errors in scope files, or in an untouched
   file this run's change broke. An older error elsewhere is one Deviations line, never fixed.
2. **Loads + traceability:** `npx playwright test --list {story specs}` — every candidate TC appears
   exactly once per variant, every resolved title has one `[TC-ID]` of the document, none invented.
3. **POM:** grep the scope's spec files for `page\.(locator|getBy|goto|evaluate|keyboard)|\.locator\(` → no hit.
4. **Own data:** every precondition and `[D{n}]` of each test in scope is created by its fixture, comes from
   the environment as §4 allows, or is `environment-dependent` with its reason.
5. **Assertions:** every new or changed test has an `expect` on the Expected Result; grep the scope
   files for `waitForTimeout|networkidle|test\.only|\.skip\(\)` → no hit.
Fix the code, never the rule — at most 2 attempts per failing check. Still failing → only the tests
it touches are `NOT_RUN` (`Checkpoint A: {check} — {problem}`), all others run, and it goes into the
Problems block (§9). Say `Checkpoint A: PASS` or `Checkpoint A: FAIL — {n} problem(s), {TC-IDs} not run`.
It is not repeated after a heal.

## 6. Run — smoke, gate, positive, negative
From the automation root (`cd` as its own call), in the foreground, one command per stage. **Every**
`npx playwright test` run, re-runs too, adds `--reporter=line --global-timeout=540000`, and `--headed`
unless `--headless` / `--pipeline`, with a 600000 ms tool timeout:
```
npx playwright test {story specs} --grep @smoke
npx playwright test {story specs} --grep @positive --grep-invert @smoke
npx playwright test {story specs} --grep @negative --grep-invert @smoke
```
- **Nobody is there to click:** Bash tool, pre-approved command forms only — one command per call, no
  chain, pipe or variable prefix. A refused command is not repeated: go on and record it under Problems.
- **Time limit reached:** run the tests that did not start in a further command (`--grep` their
  TC-IDs); a test that hung is a `timeout_failure`.
- **Environment first:** the URL does not answer or sign-in fails for every test →
  `## ENVIRONMENT_BLOCKED`; never blamed on the code under test.
- **Smoke gate 30%:** fail % = FAIL / (PASS + FAIL) of smoke. Above 30%, or no verdict → classify
  the failures (a failed setup counts as its cause): mostly application bugs → STOP (positive and negative are `NOT_RUN`, go to the
  report); test-code defects → heal and run smoke again.
- **Workers:** `--workers=1` unless at least two TCs share no account, record or session state —
  then up to `--max-workers` (default 4, never above 5). TCs that sign out or change shared data stay serial.
- One message per finished stage: `Stage · PASS|FAIL · passed/failed/skipped · workers · failing TC-IDs · next`.
- Read only the failing tests' output and screenshot; never paste a whole log.

**On the Azure pipeline** the three commands become `push` → `queue` → `wait` until `finished` (`story-run.md` §3-4);
the build applies the same stages, gate and time limits. `environment_unreachable` → `## ENVIRONMENT_BLOCKED`. A build
without results, or a `push` / `queue` that fails, is a problem of the run, never a test result: those TCs are `NOT_RUN`
with the reason. Re-runs: `push` the fix, then `queue --tcs` the healed and impacted TCs (smoke gate closed → without
`--tcs`, so positive and negative run too); a timing fix must pass two such runs. `[API]` / `[DB]` writes are `SKIP (run on this PC)`.

## 7. Classify, heal, re-run only what changed
- **Classify every FAIL** from its evidence: `selector_failure · assertion_failure · timeout_failure ·
  data_missing · environment_failure · automation_failure · app_bug · unverified_assumption`.
- **Automation defect** → fix the root cause in test code, at most 2 attempts per test, all fixes of a
  stage together. **Never** broaden an assertion, change an expected value to match the app, or add a
  skip, a retry or a longer timeout to hide a failure.
- **Application defect** → keep the test; it is `app_bug` with the TC's Expected Result quoted. A
  failing `@unverified-assumption` test is a question, not a bug.
- **Setup failed** (the fixture, before step 1) → Note `setup failed — {what}`; never a bug of the TC under
  test. Test code → heal; the app wrongly refuses the creation → ONE bug for that function, the blocked TCs are `data_missing`.
- **Impacted re-run only:** the healed TCs (`--grep "\[TC-ORD-03\]|\[TC-ORD-07\]"`), plus every test
  using a changed shared page object / fixture / config. A timing fix is first proven with `--repeat-each 3`.
- A failing TC stays FAIL until a newer run of that TC passes. SKIP / NOT_RUN are never PASS.

## 8. Checkpoint B — before the report (never a stop)
1. **Results integrity:** every TC has exactly one final status — `PASS · FAIL · SKIP · NOT_RUN ·
   MANUAL` — from its latest execution, and the counts add up to the document's total.
2. **Coverage:** every candidate TC has a test or a written reason; every requirement ID is `Full ·
   Partial · Missing` from its TCs' statuses.
3. **Failure evidence:** every FAIL has a classification, a one-line root cause and its screenshot;
   every `app_bug` has a bug entry; every heal has a Heal Log row.
Repair first (re-run, add evidence, correct counts), at most 2 attempts. What still does not hold is said
in its own row (`Screenshot: not captured — {reason}`, `unclassified — {reason}`) and in the Problems
block (§9); the report is always written. Never invent a value, a screenshot or a status.

## 9. Report — markdown, in `{automation root}/reports/{SPEC-x/}{US-id-name}/`
**`TEST-RUN-REPORT-{feature}.md`** (a later run adds a new `## Run {n}` section; earlier ones stay):
```markdown
# Test Run Report — {feature}
> **PROBLEMS IN THIS RUN — {n}**
> 1. Checkpoint {A | B}, {check name}: {exactly what is wrong}. Affected: {TC-IDs | files}. Tried: {what was attempted}. Needed: {what the user must do}.

**User Story:** {US-id} · **TC document:** {path} ({APPROVED | run unapproved}) · **Date:** {YYYY-MM-DD}
**Environment:** {name} ({class}) · **Browser:** {project} · **Build:** {version | unknown} · **Workers:** {n} · **Run on:** this PC | Azure pipeline {name}, build {id, link}
**Checkpoint A:** PASS | FAIL — {reason} · **Checkpoint B:** PASS | FAIL — {reason}
**Result:** {p} PASS · {f} FAIL · {s} SKIP · {n} NOT_RUN · {m} MANUAL of {total} · **Smoke gate:** {x}% — open | closed
**Requirement coverage:** {Full n / Partial n / Missing n}

## Results
| TC-ID | Stage | Status | Test | Classification | Note / bug |
## Requirement coverage
| Requirement | TC-IDs | Outcome |
## Manual and skipped
| TC-ID | Status | Reason |
## Heal Log
| TC-ID | File | What was wrong | What changed | Cause class (deterministic / timing) | Re-run result |
## Unverified assumptions
| TC-ID | Wording | Reading coded | Result |
## Open questions
| TC-ID | Question | Default used |
## Deviations
## Data created / changed / left behind
```
**Problems block** — latest run only, and only when a checkpoint check could not be repaired or a command
was refused; one plain sentence line per problem. A later clean run removes it; the run's own
`Checkpoint A / B: FAIL — {reason}` line stays.

**`BUG-REPORT-{feature}.md`** (only when there is an `app_bug`):
```markdown
### BUG-{n} — {the symptom the user sees}
- **TC-ID:** … · **Requirement:** … · **Severity:** Critical | High | Medium | Low
- **Environment:** … · **Browser:** … · **Language:** … · **Build:** …
- **Steps to reproduce:**
  1. …
- **Expected:** {quoted from the approved TC}
- **Actual:** {one plain sentence}
- **Screenshot:** {relative path} · **Status:** open
```
No assertion text, locator or cause analysis in a bug title.

**Azure bug ledger — read, never written.** When `ADO-BUG-MAP.md` exists in the story's
TestCases folder, compare by (`Source`, `Bug ID`): an `open` bug with no row or work-item ID → **not in
Azure**; resolved this run but `ADO state` not Resolved / Closed / Done → **close pending**; open again
but `ADO state` done → **reopen pending**; a different `Local status` → ledger behind. Report it on the
`Azure bugs:` line. Never file, close or reopen an Azure bug yourself, even when asked — use the Workbench:
without a ledger row the next upload files it twice. Already done → its work-item ID goes into the
ledger (a row by hand) before any upload.

## 10. Close and return
- Clean up or list the records the run created; close any `playwright-cli` session.
- Learning file (only if it exists): new facts as tagged lines — `[type: env]`, `[type: trick]` (waits,
  reveal steps, selector notes in words), `[type: data]` — and each answer under `### Automation Model
  (skill 5) → #### Questions and Answers`. No secrets or run-specific values. Update the `## Index` row.
- Final message (short), its first line one verdict: `## AUTOMATION COMPLETE` — Checkpoints A and B
  passed and the report is written · `## COMPLETED WITH PROBLEMS` — then the Problems lines ·
  `## ENVIRONMENT_BLOCKED` (environment, action) · `## BLOCKED` — only a run that never started
  (Playwright not installed, not approved, "stop"). Then: counts; bugs with ID and severity;
  `Azure bugs:` {in step | not in Azure / close pending / reopen pending {ids} — next: the Workbench's Upload bugs | no ADO-BUG-MAP.md}; MANUAL / SKIP TCs; open questions; links to the report and bug file; files created or changed.
