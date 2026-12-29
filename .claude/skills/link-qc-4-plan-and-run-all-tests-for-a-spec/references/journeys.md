# Project journeys — the specs working together (step 3c, and `--journeys`)

Loaded at step 3c, and by `--journeys map|iteration|project`. A journey is one path through several
specs: created in spec 1, approved in spec 2, closed in spec 3. Its test case grows with every spec and
runs only when it is complete. `{rc}` = `node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/run-control.mjs`.

## 1. The list is the strategy's

`Testing/Test-Strategy/detailed-testing-plan.md` section 6 holds one row per journey (`E2E-{nnn}`):
roles in order, main steps, requirement IDs, priority, status. You never make a second list,
and you change a row only as an approved update of the run plan (`run-plan.md` §3b) — it counts from the next run.
- A journey needs every spec that holds one of its requirement IDs. An ID found in no spec → "spec not
  here yet", the journey keeps growing. Show the specs found behind each row: a wrong ID in the row
  makes a journey look complete too early, or never.
- `Needs Clarification` → never offered; the plan names the `Q-` ID and quotes its question from
  `questions-and-assumptions.md` beside the detailed plan (an older strategy: `test-strategy.md` section
  4.4). Not found there → the ID and "question text not found"; never guess it.
- A flow you see in the specs that section 6 does not have → a proposed update (a new row in section 6). Not when section 10.1 left it out on purpose.
- **No strategy file, or no rows in section 6:** say so and recommend skill 1. The tester wants journeys
  anyway → propose a list from skill 2's *Journeys* table and the specs, in the same table shape, and
  save it as `Testing/Journeys/definitions.md` only after the plan's approval. It is ignored as soon as
  section 6 has rows.

## 2. Files

| File | Written by | In git |
|---|---|---|
| `Testing/Journeys/specs/US-{id}-{name}.md` | the run of that spec (step 3c) — the steps this spec adds | yes; one spec, one file, so testers never meet in it |
| `Testing/Journeys/iterations/{name}.md` | the script, once the tester confirmed the list | yes |
| `Testing/Journeys/JOURNEY-MAP.md` — the general file | the script, rebuilt at every run | **no** (one `.gitignore` line) |
| `{manual test-cases folder}/JOURNEY-E2E-{nnn}-{name}/TEST-CASES-….md` + `TEST-DATA-….md` | the script, only for a complete journey | yes |
| `Testing/Journeys/run-{n}/` — plan, status, groups, `JOURNEY-SUMMARY.md` | an iteration or project run | yes |

Nobody edits the map or a journey's TEST-CASES by hand: the steps live in the spec files, and the
document names the hash it was built from. A git conflict is possible only in that built document (two
people updated one finished journey): keep either side, run `--journeys map`; the script sees the other
hash, builds it again from the merged spec files and it needs a new approval.

## 3. The spec's own file — the format `journeys` reads

```markdown
# Journey steps — US-2 Approve a request
**Story:** US-2 — Approve a request
**Spec:** docs/specs/approve.md — sha256 {first 12 characters}
**Requirement IDs:** REQ-20
**TC document:** {the story's TEST-CASES path}
**Ledger:** {the story's TC-LEDGER path}
**Reports:** {the story's report folder}
**Implemented:** yes | partly | no
**Base URL:** {from TEST-DATA E1, or —}
**Locale:** en

## Accounts
| Role | Username | Note |
|---|---|---|

## Data
| ID | Data item | Must look like | Best way to get it |
|---|---|---|---|

## E2E-001 · step 2
**Main step:** {the main step of the row, word for word}
**Role:** {a role of the row}
**Requirement IDs:** REQ-20
**Precondition:** {only what must be true before the JOURNEY starts, else — ; never the result of an earlier step}
**Checkpoint:** {what proves the hand-over: the next role sees the item, with the right state and data}
**Reuses:** {TC ids of the story's document whose steps were taken, or —}
**Steps:**
1. {action — confirm what shows}
```

- `step {n}` is the position of the main step in the row. One spec can fill several steps and journeys.
- Tokens: `[E1]` the base URL · `[A{n}]` the n-th **different** role of the row (Requester → Approver →
  Requester: A1, A2) · `[D{n}{k}]` the k-th data row of step n (`D21` = step 2, item 1). The item a
  journey carries is named in words ("the new request of the Requester") — never by a token and never by a step
  number: the numbers change when the steps are joined.
- Each role has its own browser session, open until the end: no sign-out step at a change of role.
- Every test step is one numbered line. No password, ever.
- The strategy row, the spec hash and these files decide the state:
  `growing` → `complete` → `approved` → `automated`; `needs update` when the spec or the row's step changed.

