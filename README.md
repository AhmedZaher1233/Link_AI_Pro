# Link_AI_Pro — QC Skills for Claude Code

A set of Claude Code skills that take a User Story from **requirement review** to **manual test
cases**, **live validation**, **Playwright automation**, a **manual run** and the **retest of fixed
bugs** — plus a UI audit, an implementation audit and hidden-rule discovery — with every step
writing into one shared, plain-English project knowledge base.

This repository is the **canonical source**. A project gets the skills in one of two ways: project
copies through the `/sync-skills` command, or the `link-qc` plugin from the organization's library.
Nothing project-specific lives in this repo.

```
.claude/
  skills/
    link-qc-0-setup-qa-project-foundation/                audit / repair / restructure a project's QA foundation
      SKILL.md · INPUT.txt · references/ · scripts/ (preflight, validate-setup, sync-qa-skills, the user-run PAT and secrets scripts) · assets/ (templates)
    link-qc-1-create-risk-based-test-strategy/            OPTIONAL, once per project: specification → risk-based test strategy + detailed testing plan in Testing/Test-Strategy/ — the later skills read the plan for priorities
      SKILL.md · INPUT.txt · references/ (4) · assets/ (2 templates)
    link-qc-2-review-requirements-for-testability/        review a story / spec, produce the structured REQ file
    link-qc-3L-design-manual-test-cases-lite/             design manual test cases in one pass — design only, no environment; TEST-CASES + TEST-DATA markdown; human approval
      SKILL.md
    link-qc-4-plan-and-run-all-tests-for-a-spec/          OPTIONAL: run control — one approved plan, then skills 13, 5.1 and 5.2 run as unattended workers on one spec — above the chain
      SKILL.md · INPUT.txt · references/ (8) · scripts/ (run-control, tasks, additional, strategy, journeys, forms, selftest + fixtures)
    link-qc-5.1-validate-test-cases-live-in-app-lite/     OPTIONAL: walk every TC live through playwright-cli (no MCP) from one SKILL.md — validation states, potential bugs with screenshots, test-data statuses; no scripts, no HTML page
      SKILL.md
    link-qc-5.2-automate-and-run-playwright-tests-lite/    approved TCs → Playwright automation → run on this PC or the team's Azure pipeline → markdown run + bug report
      SKILL.md · scripts/ (capacity + ledger-exec, tc-hash, scan-lib and their self-tests — shared scripts kept here for skills 8 and 13; 5.2 itself does not call them)
    link-qc-6-audit-ui-against-design/                    visual UI audit of an implemented screen against its design (Figma MCP / screenshots / reference site) or, with no design, against tokens, consistency, WCAG, RTL — beside the chain
      SKILL.md · INPUT.txt · references/ (10, loaded per step)
    link-qc-8-retest-fixed-bugs/                          retest bugs through playwright-cli, update the latest run in place, close or reopen the Bug in Azure DevOps, then attach the evidence
      SKILL.md · INPUT.txt · references/ (6)
    link-qc-9-check-spelling-and-grammar-arabic-english/  OPTIONAL: spelling and grammar check of the interface text, Arabic / English — beside the chain
      SKILL.md · INPUT.txt · references/ (4) · scripts/ (report-to-csv, selftest + fixtures) · assets/ (page-text.js — the page reader of the crawl)
    link-qc-10-audit-implementation-vs-requirement/       audit the code against the requirement: gaps, bugs, repro scenarios
    link-qc-11-find-undocumented-business-rules/          find rules the code enforces that the spec never states (PO approval gate)
    link-qc-12-adhd-friendly-chat-output/                 ADHD-friendly CHAT output style with a QA-pipeline overlay — chat only, writes nothing
    link-qc-13-run-manual-tests-with-playwright-cli/      OPTIONAL manual run: EVERY TC of an approved document in full through playwright-cli; run report, bug report and the HTML run-report page
      SKILL.md · INPUT.txt · references/ (12) · scripts/ (render-run-report, scan-lib, two self-tests + fixtures) · assets/ (run-report body + report shell)
    link-qc-14-visualize-plan-as-html/                    OPTIONAL: plan / spec / PRD → one interactive HTML breakdown — beside the chain
      SKILL.md · INPUT.txt · README.md · references/ (3) · scripts/ (launch, page-tool, selftest) · assets/ (review-system)
    link-qc-15-setup-azure-devops-self-hosted-agent/      OPTIONAL: this Windows machine → an Azure DevOps self-hosted pipeline agent — beside the chain
      SKILL.md · INPUT.txt · README.md · references/ (3) · scripts/ (PowerShell: one module + 10 scripts)
    link-qc-16-create-azure-classic-playwright-pipeline/  OPTIONAL: an Azure DevOps CLASSIC build pipeline that runs the Playwright automation on an agent pool — beside the chain
      SKILL.md · INPUT.txt · README.md · references/ (7) · scripts/ (azdo, check-permissions, inspect-repo, build-definition, pipeline-run, selftest + fixtures) · assets/ci/ (copied into the project)
    find-skills/                                          helper: discover and install skills from skills.sh
  commands/
    sync-skills.md                                        /sync-skills — thin wrapper around scripts/sync-qa-skills.mjs
docs/
  steering/                                               L1 / L2 / L3 quality-authority documents copied into projects
plugin/                                                   the `link-qc` plugin: manifest, release notes, build + self-test
```

Every skill folder has a `SKILL.md` (the instructions Claude follows). All but the three lite
skills (3L, 5.1, 5.2) also have an `INPUT.txt` — what you must provide, what you get back, when to
run it. Read `INPUT.txt` first.

---

## Quick start in a new project

1. Install the sync command once (from the project root):

   ```bash
   mkdir -p .claude/commands
   curl -fsSL -o .claude/commands/sync-skills.md https://raw.githubusercontent.com/AhmedZaher1233/Link_AI_Pro/main/.claude/commands/sync-skills.md
   ```

2. In Claude Code run `/sync-skills` — it bootstraps the sync script, copies the seventeen skills
   into `.claude/skills/` and updates itself. Reload the session when it tells you to. Add
   `--tools` only if you want to run skill 5.1, 8 or 13 (installs `playwright-cli` and its
   browser) or annotate static design images with skill 6 (installs Pillow + numpy when Python
   exists) — every other skill needs none of it.
3. Run `/link-qc-0-setup-qa-project-foundation`. On a fresh project it runs the full setup
   without questions. On a project that already has automation it asks for a mode, or you pass
   one: `audit` (zero writes), `repair`, or `restructure` (confirmed move plan). This skill must
   be invoked explicitly; other skills never run it for you.
