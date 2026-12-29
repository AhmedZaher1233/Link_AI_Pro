# The inventory, the readiness look and the run plan (steps 1, 3b, 4, 5)

`{rc}` = `node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/run-control.mjs`, `{run}` = the run folder.

## 1. Inventory — step 1

1. Find the story: the TC document(s) in the manual test-cases folder (`Testing/qa-manifest.json`
   `paths` first, else the suite defaults), the TEST-DATA beside each, the requirement / spec file,
   `Testing/Test-Strategy/detailed-testing-plan.md`, `Testing/project-learning.md` (the `## Index` row,
   this module's lines, `[type: env]`, `### Run Control Model (skill 4)`), the story's report folder,
   `ADO-BUG-MAP.md`, and `Testing/Test-Execution/US-{id}-{name}/` (earlier runs, the ledger, the cache).
2. One command gives the rest:
   ```text
   node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/run-control.mjs inventory
     --doc main={TEST-CASES md} [--doc risk={an earlier run's risk TEST-CASES md}] [--strategy {detailed-testing-plan.md}]
     [--ledger main={TC-LEDGER md}] [--links {Requirement | Files table}] [--repo {git root}]
     [--reports main={story report folder}]
   ```
   Per document: status, counts, every test case with its markers, tokens, step count, priority,
   `hash`, ledger row and `mayConsume`; the TEST-DATA rows; `nextIds` (the next free TC / E / A / D number); `selection` (when a ledger exists); and
   `storyReport.shape` — `5.2 — never rewritten…` means the merged report cannot be written until the
   tester moves that file: say it in the plan.
3. No TC document → step 3 designs the main set with skill 3L first. A document that is not `APPROVED`
   is still planned: the plan says so and the tester's approval of the plan is recorded as
   `approval: unapproved` for its groups (the document's `Status:` line is not touched).
4. The spec version: compare `Source version` with the file now (one read-only hash command). Changed →
   one warning line in the plan and in the final message. Never a stop.
5. The environment lease: `capacity.mjs lease status --env {E1,…}`. Held by another run → shown in the
   plan (section 7), with its run id.
6. **Specification order and conflicts** — `test-strategy.md` beside the detailed plan, the section titled
   "Specification dependencies and conflicts" (4.2). Find it by its title: in an older strategy 4.2 is
   something else. Keep only the rows whose `Specifications` name this spec or story:
   - `Must be tested first`, and this spec is the one that waits → look for a run report of the other
     spec in the project's report folders. Give its latest run (date, passed / failed), or "no run report found".
     Never say it was tested without a report.
   - `Cannot run in parallel` → name the other spec. The lease protects one environment on this PC only.
   No file, no such section, no matching row → no line in the plan. A row you cannot match to a spec
   with certainty → show it as "may apply". **Information only:** never a question, a wait or a stop,
   and it changes no routing and no group.
7. **The strategy rows of this spec** (a strategy exists):
   ```text
   {rc} strategy --strategy {detailed-testing-plan.md} --doc main={TEST-CASES md} --spec {spec file}
   ```
   `rows` = everything the strategy says about this spec: testing requirements with their expected coverage (1),
   level, approach, owner and status (3), accounts and data (4), journeys (6), effort reductions (7), the run
   sheet (8.1), known gaps (10.1), languages and browsers. The plan answers each one (§3b).
   `notInStrategy` = requirement IDs the strategy does not know: say so in the plan.

## 2. Readiness look — step 3b, while the tester is still here

One Sonnet worker (`worker-briefs.md` §5), read-only, through playwright-cli:
- each account of TEST-DATA logs in once by its method (secret NAMES, or the tester does an attended
  login now) → `proven` · `failed` · `attended only`;
- one look per `[D{n}]` item → `READY` (with its identity) · `MISSING` · `UNKNOWN`, and for a missing
  item the way to create it (helper · endpoint · database · UI journey · none);
- whether one account works in two browsers at the same time (only when the plan would need it);
- one rehearsal of every command form the run will use (playwright-cli, `npx playwright test --list`,
  the scripts), so a missing permission rule shows up now.

An account that is `attended only` cannot run after the tester leaves: its groups are planned, and the
plan lists it under "Before you leave" with the choice — log in the secrets, or accept `NOT_RUN`.
5.2 logs in with variable names from the automation root's `.env`: check that those names exist there
(names only — never read a value) as well as the names in the secrets file.

## 3. `RUN-PLAN-{feature}.md` — the format `check` reads

The sections a person reads come first; the tables of the script come last.

```markdown
# Run Plan — {feature}
**Feature:** {feature}
**Story:** US-{id} — {title}
**Run:** {n}
**Scope:** everything | changed only
**Strategy:** used | not used
**Session model:** {model} — {warning when weaker than skill 13's pinned model}
**Same account in two browsers:** proven | not proven
**Smoke gate:** {the lead's re-runs and the skill 13 smoke group | the lead's re-runs alone | no gate}

## Tasks
{written by `tasks` — the ordered list: # | Task | Skill | Test cases | Starts after}
## Additional test cases
| TC-ID | Title | Requirement | Type | Priority | Found by | Code evidence | Expected result from |
{under it, by `tasks`: the steps of each case, copied from the draft}
## Strategy check
| Strategy row | What it asks for this spec | In this plan | Result |
## Proposed strategy updates
| ID | Section | Row | Column | Now | Proposed | Why (evidence) |

{the sections of §4}

*The tables below are for the script.*

## Groups
| Group | Doc | Skill | Model | Lane | Runs after | TCs | Time limit | Reason |
## Routing
| Doc | TC-ID | Data | Implemented | Automated | Helper | Area changing | Core regression | Special | Consumes | Dev test | Rule | Skill | Group | Reason |
## Not run
| Doc | TC-ID | Why | Needs |
## Data
| Doc | Item | State | Way | Records |
## Journeys
| Journey | Doc | Specs | State | Ready | Run | Group | Reason |
```

- `Doc` is the key you gave `--doc` (`main`, `risk`, …). `Skill` of a group: `13` · `5.1>5.2` · `5.2` ·
  `lead`; of a Routing row also `not-run` · `pending` · `person` · `listed` · `not-selected` · `dev-covered`.
- `## Journeys` only when a journey is offered: `Ready` = `yes` · `after this run` · `no` (from `journeys`),
  `Run` = `ask` until the tester answered, then `yes` / `no`. `Dev test` only when the spec has a form.
- A group with no test cases (UI audit, spelling, code-only) has `—` under `TCs` and its own skill name.
- `Reason` of a group names the input that decided and its evidence (the report line, the changed
  files, the strategy row).
- **Never write the `Tasks` table or the copied steps by hand.** Fill the other tables, then:
  ```text
  {rc} tasks --plan {RUN-PLAN md} --doc main={…} [--add main={run}/additional/TEST-CASES-{feature}.md] --write
  {rc} check --plan {RUN-PLAN md} --doc main={…} [--add main={the same draft}] [--strategy {detailed-testing-plan.md} --spec {spec}]
       [--ledger main={…}] --root {project} --strict
  ```
  `--add` plans the additional cases as if they were already in the document; no file of the tester changes.
  `ok: false` → fix what `problems[]` names, run both again. Never show a refused plan. After the approval,
  tasks 1 and 2 are done first (`execution-and-summary.md` §1); then `check` once more with `--approved` and
  without `--add`: a journey still on `ask` is then refused.
- An empty part is one line, not an empty table: `Additional test cases: none found` ·
  `Strategy: all {n} rows followed, no update proposed` · `strategy: not used`. Put it under the header.

## 3b. The strategy, both ways

**Follow it.** One `Strategy check` row per row of `strategy` (several keys may share a row: `TR-001, TA-001`).
`Result` starts with one of:
- `followed`
- `differs → U-1` (the plan does it better: the update below), or `differs: {reason}` (only in this run)
- `not covered: {reason}`
- `not in this run: {owner, phase or skill}` — another team's row, UAT, a retest

**Improve it.** You see more than the strategy did: the spec in detail, the code, the test cases, the data. When
the plan does something better FOR THE PROJECT, propose it as a `U-{n}` row; a choice that only fits this run stays a
`differs: {reason}`. Read the row as it is now (`Now` is its exact cell text).

| Section | What you may propose |
|---|---|
| 1 | `Priority` · `Expected Coverage` · another cell of a testing requirement; a new row |
| 2 | the rating behind a priority: impact, likelihood, consequence |
| 3 | level, approach, tool, status; a new row |
| 4.1, 4.2 | an account or data item; a new row |
| 5.1 | `Existing test cases`, `Gap`, the TA / E2E links |
| 6 | journey steps, roles, data, `Priority` (used from the next run: its test case is built again and approved first) |
| 8.1 | skill, scope, order; a new row |
| 10.1 | a new gap, or one that is closed |

- **A priority is changed only in section 1 (TR) or 6 (E2E).** The script carries it to 2, 5.1, 3 and 8.1. Rate it
  with skill 1's method (impact × likelihood, then the overrides); when a factor changed, add its section 2 row too.
- A new row: `Row` = `new`, `Column` = `row`, `Now` = `—`, `Proposed` = `Column = value ; Column = value`. The
  script gives the ID.
- `Why` names the code, the spec or the requirement. A bug or a test result is never evidence here (skill 1's rule).
  A lower priority says "lowers"; a Severe consequence never goes below High.
- Scope, spec order, criteria, languages, browsers (`test-strategy.md`): one line in §4.6 as a recommendation for the
  QC lead, never an update.
- No strategy → no check, no updates; you never create one.

## 4. The other sections a person reads

1. **Current situation** — test cases ready now / waiting for data / blocked, as a percentage; coverage
   per priority; what already passed.
2. **Risks found** — new sequences and old-bug patterns; which additional test case covers each, or why none.
   **Form validation** — points covered / partly / not covered / wrong per field; the cases left out, each
   with its developer test, "read, not run" (the tester may put any back); the new cases; the missing
   unit tests to give to the developers.
   **Journeys** — per journey of this spec: `{name}: {n} of {m} steps`, what it still waits for, the
   specs found behind its row; for a complete one the readiness with its reasons, and `existingCases`
   beside it so the same path is not run twice without a reason. Also flows missing from section 6 and
   specs in no journey.
   **Specification order** (only when §1.6 found a row) — one warning line per row, with its `R-` ID:
   `⚠ {other spec} should be tested before this one ({R-ID}: {reason}) — {latest run | no run report found}`.
3. **Groups** — per group: test cases, skill, model, lane, order, data, time limit, and the reason with
   the input that decided it. From run 2: both scopes with their counts.
4. **Test data** — per item: ready · will be created, and how · no known way. This is information: creating test
   data on a test or staging environment needs no approval (`grouping-and-lanes.md` §6).
5. **What I need from you** — data with no known way, the environment's class when no file says it (test ·
   staging · Production; no answer = Production), accounts, secret names, a URL, open questions. Also the one
   extra account that would let groups run in parallel, when a shared account makes them wait.
6. **Not covered** — and the recommendations for the QC lead (§3b).
7. **Before you leave** — the permission rules to allow (each command form of the rehearsal that asked),
   accounts that still need an attended login, who else holds or reserved the environment, each spec
   that must not be tested at the same time as this one, also from another PC (§1.6: its `R-` ID and
   reason), the expected end time when an earlier run recorded one, the one `.gitignore` line for the journey map when
   it is new, and: keep this window open and the PC awake.

## 5. The approval — the one stop

**In the chat, in this order:** the `Tasks` table as it is in the plan · the `Additional test cases` table (without the
steps; give the path of the plan) · the strategy: one line with the counts, then only the rows that are not
`followed`, then the updates table · "What I need from you" · "Before you leave". No groups, lanes, rules or routing
rows in the chat. Then the question.

Ask once (the question tool; plain text when there is none): **Approve and run** · **Change something**
· **Save the plan only**. In the SAME round, one question per complete journey: run it after this spec
passes — **Yes** · **Not now** (`journeys.md` §6). No answer to it = not now.

- *Approve and run* approves the plan, the additional test cases listed in it and the strategy updates listed in
  it. The `Status:` line of the test-case file and of the strategy stays what it is.
- *Change something* → change, `tasks` and `check` again, ask again. An additional case the tester removes leaves the
  table (its number stays unused) and its entry in `RISK-SCENARIOS` reads `removed by the tester {date}`: it is not
  proposed again. A removed update leaves its table; its strategy row then reads `differs: {reason}`.
- *Save the plan only* → stop; nothing ran, no test-case or strategy file changed. The next run uses the draft again
  when the spec and the code behind it did not change. `--resume` does not apply (no status file).
- No answer is never an approval.