## 4. Step 3c — in a normal run of one spec

`--no-journeys` skips this step: the plan says "journeys: skipped by the tester".

1. Read what this spec has to do:
   ```text
   {rc} journeys --root {project} --strategy {detailed-testing-plan.md} --specs {spec folder}
     --spec {this spec} --story US-{id} --tc {TEST-CASES}
   ```
   `current.journeys[]` gives per journey: the requirement IDs this spec holds, `openSteps`, the specs it
   still waits for, `lastSpec`, and `existingCases` — cases 3L already designed for the same path.
   Nothing there → the plan says "this spec is in no journey" and step 3c ends.
2. **Write the steps** — the step 3 worker, or you when none runs (`worker-briefs.md` §2b): ONLY this spec's
   file, for the main steps this spec serves. A journey whose steps are `written` and unchanged is not touched.
3. Run the command again with `--gitignore --draft {run}/journeys --write`: it rebuilds the map, and for a complete journey the
   test-case document. An approved document is never overwritten: the new version goes to
   `{run}/journeys/` until the tester says yes.
4. `offer[]` holds the journeys to ask about. Give each its own `--doc` key in the plan (`e2e-001=…`), its
   own ledger and story report (`ledger` and `reports` of the payload), and a row in `## Journeys`.
   `newerOnMain` not empty → one warning line: the last fetched main branch has newer journey files. Never
   pull by yourself.

## 5. Ready? The script decides, twice

Before the plan is shown (add `--plan {RUN-PLAN} --live main={TEST-CASES} --env-class {class}`: a case
planned in this run gives `after this run`), and again just before the journey starts (`--status
{RUN-STATUS}` instead of `--plan`).

| Check | Not met |
|---|---|
| every main step and requirement ID is written | not offered |
| no spec and no row step changed since | `needs update` first |
| every story is implemented | not offered |
| the positive cases of each step's requirements passed in their last real run | `NOT_RUN — waits for {TC}` |
| accounts, data and base URL known; environment test or staging | "What I need from you" |

A failed negative case is a warning, not a block. A story tested by hand counts through its reports. A
positive case left out because a developer test covers it is a warning too: nothing ran.

## 6. The question — in the same question round as the approval

"{Journey} is complete with this spec: {steps, roles}. **Run it after this spec passes?**" — Yes ·
Not now. No answer = no. Write the answer in the `Run` column (`ask` → `yes` / `no`), then:
- `yes` → `{rc} journeys … --promote E2E-001 --write` (the document becomes `APPROVED`) and
  `{rc} check … --root {project} --approved` before the first group starts.
- `no` → remove its group and its Routing row, keep the `## Journeys` row, `tasks` and `check` again. It is offered again next time.

## 7. Running it

- First run `5.1>5.2` (rule 10: a journey is core regression). Unchanged later → `lead`: the automated test
  is re-run with no worker (rule 5). A `[HUMAN]` step → skill 13, listed as not automatable.
- **After every other group** of the run (`check`: `journey-too-early`); two journeys one after the other; only
  a case that may stop the application runs later. Never a smoke case, so it never moves the smoke gate.
- Second readiness check says `no` → the group is not started: its case is `NOT_RUN — {the first
  blocker}`. A passed smoke gate alone is not enough.
- A failed step belongs to the story named in the document's `## Journey Steps` table; the bug entry
  says `failed at step {n}`; without it the script goes by the bug's requirement ID. The steps after it were not reached: say so, never report them as failed.
- 5.1 corrected wording and the plan allowed the merge-back → `{rc} journeys … --back {the group's
  TEST-CASES} --write`: the corrections go into the spec files and the document stays approved. The
  merge-back copy of `execution-and-summary.md` §9 is not used for a journey.
- After the merge, one more `{rc} journeys … --write`: the map shows the new result.

## 8. `--journeys map | iteration | project`

No code analysis and no risk cases; the lead's steps 4 to 7 on journey documents only, in
`Testing/Journeys/run-{n}/`.
- `map` — build the map, print it in short, end. No question, no browser.
- `iteration` — `{rc} journeys … --scope iteration` returns `iteration.proposed` (the stories in no earlier iteration).
  The tester corrects and names it in the plan; then `--iteration {name} --stories US-1,US-2 --write`
  saves the list. The journeys that touch one of these stories run.
- `project` — `--scope project`: every complete journey.

`--run` of `merge` is the last run in the journey's ledger plus 1. The other journeys are listed with their reason. At the end `--summary {run}/JOURNEY-SUMMARY.md --write`: passed / failed /
not run, bugs per story, specs in no journey, and one line `ready` or `not ready — why`. It is
information for the tester and the QC lead, never a release decision.