4. Skill 0 detects the Azure DevOps hosting from the git remote (or a User Story URL you give
   it): `dev.azure.com` / `*.visualstudio.com` is **cloud** (Microsoft's `@azure-devops/mcp`);
   any other host is a **self-hosted** Azure DevOps Server (`@tiberriver256/mcp-server-azure-devops`,
   configured with the org URL `https://host/Collection`, `AZURE_DEVOPS_AUTH_METHOD=pat` and the
   default project). Both live under the same `azure-devops` key. When skill 0 writes the entry it
   asks you to run `scripts/set-azure-devops-pat.ps1` (or `.sh`) in your own terminal: one hidden
   prompt stores the PAT twice as user-level environment variables — `AZURE_DEVOPS_PAT_B64 =
   base64(":" + PAT)` for the cloud server and `AZURE_DEVOPS_PAT` (raw) for the self-hosted one.
   Then **fully quit VS Code (all windows) and relaunch it** — a window reload or an `/mcp`
   reconnect keeps the old environment, and the validator says "saved on this machine but missing
   from this session" until you do. The token never goes through the chat or into a file. If an
   Azure call still fails (`CONNECT_TIMEOUT`, `TF400813` "anonymous", 401, 403), every skill that
   talks to Azure DevOps points you to the same guide, `references/azure-mcp-troubleshooting.md`:
   run `scripts/check-azure-devops-pat.ps1` (or `.sh`) — it prints booleans only — and apply the
   one fix for the matching row.
5. Optional, for skills 5.1, 8, 9 and 13: `scripts/set-playwright-secrets.ps1` (or `.sh`) stores
   per-role usernames and passwords in a file outside the repository, so those skills can log in
   by secret *name*; without it you log in yourself in the browser window they open.
6. Optional, for skill 6 only: if you audit against Figma designs, let skill 0 add the `figma` MCP
   entry (Figma's hosted server — you log in once through `/mcp`, no token in any file). Without
   it, Figma links fall back to exported screenshots.

---

## The flow

```
   specification / RSD of the project
                 ┆ optional, once per project
                 ▼
   ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
   ┆ 1  risk-based test        ┆──► Testing/Test-Strategy/test-strategy.md + detailed-testing-plan.md
   ┆    strategy               ┆    (priority per requirement; skills 2, 3L, 5.1, 5.2, 13 and 8 read it)
   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘

   spec / story / Word / Azure DevOps
                 │
                 ▼
   ┌───────────────────────────┐
   │ 2  review requirements    │──► Testing/Requirements/US-{id}-{name}/REQ-*.md + review
   └───────────────────────────┘
                 │
                 ▼
   ┌───────────────────────────┐
   │ 3L design manual test     │──► TEST-CASES-*.md (PENDING HUMAN REVIEW, every TC
   │    cases — no environment │    draft — not app-validated) + TEST-DATA-*.md
   └───────────────────────────┘
                 ┆ optional
                 ▼
   ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
   ┆ 5.1 validate live         ┆──► the same files patched in place: validation states +
   ┆   (playwright-cli,        ┆    evidence, Potential Bugs with screenshots,
   ┆    every TC)              ┆    test-data statuses
   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
                 │  a human sets Status: APPROVED
         ┌───────┴──────────────────────┐
         ▼                              ▼
   ┌───────────────────────────┐  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
   │ 5.2 automate + run        │  ┆ 13 manual run             ┆
   │    Playwright (this PC or │  ┆    (playwright-cli,       ┆
   │    the Azure pipeline)    │  ┆    every TC) — optional   ┆
   └───────────────────────────┘  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
         │                              │
         ▼                              ▼
   Playwright tests,              TEST-RUN-REPORT-*.md + the HTML page,
   TEST-RUN-REPORT-*.md,          BUG-REPORT-*.md, screenshots
   BUG-REPORT-*.md
         └───────────────┬──────────────┘
                         ▼
   Link QC Workbench app (not a skill, optional): upload test cases and bugs to Azure DevOps
                         │
                         ▼
   ┌───────────────────────────┐
   │ 8  retest fixed bugs      │──► bug status + latest run updated, the Azure Bug closed or
   │    (playwright-cli)       │    reopened, the retest screenshot attached
   └───────────────────────────┘

   beside the chain, any time:  6  UI audit per screen → Testing/UI-Testing/
                                14 plan / spec → interactive HTML breakdown
                                12 ADHD-friendly chat style (chat only)
   code audits:                 10 implementation audit (bugs, gaps)   11 undocumented business rules
                                (code → spec; PO approves → --apply-approved → REQ delta → 2 → 3L)
   CI, optional:                15 this Windows machine → a pipeline agent
                                16 Classic build pipeline for the automation (5.2 can run a story on it)
```

Only one thing is a gate: a human approves the test-case document. On anything but
`Status: APPROVED` skills 5.2 and 13 ask **once** — approve now (the skill sets `Status: APPROVED`
in the document for you), run without approval (recorded in the report), or stop; `--approve` /
`--unapproved` answer in advance. Live validation (5.1), the manual run (13), uploading to Azure
DevOps and the retest (8) are optional and gate nothing. Skills 5.2 and 13 are unlocked
independently.

All skills read `Testing/qa-manifest.json` for paths and `Testing/project-learning.md`
for behaviour knowledge — see *Shared conventions*.

---

## Skills

### 0 — setup-qa-project-foundation
`/link-qc-0-setup-qa-project-foundation [audit | repair | restructure]`. `scripts/preflight.mjs`
snapshots the original project state and classifies it NEW or EXISTING before anything is touched;
`scripts/validate-setup.mjs` produces the PASS / WARN / FAIL / NOT_RUN table at the end and never
reports PASS for a check that did not run. Run modes on an existing project: **audit** writes
nothing at all and lists what repair would change; **repair** syncs the seventeen skills, adds
missing folders, steering layers, MCP entries and learning-file sections (and, only after you say
yes, `playwright-cli` for skills 5.1, 8, 9 and 13 and Pillow + numpy for skill 6), normalizes names
(steering files, `.claude/Skills` → `.claude/skills`, legacy learning headings) and writes the
manifest; **restructure** adds a confirmed `git mv` migration to the canonical layout. Explicit
invocation only; every change goes through the normal permission flow. The `Execution limits` and
`Coordination directory` rows report the machine's limit on open test browsers (from the host's
memory / CPU; `QA_MAX_WORKERS` and the manifest's optional `execution.maxWorkers` only lower it)
and whether the coordination directory `~/.link-ai-pro/capacity/` is usable — read-only: skill 0
never writes there or raises a limit.

### 1 — create-risk-based-test-strategy (optional, project level)
`/link-qc-1-create-risk-based-test-strategy [specification or RSD path | project] [--lang ar]`. Reads the specification,
the steering documents, the learning file and what the other skills already wrote (requirement reviews, code rules, test
cases, run times — never bugs or test results), rates every requirement by risk (Critical / High / Medium / Low) and
writes four files in
`Testing/Test-Strategy/`: `test-strategy.md` (the organization's Test Strategy Template), `detailed-testing-plan.md`
(test allocation, test data, end-to-end journeys, waves, estimates), `questions-and-assumptions.md` (every question and
assumption — the strategy itself holds none) and `capability-assessment.md`. The strategy lists project-level risks only,
and the specifications that cannot be tested in parallel or must be tested first (section 4.2, constraints with
`C-###` IDs). A project risk is a condition that could stop the team from testing the agreed scope, on time, and getting
acceptance; each has evidence, an action, an owner and what closes it. Accessibility is planned against WCAG Level AA and the
test management tool is Azure DevOps, unless a document or you name another one. What is missing is asked in one table, never
invented — also the project facts (environments, test data, timeline, team, customer approval, exclusions, UAT); "not known" is
a valid answer and becomes an open risk where it matters. The documents stay `Draft` until you report the QC Lead's approval;
items dropped before that are removed, later ones stay as "Retired in {version}".

**It gates nothing.** When `detailed-testing-plan.md` exists, skills 2, 3L, 5.1, 5.2, 13 and 8 read the priority of each
requirement from its section 5.1: skill 2 marks the Critical / High criteria in its review, 3L tests them deeper (and
never writes fewer than one test case per acceptance criterion) and also designs from the plan's expected coverage, test
data and journeys, 5.1, 5.2, 13 and 8 work Critical first. With no plan, or
no row for a requirement, each skill works as before and says `strategy: not used`. Section 8.1 of the plan, the **run
sheet**, lists which skill runs on which scope, in which order; skill 4 checks its run plan against it. Skill 4 is also the
only skill that writes here: the changes a tester approved with a run plan.

### 2 — review-requirements-for-testability
Input: an Azure DevOps story ID, a Word document, pasted text, or a spec file (multi-story
specs are split). Output per story: `REQ-{id}-{name}.md` (structured requirement, the input
for skills 3L, 10 and 11) and `US-{id}-review.md` (testability, completeness, clarity,
consistency, feasibility, risk). Multi-story specs also get `SPEC-REVIEW-SUMMARY.md`.

### 3L — design-manual-test-cases-lite
`/link-qc-3L-design-manual-test-cases-lite <spec or REQ file | pasted story>`

**Design only.** It designs complete manual test cases from the spec / REQ and the learning file —
no running application, no URL, no credentials; every TC leaves as `draft — not app-validated`.
It asks **one** batch of at most four questions, only for what the spec and the learning file leave
open: an approved time control for long waits, a test interface for out-of-browser outcomes (email,
SMS / OTP, logs, background jobs), a real business ambiguity, and the spec-folder copy (below).

**With a test strategy in the project** the detailed testing plan is an input too, Draft or approved: the priority sets the
depth and is shown in `Tags` (`critical` / `high` / `medium` / `low`), the scenarios under *Expected Coverage* and the
journeys that cross the story become test cases, and its accounts and data items go into the test-data file. The spec wins
over the plan; every difference is listed under the open findings. The plan never causes a question or a stop, and without
one the skill works from the spec alone (`strategy: not used`).

You get two markdown files in `Testing/Manual_Test/TestCases/[SPEC-{spec-name}/]US-{id}-{name}/`:

- `TEST-CASES-{feature}.md` — `Status: PENDING HUMAN REVIEW`, a summary table, one section per TC
  (Type, Locale, Requirement, Stage, Preconditions, Steps, Expected Result, Data Oracle, Smoke,
  Automation Candidate, Data effect, Shared data, Tags, Validation), traceability, negative
  coverage, a weighted requirement-coverage score, manual-only scenarios and `## Open Questions`
  (each with a recommendation, never acted on unanswered).
- `TEST-DATA-{feature}.md` — plain English: the environment rows, the accounts, every data item
  the TCs need, whether it is *known* to exist and how to prepare what is missing.

What to know when you review it:

- **Configuration by reference.** URLs, usernames and shared datasets live only in TEST-DATA
  (`E{n}` environment rows, `A{n}` accounts, `D{n}` data items); a step names them by token —
  `Open the portal [E1]`, `Login as Administrator [A1]`. Typed inputs and exact expected outputs
  stay inline. Never a password.
- **One TC for both languages.** When the application has a second language, the same TC carries a
  *language pass* (switch, re-check the texts, switch back) instead of a duplicate TC.
- **`[HUMAN]` steps.** A check only a person can make (an SMS with no test interface, a 30-minute
  idle wait with no time control) is prefixed `[HUMAN]`; the TC is complete, not automated, and a
  run ends it `PARTIAL — human step pending`, never PASS.
- **Derived TCs.** A scenario the spec implies but does not state is tagged `derived` and listed
  under *Derived expectations — confirm at review*.
- **`[API]` / `[DB]` lines** appear only when the UI cannot show the stated outcome.
- **Simple wording.** Short sentences, one action and one check per step, labels as on the screen.

**No HTML page and no revision mode.** No skill renders a review page any more — the Link QC
Workbench app shows the test cases as pages. To change the design,
run 3L again with your corrections — it stops and asks before it overwrites an `APPROVED`
document. **To approve, set `Status: APPROVED`** in the markdown (5.2 and 13 can also set it on your
explicit "approve now").

**Spec version and the optional spec-folder copy.** The header records what the document was
designed from — `Source version: {spec / REQ path} — sha256 {12 chars}` (pasted text: `not
versioned`). Every skill that later uses the document compares that line with the spec as it is now
and shows one warning when it changed — never a block (see *Shared conventions*). When the source
is a spec file in the project and **another spec folder already keeps test-case markdown**, 3L asks
once whether to also copy the two files to `{spec folder}/test-cases/`; the answer is saved in the
learning file. No such precedent → no question, no copy. A copy starts with an `EXPORTED COPY —
source: …` marker line, is refreshed by skill 5.1 when it changes the document, and is never
an input: review, approval, validation and automation always use the document under
`Testing/Manual_Test/TestCases`.

### 4 — plan-and-run-all-tests-for-a-spec (run control, optional)
`/link-qc-4-plan-and-run-all-tests-for-a-spec <spec | REQ file | story id | TEST-CASES path>` plans and runs every test of one spec with the
skills above. You start it yourself; it is one **lead** in the main conversation plus **worker subagents**.

1. It reads the test cases, the test data, the QC lead's strategy (skill 1's plan, when it exists), the earlier reports
   and the code. One worker audits the code with skill 10's method and looks for **special sequences** the test cases
   miss (a repeated or interrupted step, browser Back, two users on one record, stale data) and for old-bug patterns;
   skill 3L then drafts **additional test cases** for them. Expected results come from the spec, never from the code.
2. While you are still there, a read-only **readiness look** proves every login and every data item.
3. It shows the plan as **ordered tasks, each with the skill that does it**. It routes every test case to one skill, once — skill 13 by CLI, 5.1 then 5.2 for automation, its own re-run of an
   automated test that did not change — builds parallel lanes, and writes `RUN-PLAN-{feature}.md`. A script
   (`run-control.mjs check`) refuses a plan that drops a test case, shares an account unsafely or sends a case that
   consumes its data through validation first.
4. **One stop: you approve the plan.** Then it adds the approved additional cases to your `TEST-CASES` file (its status does
   not change), updates the detailed testing plan, takes the environment lease, prepares the test data once, prints
   `You can leave now`, and runs the groups as workers with `--answers <file> --unattended` — the mode skills 13, 5.1,
   5.2 and 3L have for this: they ask nothing, take every answer from the file (secret NAMES only), and report every
   default they used. Only the smoke gate and an unreachable environment end a run early; any other gap costs only its
   own test cases.
5. Every verdict is checked before it is reported: a PASS needs evidence (a screenshot, or the test's passed entry in
   Playwright's result file), a FAIL is re-checked once, a failed derived expectation is "needs confirmation". Then
   `run-control.mjs merge` writes **one report per story** in skill 13's shape, in the standard folder, with stable bug
   ids — skill 8 and the Workbench app work on it unchanged.

**Project journeys.** The end-to-end scenarios of the test strategy (detailed testing plan, section 6) are the list of
journeys; skill 4 only reads it. Every spec it runs adds its own steps in `Testing/Journeys/specs/US-{id}-{name}.md` — one
file per spec, so two testers never edit the same file — and a script builds the general map (`JOURNEY-MAP.md`, not in git)
and, once every spec of a journey is in, one normal test case for the whole path. The plan of that last spec asks **"run this
journey after this spec passes?"**; yes → it runs after everything else, is validated and automated, and later runs only
re-run the automated test. `--journeys iteration` and `--journeys project` run the complete journeys and write
`JOURNEY-SUMMARY.md` (ready, or not ready and why); `--journeys map` only builds the map. A journey that waits for an answer
is shown with its question, taken from the strategy's `questions-and-assumptions.md`.

**Additional test cases.** The plan lists each one with its steps, expected result and the code that shows the risk; you can
remove any. Approving the plan adds the rest to the story's own `TEST-CASES` and `TEST-DATA` files. The `Status:` line and every
existing test case stay as they are. A `US-{id}-{name}-risk/` folder from an earlier version is still run; no new one is made.

**Strategy, both ways.** With a test strategy, the plan answers every row of the detailed testing plan that belongs to the spec:
followed, different, not covered, or not in this run. Because it sees the spec in detail and the code, it can propose a
better value (a priority, a level, a data item, a journey step). Approving the plan writes these changes into the related
sections. The strategy keeps its status; an approved one gets a row in its version history.

**Test data** is created without asking on a test or staging environment; the plan shows what and how. On Production nothing is
created or changed.

**Specification order.** When section 4.2 of the test strategy says that another spec must be tested before this one, or not at
the same time, the run plan shows a warning. It never stops the run.

**Form validation.** For a spec with a form, the analysis also reads the developers' unit and integration tests against a
fixed checklist (`references/form-validation-checklist.md`) and writes `FORM-VALIDATION-{feature}.md`. A test case whose points
are all covered is left out and listed with the developer test's name — never counted as passed, and never a smoke case, a
journey or a happy-path case. A Critical or High gap gets a new test case; every gap is listed for the developers. The tests are
**read, not run**: one that fails still counts as covered.

Output: `Testing/Test-Execution/US-{id}-{name}/` (`RISK-SCENARIOS`, `FORM-VALIDATION`, `TC-LEDGER`, and per run the plan, the status,
the group folders and `EXECUTION-SUMMARY-{feature}.md` with time and tokens per group) plus the merged story report.
From the second run the plan offers **changed only** (new, failed or never-run cases, cases whose code changed since
their last real execution, and smoke) or **everything**; `--resume` continues the unfinished cases of the last run.
Needs skills 13 and 5.2 (BLOCKED without them); 3L, 5.1 and 10 when their step is wanted. It gates nothing and replaces no
skill — each of them still runs alone as before. Learning section: `### Run Control Model (skill 4)`.

### 5.1 — validate-test-cases-live-in-app-lite (optional)
`/link-qc-5.1-validate-test-cases-live-in-app-lite <TEST-CASES path | feature | story id> [--authorize-revision]`

The validator — one `SKILL.md`, no scripts, no HTML page. It takes a TC document (pending or
approved) and walks it through the **running application** with Microsoft's **`playwright-cli`**.
`playwright-cli` missing → BLOCKED with the `/sync-skills --tools` hint; it never installs anything
and never uses an MCP server. It asks once for the base URL, the **login method** per account
(**no password ever typed in chat**: you log in yourself in the browser it opens, or it types the
secret *names* from the file `set-playwright-secrets.ps1` created), whether the run may create /
modify / delete data, and the implementation status when the document does not know it.
**There is no scope gate**: it walks every TC on every run — smoke first, each common flow once,
then every TC's unique tail.

It writes back **in place**:

- **Validation states + stamps** per TC. A TC is `validated` only after its expected result was
  positively observed (`outcome-check`) — a command that merely succeeded proves nothing. Unbuilt
  parts become `not-implemented — pending implementation`, never defects. A TC with a `[HUMAN]`
  step is walked up to it and stays draft (`human step pending`); an `[API]` / `[DB]` line stays
  draft (`api/db step — automation only`).
- **Corrections**: the real labels and the reveal / wait / save steps the app needs, with an
  appended enhancement log. Design fields, TC ids and the coverage tables never change — a
  scenario the design missed goes back to skill 3L.
- **Potential Bugs** (`PB-n`, one screenshot each under `evidence/`, resolved only after an actual
  successful retest). When `ADO-BUG-MAP.md` exists it reports which of them are not in Azure yet —
  filing them is the Workbench's *Upload bugs*, never this skill.
- **Test data**: item statuses from what it saw (`READY` / `MISSING` / `UNKNOWN`). A missing item
  it can create **through the application's own screens** is created before its TCs (under your
  data-changes "yes"), verified and kept; no way to create it → the TC stays draft (`data
  missing`), and `NOT CREATABLE` when it is proven impossible. Data-changing TCs run only on the
  per-run "yes"; production forces "no".
- **The learning file**: the base URL, the login method per account, how an item can be created,
  and the answers you gave.

On an **approved** document it validates read-only: it writes nothing, reports what would change
and offers revision once (`--authorize-revision` or your "yes"); `Status` returns to `PENDING HUMAN
REVIEW` only when an authorized patch actually changed something. **Not a gate**: skills 5.2 and 13
accept a document that never went through it. Its browsers are outside the machine's browser limit
(`capacity.mjs`) that skills 8 and 13 share.

### 5.2 — automate-and-run-playwright-tests-lite
`/link-qc-5.2-automate-and-run-playwright-tests-lite <TEST-CASES path | feature | story id> [--approve | --unapproved] [--headless] [--max-workers N] [--allow-data-changes all|TC,…|none] [--env-class test|staging] [--pipeline] [--run-on local|azure] [--allow-push]`

From one `SKILL.md`: the TC document → Playwright Page Object Model tests (existing page objects,
fixtures and helpers reused first) → smoke, then positive, then negative behind the 30 % smoke gate
→ repair of test-code defects → a markdown run report and bug report. It needs only Playwright in
the automation project; it never installs anything. Every TC with `Automation Candidate: YES` and
no `[HUMAN]` step becomes a test; the rest stay visible in the report as `MANUAL` with the reason.

**Night run.** Every question comes in one round at the start; after "All questions answered — you
can leave" it asks nothing more. Keep the PC on and awake. Anything unclear later costs only its
own test case (`SKIP` / `NOT_RUN` with the reason, listed under *Open questions*).

**Data changes.** Allowed by default on a QC / test environment (create, edit, delete — only what
the test cases describe; `--allow-data-changes none` or a TC list narrows it), asked per TC on
staging, never on production or an unknown environment.

**Tests own their data.** Each test creates the records its preconditions need, with a unique name,
and removes them afterwards — even when the environment already has such data — so smoke and
regression tests run on any environment, after a data reset, alone and in any order. It uses the
project's API client when there is one, otherwise the application's screens. Only the URL, the
accounts and fixed lookup values come from the environment. A record that cannot be created is
looked up by its state at run time and the test case is reported as `environment-dependent`; none
found → `SKIP (data_missing)`. Creating a record is a data change: on staging it needs your
approval, and on production those test cases are skipped, read-only ones included.

**What you get**, in `Testing/Automation/reports/[SPEC-{spec-name}/]US-{id}-{name}/`:

- `TEST-RUN-REPORT-{feature}.md` — one `## Run {n}` section per run: the result line (PASS / FAIL /
  SKIP / NOT_RUN / MANUAL, smoke gate), a row per TC with its classification, requirement
  coverage, manual and skipped TCs, the heal log, open questions, deviations and the data the run
  created or left behind. Problems the run could not repair are listed at the top.
- `BUG-REPORT-{feature}.md` — one `### BUG-{n}` per application defect, with steps, expected,
  actual and the failure screenshot.
- The first line of the final message is the verdict: `## AUTOMATION COMPLETE`,
  `## COMPLETED WITH PROBLEMS`, `## ENVIRONMENT_BLOCKED` or `## BLOCKED`. It also says which bugs
  are not in Azure DevOps yet — upload them with the Link QC Workbench app; 5.2 never files, closes
  or reopens an Azure bug itself.

There is no HTML run-report page — that comes from skill 13's manual run.

**Pipeline.** `--pipeline` asks nothing. The job provides the base URL and credential variables,
plus `PW_HEADLESS=1` when the shared config is headed; read the verdict line, not the exit code:

```bash
claude -p "/link-qc-5.2-automate-and-run-playwright-tests-lite <TEST-CASES path> --pipeline --approve --env-class test" --permission-mode acceptEdits
```

Without `--approve` / `--unapproved` a document that is not `APPROVED` ends BLOCKED; without a
known environment class the data-changing test cases are skipped.

**This PC or the Azure pipeline.** With skill 16 installed, 5.2 also asks where to run and remembers
the answer on that PC (`--run-on local|azure` changes it for one run). On Azure it pushes the
story's test files to the tester's **own branch** (asked once at the start; `--allow-push`), queues
the team's pipeline for that environment, brings the results back, fixes test-code defects, queues
only those again and writes the same report. One pipeline per environment for the whole team — it
is looked up in Azure DevOps, never created twice — and one build at a time. The PC still stays on:
it fixes the tests and writes the report. Never on Production; tests that change data through
`[API]` / `[DB]` steps run on the PC only.

**Shared scripts in this folder.** `scripts/capacity.mjs` (the machine's limit on open test
browsers and the one-run-per-environment lease) and `scripts/tc-hash.mjs` (the canonical TC hash)
are kept here for skills 8 and 13, which therefore need 5.2 installed. 5.2 does not call them:
its own runs are outside that limit and lease, so do not start a retest (skill 8) or a manual run
(skill 13) on an environment while 5.2 is running against it.

### 6 — audit-ui-against-design (visual UI audit, beside the chain)
Compares an implemented screen with its approved design and writes a **UI Visual QA Bug
Report** (`Testing/UI-Testing/Reports/UI-Visual-QA-<page>.md`) where every finding is a full,
reproducible bug — Priority / Severity / Bug Trigger / Impact / Classification / Confidence,
System Info, Steps to Reproduce, Expected vs Actual, and a red-boxed evidence pair under
`Reports/evidence/`. Inputs: the implementation as a live URL (preferred) or screenshots; the
design as a Figma link (exact tokens, layer inventory and frame screenshots through the optional
**Figma MCP**), design screenshots, or a live reference site. With a live URL it measures before
it looks: computed styles and geometry through the Playwright MCP, then interactive / content
states, the app's own CSS breakpoints (1 px either side), scroll and stacking, console and
network failures as root causes, an **axe-core** run per language (one bug per violated WCAG
rule, `incomplete` checked by hand) and a **source trace** that turns each measured mismatch
into a `file:line` + suggested fix when the app's source is in the workspace — and never judges
by eye what the browser can measure. Every action is logged as it happens to
`evidence/<page>_<lang>/audit-log.md`, which backs the report's Coverage counts. With
**no design at all** it runs a heuristic audit against a reference ladder (confirmed rules in
`Learning-UI.md`, the codebase's design tokens, the component library's rendering, sibling
screens, the page's measured self-consistency, WCAG / RTL standards, a task-flow walkthrough) and
names the rung behind every bug; a plausible deliberate choice becomes an Open Question with its
measured values, never a bug. Asks once, before the browser opens, for the languages to test and
the languages the design covers (an RTL locale is audited independently, never as a mirrored
copy), the role, credentials only when the project has no test-credential mechanism, and the
environment. Ships a Coverage table with real counts, a mandatory second pass with per-bug
confidence, a template-plus-outlier method for repeated regions, a regression check against the
previous capture (`Actual-UI/_history/`), a `Coverage-Index.md` of which screens were ever
audited, and a second round framed as a completeness measurement. Python + Pillow is needed only
to annotate static images (`/sync-skills --tools`); live pages are annotated in the DOM.

### 8 — retest-fixed-bugs (optional)
`/link-qc-8-retest-fixed-bugs <bug IDs + their bug document | story id | --awaiting-retest> [--locales en,ar]`

Retests logged bugs in the running application through `playwright-cli` — never the Playwright
MCP, and no automation code is run or edited. It runs the **full test case** when the TC has a row
in the latest phase of the story's run report, otherwise the **bug's own reproduction steps**
(always for a UI-audit bug). Candidates are the bug IDs you name or, with `--awaiting-retest`,
every bug Azure DevOps marks Resolved while it is still open locally. It asks once before anything
executes: environment / build, whether data may change, the base URL and login method per role
(a password is typed in the browser or named from the secrets file), the language switch.

What it does with the result:

- **Bug status** in `BUG-REPORT-{feature}.md`: `resolved (phase N)` only after an actual pass;
  `open` plus a History line on a fail.
- **The latest phase of the run report, in place** (a `## Phase N` report — skill 13's shape): the retested TC rows, a
  `(retest — skill 8)` stage row and the totals, the Bugs table, the pass rate, `.runs/phase-N.json`
  to match, and the HTML page re-rendered by skill 13's renderer. A 5.2 report (`## Run {n}`) is
  never edited: the bug is retested by its own steps and the result goes into the bug report and
  the ledger only.
- **Azure DevOps**, through the MCP: the Bug closed (verified), or reopened with `[Reopened]`, the
  `reopened` tag, the first assignee and a mention; **then** the retest screenshot attached and
  verified by read-back (cloud projects: through the optional `azure-devops-attachments` server;
  without it the attachment stays pending with a manual instruction). The ledger `ADO-BUG-MAP.md`
  (beside `ADO-MAP.md` in the story's TestCases folder) is updated.
- A new defect noticed on the way is logged in the bug report and created in Azure DevOps.

The bugs must already be in Azure DevOps: upload them with the **Link QC Workbench app** (*Upload
bugs*), which writes `ADO-BUG-MAP.md` — a bug with no ledger row is skipped with that reason. An
`[API]` / `[DB]` reproduction step is out of tool (`NOT_RUN`). Needs `playwright-cli`, skill 5.2
installed (its `capacity.mjs` gives the run the environment lease — a second retest on the same
environment is BLOCKED, naming the holder — and counts each open browser) and skill 13 installed
(the run-report renderer and contract).

### 9 — check-spelling-and-grammar-arabic-english (spelling and grammar of the interface text, optional)
`/link-qc-9-check-spelling-and-grammar-arabic-english` checks the text a user of the application reads for spelling, grammar,
punctuation and style mistakes. It **asks first which language to check — Arabic, English or Both** (`--lang ar|en|both`
answers in advance). The text comes **from the project's code by default**: translation and resource files (JSON, `.resx`,
`.properties`, `.po`, `.arb`, XLIFF, `strings.xml`) and text written in the templates — no browser, every string seen once,
with the file, line and key to fix. Only for a language the code cannot serve (no source, no text for that language, text
kept in a content system, unreadable files) does it open the running site through **playwright-cli** — never the Playwright
MCP — and crawl it by its links, read-only, up to `--max-pages` (default 40); `--source live|both` asks for the site
explicitly. With both languages read from code it also lists **translation gaps** (a key missing in one language, an Arabic
value left in English, placeholders that differ) in their own section.

Output, in `Testing/Spell-Check/{scope}-{date}/`: `SPELLING-REPORT-{scope}.md` (findings `SP-{n}` with type, severity,
priority, confidence, place, element, occurrences; translation gaps `TG-{n}`; coverage; what was not reached; limitations)
and its CSV copy for Excel or an Azure DevOps import (UTF-8 with a BOM), made by `scripts/report-to-csv.mjs`, which refuses
a report whose counts and tables disagree. The check is the model's judgment as a fluent reader — a triage list for a human
reviewer, no rule IDs; an uncertain case is `needs review`, and a language or part that was not checked is `NOT_RUN` with
its reason, never "no mistakes". It edits no source file, submits no form, files no bug and gates nothing. The site part
needs playwright-cli (`/sync-skills --tools`) and skill 5.2's folder (one session hold for the browser); without them that
part is `NOT_RUN` and the code part still runs. Learning section: `### Spelling Check Model (skill 9)` (the confirmed
ignore list, where the text lives, the English variant).

### 10 — audit-implementation-vs-requirement
Stack-agnostic implementation audit. First run profiles the repository (languages,
frameworks, layers, requirement sources) and caches it in
`Testing/White_Box_Testing/.project-profile.md`. Then traces the requirement in code and
reports gaps, potential bugs and reproduction scenarios. Read-only on the codebase. The wide code
search may run in a read-only subagent on a cheaper model (pilot); tracing and every finding stay on
the session's model, and without the Agent tool the search runs inline with the same report.

### 11 — find-undocumented-business-rules
The reverse direction of skill 10: starting from a story it reads the code and writes every rule
the code **enforces** as an EARS statement with file:line evidence — field limits, formats,
uniqueness, defaults, ranges, state transitions, permissions, duplicate handling, messages,
locale differences. It compares them with the spec and exports the rules that exist **only in
the code** to `Testing/Requirements/US-{id}-{name}/US-{id}-code-rules.md`, one file per story,
with proposed requirement wording and suggested test cases. Findings are **proposals**
(`PENDING PO APPROVAL`): nothing reaches the learning file or the REQ until the QC and Product
Owner fill the decision block and the skill is re-run with `--apply-approved`. If
`Testing/Requirements/` does not exist it asks where to write.
Adapted from [jeffallan/claude-skills@spec-miner](https://github.com/Jeffallan/claude-skills) (MIT).

### 12 — adhd-friendly-chat-output
An output style, not a pipeline step: `/link-qc-12-adhd-friendly-chat-output` reshapes the **chat** for a
reader with ADHD for the rest of the session — the next action first, numbered multi-step work,
the pipeline position restated on every turn (`Skill N · phase · story · progress`), every human
gate (`Status: APPROVED`, PO decision, QC readiness) turned into one next action, BLOCKED returns
rewritten as cause → fix, wins made visible. It never changes a skill and never touches the files
the skills write. Explicit invocation only; "stop adhd mode" turns it off.
Adapted from [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT).

### 13 — run-manual-tests-with-playwright-cli (manual run, optional)
`/link-qc-13-run-manual-tests-with-playwright-cli <TEST-CASES path | feature | story id | SPEC folder> [--approve | --unapproved] [--env <name>] [--audit]`

A real test run, done by Claude through `playwright-cli` instead of generated code (the skills'
own texts still call it "5b"). It takes the TC document (`Status: APPROVED` proceeds; anything else
is the one approval question) and executes **every** test case in full and separately — never the
Playwright MCP, never an install of its own, attended login in the headed browser or secret names
from the secrets file, never a password. Order: smoke first behind the 30 % smoke gate — **no
self-heal**: an application-error majority stops the run and is reported — then positive, then
negative. Each TC ends PASS / FAIL / INCOMPLETE / SKIP / NOT_RUN, or `PARTIAL — human step pending`
for a `[HUMAN]` step and `PARTIAL — api/db step pending` for an `[API]` / `[DB]` line (out of tool;
never PASS), with an assertion-point screenshot per TC.

**AI assistants.** A TC that carries the optional `AI Oracle` field (Intent · Must contain · Must
not contain · Language · Max length · Repeats / Pass threshold) is sent its prompt the stated
number of times and judged from the reply **text**: the hard checks first, then the rubric against
the threshold. A miss is a bug entry, and every reply is stored verbatim in `reply.md` beside the
screenshot.

**Missing test data is prepared, not skipped** (a UI journey without
asking, an existing helper under the data-changes "yes", a source-code endpoint or database write
only after an explicit "yes"; keep / clean-up asked once after the run). The report's *Test-data
readiness* table records every item.

**What you get**, in `Testing/Automation/reports/[SPEC-{spec-name}/]US-{id}-{name}/` — one new
`## Phase N` per run:

- `TEST-RUN-REPORT-{feature}.md` (run history, stages and the smoke-gate line, one row per TC with
  classification and evidence links, skips, open questions, deviations) and `BUG-REPORT-{feature}.md`
  (one `### BUG-n` per defect, Status + History; an existing bug is `resolved (phase N)` only after
  a passing retest).
- `TEST-RUN-REPORT-{feature}.html` — the run-report page, rendered by `scripts/render-run-report.mjs`
  (never hand-written): results, bugs, screenshots in a viewer, reviewer comment boxes saved to
  `REVIEW-COMMENTS-{feature}.md`.
- `.runs/phase-N.json` and the screenshots under `Testing/Automation/screenshots/…/phase-N/{TC-ID}/`.

It never writes into the TC document or TEST-DATA: a wrong step or expectation is listed under
Deviations and goes back to skill 3L. It gates nothing. Needs `playwright-cli` and skill 5.2
installed (each browser takes one hold in the machine's browser limit).

**One report shape per story folder.** 5.2 and skill 13 write the same two file names into the same
folder in different shapes (5.2: `## Run {n}` sections; skill 13: `## Phase N`). Neither shape is
rewritten into the other: when a 5.2 report is already there, skill 13 stops BLOCKED before it
writes anything and asks you to move or rename that report together with its bug report.

### 14 — visualize-plan-as-html (beside the chain, optional)
`/link-qc-14-visualize-plan-as-html <plan / spec / PRD path>` turns a planning document into one
self-contained HTML breakdown beside it: visual sections, flow diagrams, expandable cards, a
question card for every question the plan raises and a review toolbar on every section, with an
optional Egyptian Arabic second language. It asks once for the language and where the page's Save
button writes the answers (the feature's `clarification_register.md`, the plan itself, or nowhere).
Readers answer and comment in the page. Gates nothing.

### 15 — setup-azure-devops-self-hosted-agent (pipeline agent on this machine, optional)
`/link-qc-15-setup-azure-devops-self-hosted-agent` turns the Windows machine Claude Code runs on into an Azure DevOps self-hosted pipeline
agent: it checks the machine, finds the PAT, lists the agent pools (or creates one), downloads the official Azure Pipelines agent
and verifies its SHA-256 and signature, registers it as a Windows service, verifies it is online, and writes a setup report
outside the project. Also: "why is my agent offline", re-register, remove. Windows only, this machine only, a confirmation
before every change to the machine or to Azure DevOps; it installs no workload tool (Node.js, Chrome — skill 16 lists what the
pipeline needs). It uses **the suite's PAT** (skill 0's `set-azure-devops-pat`, both stored
forms understood) with the extra scope *Agent Pools (Read & manage)* and calls Azure DevOps by REST — no MCP tool registers an
agent. Needs Claude Code started from an administrator terminal for the install / remove phases.

### 16 — create-azure-classic-playwright-pipeline (run the automation in Azure DevOps, optional)
`/link-qc-16-create-azure-classic-playwright-pipeline` creates, validates and maintains an Azure DevOps **Classic** build pipeline (never
YAML) that runs the project's existing Playwright automation on an agent pool: one variable group per environment instead of the
local `.env`, `TestModule` selection, a first run without retries, reruns of only the failed tests behind a failure-rate
threshold, final results in the Tests tab, the Playwright HTML report as an artifact, and a Production safety gate confirmed
per run. It commits a small `ci/` folder to the automation root (after your confirmation) and changes no test, config or
package file. You give the branch, the pool, the environment and its variable group, the module and the retry options —
nothing is a default. Same PAT and REST rule as skill 15 (extra scopes: Build, Code, Variable Groups, Agent Pools Read, Test
Management Read — listed in its `INPUT.txt`).

A pipeline run is **not** the story's run report (`TEST-RUN-REPORT` / `BUG-REPORT` come from skill 5.2 or 13) and it sends
no outcomes to an Azure Test Plan. It starts the specs with plain `playwright test`, so the job sets `PW_HEADLESS=1` when
the shared config is headed and needs the browser the config names on the agent; tests that change data through `[API]` /
`[DB]` steps do not run in it; a test that passes only after a rerun is reported as a finding. Do not queue the pipeline
while a local run uses the same environment (`references/suite-automation.md`).

**Story runs** (`references/story-run.md`, `scripts/pipeline-run.mjs`): skill 5.2 runs one story on the pipeline skill 16
built (see 5.2 above). Setup first looks for the environment's existing pipeline and asks whether the application needs a
VPN: no → the Microsoft-hosted pool; yes → a self-hosted agent (skill 15, run on that machine) with a machine-wide,
always-on VPN. A pipeline created before 2.1.0 needs one approved update to accept story runs.

### The companion app — Link QC Workbench (not a skill, not in this repository)
`LinkQC-Upload.exe` is a standalone app for testers: a project's test cases, run reports and bugs as pages, **upload to
Azure DevOps** by fixed REST code (no model, no MCP), review comments and a saved PAT. It is the only publisher: it creates
the Test Case work items and writes `ADO-MAP.md`, and files the bugs and writes `ADO-BUG-MAP.md`
(*Upload bugs*) — skill 8 then retests, closes and reopens them. It lives in its own project, **LinkQC-Workbench**, which
holds copies of the run-report renderer (skill 13) and the TC hash (5.2's folder) and refreshes them from this repository
with its `scripts/sync-engines.mjs`. The review-page renderer left this repository with the retired full validator: the app's copy is now
the only one and the app owns it, together with the page's **Upload to Azure DevOps** button (the `linkqc-upload://`
link). Until the app's source map is moved to skill 13 and 5.2, its refresh finds nothing here. `/sync-skills` does not
install the app.

### Retired skills
The helper skill `testing-strategy` was deleted on 2026-12-23 — use **skill 1** (`link-qc-1-create-risk-based-test-strategy`).

Removed on 2026-12-23 (plugin `link-qc` 4.0.0). The next `/sync-skills` deletes their folders from a project; the
project's own files — test cases, automation code, reports, the learning file — are not touched, and reports written by
the retired automation skill (`## Phase N`) stay readable by skills 8 and 13.

| Retired | Use instead |
|---|---|
| `link-qc-3-design-manual-test-cases` | **3L** designs the test cases (markdown only). There is no `--revision` mode: run 3L again with the corrections. |
| `link-qc-4-validate-test-cases-live-in-app` | **5.1** validates the test cases live through playwright-cli (every TC on every run, markdown only). No skill renders the HTML review page `TC-REVIEW-*.html`, its Arabic version or its reviewer comments any more — the **Link QC Workbench app** shows the test cases as pages. A missing test-data item is created through the application's screens only; pages already in a project are kept as they are. |
| `link-qc-5-automate-and-run-playwright-tests` | **5.2** writes and runs the automation (markdown reports; this PC or the Azure pipeline through skill 16). The HTML run-report page comes from **skill 13**'s manual run. |
| `link-qc-7-publish-test-results-to-azure-test-plan` | Nothing — test-case outcomes are no longer pushed to an Azure Test Plan. |
| `link-qc-8-sync-bugs-with-azure-devops` | The **Link QC Workbench app** (*Upload bugs*) puts bugs into Azure DevOps; **skill 8** retests them and closes or reopens the Azure Bug. |

### find-skills
Helper for discovering and installing community skills from <https://skills.sh/> with
`npx skills find` / `npx skills add`.

---

## Shared conventions

**QA manifest** — `Testing/qa-manifest.json`, written by skill 0 (repair / restructure / new
project, never by audit). Machine-readable structure contract: QA paths, steering file paths,
framework config, documented deviations. The skills read it first and fall back to detection
only when it is missing, telling the user to run skill 0.

**Project learning file** — `Testing/project-learning.md`, created by skill 0 from
`assets/project-learning.template.md`. One tagged plain-English line per fact
(`[module: X] [page: Y] [type: rule|qa|data|env|trick|status|bug]`), an `## Index` of modules,
shared sections (Project Knowledge, Common Flows, UI Knowledge, Test Data, Locale Knowledge,
Automation Tricks) and thirteen model sections with `Knowledge` and `Questions and Answers`. The
section headings keep their historical numbers so existing files stay valid: `### Manual TC Model
(skill 3)` is 3L's, `### Automation Model (skill 5)` is 5.2's, `### Manual Run Model (skill 5b)` is
skill 13's, `### Azure Sync Model (skills 7 to 9)` is skill 8's. Every skill greps the file
**before asking you anything** and writes back what it learned; only a **confirmed** answer is
written (`(confirmed by user {date})`) and reused — an unanswered recommendation never is. No
secrets, file paths, selectors or code identifiers ever go in it.

**Open questions** — one shape everywhere: the exact gap, the affected TC-IDs, the evidence, a
recommended answer with its reason, the alternatives and what stays pending. A skill never
proceeds on an unanswered recommendation: independent work continues, dependent TCs stay in their
current state and are listed.

**Steering documents** — `docs/steering/L1-testing-foundation.md` (organization baseline),
`L2-testing-qa-standards.md` (organization implementation standards),
`L3-project-testing.md` (this project's values, stricter constraints, approved exemptions).
One set of **resolution rules**, stated once in `docs/steering/README.md`: L1 is mandatory and
nothing below may weaken it; L2 refines L1; L3 supplies values and may only weaken through an
approved exemption; specs govern business truth, steering governs quality policy, the learning
file overrides neither. L1 and L2 are copied from this repo and never authored by a skill; L3
is a template you fill in.

**Requirement folders** — one folder per User Story:
`Testing/Requirements/[SPEC-{spec-name}/]US-{id}-{kebab-name}/` holding the REQ file and review
(skill 2) and the code-rules export (skill 11). The `SPEC-{spec-name}/` parent appears whenever the
story came from a spec FILE; stories from Azure DevOps, Word or pasted text sit directly under
`Testing/Requirements/`.

**Test-case folders** — `Testing/Manual_Test/TestCases/[SPEC-{spec-name}/]US-{id}-{kebab-name}/`
holding the TC document and the test-data file (skill 3L, patched in place by skill 5.1),
`evidence/` (5.1's screenshots), a review page or Arabic strings file rendered by the retired
full validator (history, never regenerated), and `ADO-MAP.md` /
`ADO-BUG-MAP.md` (the Link QC Workbench app; skill 8 updates the bug ledger). The run reports of
5.2 and 13 mirror the same path under `Testing/Automation/reports/`.

**Spec version — an alert, never a gate** — skill 3L records the spec version in the TC document's
`Source version:` line; skills 5.1, 5.2, 13 and 8 hash the source again at intake and, when it
changed, print `⚠ Spec changed since these test cases were generated — {source}: recorded {old},
now {new}` in the first and the final message (the runners also as a Deviations line) and
continue. A document without the line, a missing file or a source the skill cannot read is
reported `not checked` — never `unchanged`. Nothing is asked, blocked, reset or re-scored because
of it; bringing the test cases in line is a new 3L run.

**Human gates** — the TC document must be approved by a human before skills 5.2 and 13 run (or
approved / waived in their one approval question); skill 11's findings must be approved by the
Product Owner before they become knowledge; skill 0's restructure needs a confirmed move plan.
Uploading to Azure DevOps and live validation are **not** gates: 5.2 and 13 accept a document that
was never published and whose TCs are all `draft — not app-validated`. Besides the "approve now"
answer, the one status change a skill may make: skill 5.1, with the reviewer's explicit revision
authorization, sets an approved document back to `PENDING HUMAN REVIEW` — only when it actually
changed something.

**Validation states and coverage** — every TC carries one of six states (`validated` /
`enhanced` / `inferred` / `discrepancy` / `not-implemented — pending implementation` /
`draft — not app-validated`; 5.1's `SKILL.md` §4 — it never writes `inferred`). Skill 3L writes only
`draft`; skill 5.1 sets the rest from observation with an evidence stamp. Requirement coverage
is computed from the acceptance criteria and the designed TCs only — "validation alone does not
change design coverage; discovering a genuine coverage gap or updating cases may change it" — and
live observation is reported separately as App validation progress.

**Honest results** — no skill reports PASS for a check that did not run: skill 0's validator says
`NOT_RUN`, a runner says `SKIP` / `NOT_RUN` / `PARTIAL` with the reason, and a bug is `resolved`
only after an actual passing retest.

**Credentials** — never in files, logs, chat or command lines. Azure DevOps uses
`AZURE_DEVOPS_PAT_B64` (cloud) or `AZURE_DEVOPS_PAT` (self-hosted) — both written by the one
user-run PAT script; application passwords are typed by you in the browser or read by secret name
from the user-run secrets file; the app URL and usernames are stored only as non-secret facts.

**Output language** — skill 2's review is English unless the current
run asks for another language (`--lang ar` or an explicit sentence). Application text (quoted
labels, messages) stays in the application's language.

**Project-neutral** — no skill names a customer, product, project or real host; examples use
neutral roles and screens (`Administrator`, `admin.user`, `Open Products`), templates and fixtures
carry placeholders only, and skill 0's validator flags product tokens in the steering files.

---

## MCP servers the skills use

| Server | Used by | Purpose |
|---|---|---|
| Playwright MCP | 6 (live URLs) | measure the implemented screen — the test-case skills never use it: 5.1, 8 and 13 drive the application through `playwright-cli`, and so does skill 9 when it needs the site (installed by `/sync-skills --tools`), 5.2 through the project's own Playwright |
| Azure DevOps MCP | 2, 8, 11 | read User Stories; read, close and reopen Bugs — cloud (`@azure-devops/mcp`) or self-hosted Azure DevOps Server (`@tiberriver256/mcp-server-azure-devops`) |
| Azure DevOps attachments MCP (optional, cloud only) | 8 | upload the retest screenshot as a Bug attachment (`create_work_item_attachment`, and `delete_work_item_attachment` for a file the skill itself attached in error) — `@tiberriver256/mcp-server-azure-devops` started by `.claude/mcp-launchers/azure-devops-attachments.cjs` against the same cloud organization with the same PAT (derived in memory; no new variable), because the cloud server cannot upload a file from disk; written by skill 0 with every cloud `azure-devops` entry; self-hosted projects need nothing extra; without it attachments stay pending with manual instructions |
| Docx MCP | 2 | read requirement documents, and write review comments back into them |
| Figma MCP (optional) | 6 | exact design tokens, layer inventory and frame screenshots from Figma links — Figma's hosted server (`https://mcp.figma.com/mcp`, login through `/mcp`, no token in files); without it skill 6 uses exported screenshots |

Skills 15 and 16 use no MCP server: they call Azure DevOps by REST with the same PAT (no MCP tool
registers an agent or creates a Classic pipeline).

Skill 0 writes `.mcp.json` from `assets/mcp.template.json` — the `azure-devops` entry as the
cloud or the self-hosted block per the detected hosting — and validates each server (the
optional `figma` entry only on request; on a cloud project the `azure-devops-attachments` entry and
its launcher always, replaced when outdated — `/sync-skills` never touches either). An Azure DevOps
connection or auth failure (`CONNECT_TIMEOUT`, "anonymous access" `TF400813`, 401, 403) is handled
by one shared guide, `references/azure-mcp-troubleshooting.md` (canonical in skill 0, byte-identical
in skills 2, 8 and 11): the skill stops Azure calls and gives you the one fix for the matching row
first — reconnect, full quit + relaunch of VS Code (a reload or `/mcp` reconnect does not reload
environment variables), the 7-step "Set or replace the PAT", or a missing PAT scope. The user-run
`check-azure-devops-pat.ps1` / `.sh` tells the cases apart without revealing the token.

---

## The plugin — one install for the whole organization

The same skills are also delivered as ONE Claude Code plugin, `link-qc`, published to the organization's library —
visible to members of the organization only. A tester installs it once (`/plugin` → *Organization library* →
`link-qc`); it then works in every project.

| | `/sync-skills` (project copies) | the `link-qc` plugin |
|---|---|---|
| Where the skills live | `<project>/.claude/skills/` | the plugin cache on the tester's machine — nothing in the project |
| Skill name | `/link-qc-5.2-automate-and-run-playwright-tests-lite` | `/link-qc:5.2-automate-and-run-playwright-tests-lite` (the plugin ships each skill without the `link-qc-` prefix) |
| Getting a new version | the tester runs `/sync-skills` | the plugin system updates it (automatic for an organization library; `/plugin` otherwise) |
| Told what changed | no | yes — a notice at the next session start, once per update |
| `/sync-skills` | downloads the skills, migrates `.mcp.json`, `--tools` | `/link-qc:sync-skills`: the `.mcp.json` migration and `--tools` only |

**The update notice.** After an install or an update the plugin shows, once, `Link QC plugin updated: 3.0.0 → 4.0.0`
followed by the lines of `plugin/WHATS-NEW.md` for every version the tester has not seen. Nothing is shown again
until the next version.

**One delivery per machine.** A project that still holds `link-qc-*` folders under `.claude/skills/` shows every
skill twice once the plugin is installed, and the project copy is the stale one. Skill 0 (audit) lists those folders
in its `Skill delivery` row; delete them. Skill 0's scripts recognise a plugin install by themselves — they never
download or copy skills into a project then.

**Releasing a new plugin version (maintainers):**

1. Change the skills as usual under `.claude/skills/` (keep writing project paths — the build translates them).
2. Bump `version` in `plugin/plugin.json` — without a bump nobody sees the update notice (the library has its own version counter and delivers whatever is published).
3. Add a `## x.y.z — date` section on top of `plugin/WHATS-NEW.md`: 1 to 8 short lines a tester will understand.
   The build refuses a version without it.
4. `npm run test:plugin`, then `npm run build:plugin` → `~/.link-ai-pro/plugin-build/link-qc/` (outside the repository on purpose — a publish skips git-ignored files; never edit it).
5. Publish that folder to the organization's library — in Claude Code: *"publish the plugin in ~/.link-ai-pro/plugin-build/link-qc to my
   organization"* (it shows the file list and asks before anything is sent; an administrator may have to approve).

---

## Keeping projects up to date

```
/sync-skills                            # all skills + the command itself — asks first, then deletes our skill folders and downloads them fresh
/sync-skills link-qc-5.2-automate-and-run-playwright-tests-lite      # one skill
/sync-skills --dry-run                  # read-only check, nothing copied
/sync-skills --force                    # with the "update only" answer: overwrite locally edited skill files
/sync-skills --tools                    # also install playwright-cli + browser (skills 5.1, 8, 9 and 13) and Pillow + numpy (skill 6, when Python exists) — opt-in
```

The command is a wrapper around `scripts/sync-qa-skills.mjs` (`--check` / `--apply`). It never
touches anything outside `.claude/skills/`, `.claude/commands/sync-skills.md`, the `docx` entry of
`.mcp.json` and — only with `--tools` — the global `@playwright/cli` package, its browser, the
`.playwright-cli/` gitignore line and the `pillow` + `numpy` Python packages; never deletes
local-only files, and skips locally edited files unless `--force` is given. Skills 4, 8, 9 and 13 use
scripts kept in 5.2's folder, so sync 5.2 with them.

**Versions.** A versioned skill declares `metadata: version: "x.y.z"` in its `SKILL.md` front-matter
(skills 15 and 16 so far). `--check` reports `versions[]` — installed vs source and `current` ·
`update-available` · `ahead-of-source` · `not-installed` · `pre-versioning` · `unversioned` — and
`/sync-skills` shows `installed → source` per skill; skill 0's `validate-setup.mjs` lists the
installed versions and turns the `Skills current` row WARN when one is behind. What changed between
versions is in `CHANGELOG.md`.

**Clean replace, after confirmation.** `/sync-skills` (and skill 0 in repair / restructure / new-project
mode) runs `--check` first and asks once: *this sync deletes the Link QA skill folders and downloads fresh
copies — if you enhanced or edited any Link skill, those changes are removed and replaced with the new
version* (it lists every edited or extra file that will disappear, and the other skills it keeps).
**Replace** → `--apply --replace --yes` · **Update only — keep my edits** → the in-place update above ·
**Cancel** → nothing changes. Only our folders (`lib.mjs` `SKILLS` + the legacy `SKILL_RENAMES` names) and
`.claude/commands/sync-skills.md` are deleted and re-downloaded; your own skills, other commands, `.mcp.json`,
`.gitignore`, `Testing/`, `docs/` and settings are never deleted. The script refuses `--replace` without
`--yes`, so the question cannot be skipped.

**Upgrading an older project.** Run `/sync-skills` — twice when the first run reports the setup skill
`MISSING-IN-SOURCE` (the setup folder was renumbered from 1 to 0 on 2026-12-23; the first run only updates the
command, the second installs the seventeen skills and removes the old folders) —, then `/link-qc-0-setup-qa-project-foundation audit`
to see what changed, then `repair`. The sync removes every folder that carries an earlier name of ours
once its replacement is in place (reported as `legacy-removed`) and the folders of retired skills — the
five listed under *Retired skills* (2026-12-23), the publish skill (2026-12-03; publishing is done by the
Link QC Workbench app) and the Playwright-MCP validator "3b" (2026-12-03). Repair renames learning-file headings of earlier releases to the
current ones (`lib.mjs` `LEARNING_LEGACY_HEADINGS`), adds missing model sections and folders, seeds the
steering README and writes the manifest. Old TC documents (no frozen anchors, a validator stamp under
an old skill number) are still read and patched by skill 5.1 — no skill rewrites an old
document into the new shape on its own.

---

## Contributing

Edit the skill in this repository, keep `SKILL.md` and `INPUT.txt` in step, and update
`scripts/lib.mjs` (`SKILLS`, `SKILL_RENAMES` and `LEARNING_MODEL_SECTIONS`), skill 0's references and
`assets/project-learning.template.md`, `sync-skills.md`, `CLAUDE.md` and this README when a
skill is added, renamed or retired. Skill front-matter needs `name`, `description` (this is what
triggers the skill — keep the trigger phrases) and, where useful, `argument-hint`. Skills with side
effects set `disable-model-invocation: true`. A versioned skill bumps `metadata.version` in the same
change: **MAJOR** when a consumer must change something or an existing delivery stops passing (a
removed or renamed flag, script, output file or schema, a newly required input or MCP server),
**MINOR** for a backward-compatible capability, **PATCH** for wording, token trimming, pointer fixes
or a script fix with unchanged contracts; the CHANGELOG entry names the new version. Commit, push to
`main`, and every project picks the change up on its next `/sync-skills`. Keep the lite skills
single-file and small: their whole `SKILL.md` is loaded on every run.

**Who owns what.** `/sync-skills` copies one skill folder at a time, so no skill imports from
another; a skill that needs another skill's script calls it by path and says so in its prerequisites.

- Skill 13 owns the run-report renderer (`render-run-report.mjs`), its two self-tests, fixtures,
  page template and the report contract `references/run-report.md`; skill 8 calls the renderer by path.
- 5.2's folder holds `capacity.mjs` + `ledger-exec.mjs` (called by path from skills 8 and 13) and
  the one copy of `tc-hash.mjs`, the canonical TC hash.
- **Byte-identical copies** — edit every copy: `scripts/scan-lib.mjs` (5.2 and 13 — skill 13's
  self-test compares them) and `references/azure-mcp-troubleshooting.md` (skill 0 canonical; skills
  2, 8 and 11 — check with `sha256sum`). The report shell `assets/report-shell.template.html` is a
  single copy in skill 13.
- The review-page renderer has no owner here: it was deleted with the full validator and lives on only as the
  Link QC Workbench app's own copy.

Scripts are zero-dependency ESM, Node ≥ 18, and return their result as a JSON payload. Skill 0's
reporting scripts are read-only and always exit 0; the run-report renderer writes only behind `--write`
(`--strict` maps its gate to an exit code); skill 16's `azdo.mjs` and `pipeline-run.mjs` write to
Azure DevOps and push to git only behind the confirmations the skills name; every `selftest*.mjs` is a test
harness and exits non-zero on mismatch by design. Run them, one after another, before a commit:

```bash
node plugin/selftest-plugin.mjs --pretty
node .claude/skills/link-qc-0-setup-qa-project-foundation/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/selftest-capacity.mjs --pretty
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/selftest-tc-hash.mjs --pretty
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-manual-run.mjs --pretty
node .claude/skills/link-qc-14-visualize-plan-as-html/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/selftest.mjs --pretty   # fake Azure DevOps and real git in a temp folder — no network
node .claude/skills/link-qc-9-check-spelling-and-grammar-arabic-english/scripts/selftest.mjs --pretty   # the report → CSV script
node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/selftest.mjs --pretty                    # run control: routing, plan check, slices, verdict checks, merge
```

The repository has no build, no type check and no dependencies: `package.json` only holds the
plugin's `build:plugin` / `check:plugin` / `test:plugin` scripts.
