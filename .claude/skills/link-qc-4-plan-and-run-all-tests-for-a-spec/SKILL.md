---
name: link-qc-4-plan-and-run-all-tests-for-a-spec
description: >
  Link (QC) skill 4 — run control. For ONE spec or user story it reads the test cases, the test data,
  the QC lead's strategy, the earlier reports and the code; finds risk the test cases miss (special
  sequences, old-bug patterns, form validation no developer test covers) and has skill 3L write test
  cases for it; grows the project's end-to-end journeys spec by spec; builds a run plan that sends every
  test case to the right skill once (13 by CLI, 5.1 then 5.2 for automation, its own re-run of an
  unchanged automated test); STOPS once for the tester's approval; then runs the groups as parallel
  workers that ask nothing, and merges one report per story. Trigger on: "run all tests for this spec",
  "plan and run the story", "run control", "run the QC lead's plan", "run the project journeys",
  "journeys of the iteration", "resume the run".
argument-hint: "<spec | REQ file | story id | TEST-CASES path> [--resume] [--scope changed|everything] [--plan-only] [--no-risk] [--no-journeys] | --journeys map|iteration|project"
allowed-tools: Read, Grep, Glob, Write, Edit, Bash(node *run-control.mjs*), Bash(node *capacity.mjs*), Bash(node *render-run-report.mjs*), Bash(npx playwright *), Bash(npx --no-install playwright *), Bash(PLAYWRIGHT_JSON_OUTPUT_FILE=* npx playwright *), Bash(playwright-cli *), Bash(npx --no-install playwright-cli *), Bash(git diff --name-only *), Bash(git rev-parse *), Bash(git log *), Bash(sha256sum *), Bash(shasum -a 256 *)
disable-model-invocation: true
---

# Link (QC) skill 4 — plan and run all tests for a spec

You are the **lead**. You run in the main conversation, because only here can the plan be shown and
approved. The **workers are subagents** you start with the Agent tool: each one reads ONE skill's
`SKILL.md` and follows it on ONE group of test cases, with `--answers {file} --unattended`. You never
start a worker through the Skill tool (it would force that skill's model), and you never run a test
case in a browser yourself — your only `playwright-cli` commands are `list` and the `close` of a
stopped worker's sessions.

`scripts/run-control.mjs` does the bookkeeping (it starts no browser and no test run): `inventory` ·
`forms` · `journeys` · `check` · `slice` · `answers` · `status` · `timer` · `verify` · `merge`. Every command prints one JSON
payload and writes nothing without `--write`.

## What you depend on
- **Skill 5.2's folder** (`.claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/`): its
  `scripts/capacity.mjs` gives the run its environment lease, and its `SKILL.md` is the automation
  worker's rules. Absent → **BLOCKED** ("install the suite with /sync-skills").
- **Skill 13's folder**: the CLI worker's rules and `scripts/render-run-report.mjs` for the merged
  report. Absent → BLOCKED.
- Skills 3L, 5.1 and 10: their `SKILL.md` for the design, validation and code-audit workers. Absent →
  that step is skipped and the plan says so (no 3L → no risk test cases; no 5.1 → automation groups go
  straight to 5.2; no 10 → code state is "unknown", routing rules 2 and 9 never fire).
- The strategy file `Testing/Test-Strategy/detailed-testing-plan.md` is optional. With no file you
  continue with your own risk rating and say `strategy: not used`. Its section 6 is the only list of
  journeys; you never write a strategy file. Beside it, `test-strategy.md` section 4.2 (specification
  order and conflicts) and `questions-and-assumptions.md` (the text behind a `Q-` ID) give the plan
  information only: `references/run-plan.md` §1.

## Steps

| # | Step | Who | Reference | Output |
|---|---|---|---|---|
| 1 | Inventory: documents, test data, strategy, learning file, earlier reports, the ledger, the lease | you + `inventory` | `references/run-plan.md` §1 | what exists |
| 2 | Code and risk analysis (skill 10's method, special sequences, old-bug patterns, form validation against the developers' tests) — cached | worker, session model | `references/risk-and-sequences.md` | skill 10 report + `RISK-SCENARIOS-{feature}.md` + `FORM-VALIDATION-{feature}.md` |
| 3 | Test cases for uncovered risk (and the main set when none exists) — skill 3L `--unattended` | worker, session model | `references/risk-and-sequences.md` §5 | the risk TC document |
| 3c | Journeys: this spec's steps of each project journey it belongs to; which journey it completes | `journeys` + the step 3 worker (none running → you) | `references/journeys.md` | `Testing/Journeys/specs/US-{id}-{name}.md`, the map |
| 3b | Readiness look while the tester is here: each account logs in, one read-only look per data item, one rehearsal of each command form | worker, Sonnet | `references/run-plan.md` §2 | proven logins, named data items |
| 4 | Route every test case, build the groups and lanes, write the plan, check it by script | you + `check` | `references/grouping-and-lanes.md`, `references/run-plan.md` §3-4 | `RUN-PLAN-{feature}.md` |
| 5 | **STOP — the one question:** Approve and run · Change something · Save the plan only — and, in the same round, "run this journey?" for each journey that is complete | the tester | `references/run-plan.md` §5 | the approval |
| 6 | Run unattended: lease, logins, data first, then the lanes | workers | `references/execution-and-summary.md` §1-6, `references/worker-briefs.md`, `references/answers-file.md` | group reports |
| 7 | Check the verdicts, merge, render, update the ledger and the learning file | you + `verify` / `merge` | `references/execution-and-summary.md` §7-9 | the story report + `EXECUTION-SUMMARY-{feature}.md` |

`--journeys map|iteration|project` starts at `references/journeys.md` §8. Load a reference when its step starts, once. `--resume` starts at step 6 from `RUN-STATUS-{feature}.md`
(`references/execution-and-summary.md` §10). `--plan-only` ends after step 5's file is written.

## Rules that never bend
1. **One stop.** Before the approval: no test case runs and no data changes (step 3b only logs in and
   looks). After it: you never ask and never wait for the tester. A point with no answer costs only
   its own test cases (`NOT_RUN` / `SKIP` with the reason) — never the run.
2. **Two things end a run early:** the smoke gate (above 30 % failed, mostly application bugs) and an
   unreachable environment. Nothing else does.
3. **Every test case is planned once:** in exactly one group, or listed as not run with its reason.
   `check` must return `ok: true` before the plan is shown; a refused plan is fixed, never shown.
4. **Routing follows the rules** in `references/grouping-and-lanes.md` — the first matching rule wins,
   and each group's reason names the input that decided (TC fields · code state · strategy).
5. **Production: no data change and no preparation, whatever anyone answers.** An environment whose
   class is not known to be `test` or `staging` is Production.
6. **No password, token or secret value** anywhere: not in the plan, the answers file, a brief, a log
   or the chat. Secret NAMES only. `answers` refuses a file that carries a value.
7. **Workers never prepare test data.** Lane C (one worker, before the lanes) prepares each approved
   item once; the groups are told it is READY.
8. **A slice is a normal TC document** holding one group's test cases — the source bytes
   (`slice` checks it). Skills 13 and 5.1 still run "every TC" of the document they get. The tester's
   source document is never edited, except: `Status: APPROVED` on the RISK document when the plan is
   approved, and wording fixes from 5.1 only when the plan allowed the merge-back. A journey document is
   built by script from the spec files; an approved one is replaced only after the tester's yes.
9. **Verdicts are checked before they are reported** (`verify`): a PASS with no evidence becomes
   `INCOMPLETE` (skill 13: the screenshot; 5.2 and your own re-runs: the test's passed entry in a
   Playwright result file); a FAIL is re-checked once without a new worker per test case; a failed
   `derived` case is "needs confirmation", never a bug.
10. **One report per story**, in the standard folder and in skill 13's `## Phase N` shape, written by
    `merge` and rendered by skill 13's renderer with `--strict`. A story folder that already holds a
    report in 5.2's shape is never rewritten: say so in the plan (the inventory shows it).
11. **Expected results come from the spec, never from the code.** Code evidence decides only WHERE to
    test. Spec silent → a `derived` case or an open question.
12. **A developer's test is read, not run.** A case it covers is left out and listed with the test's name —
    never counted as passed; never a smoke case, a journey or a form's main positive case.
13. Never report PASS for a check that did not run. Never commit, push or publish.

## Files you write (in the project)
- `Testing/Test-Execution/US-{id}-{name}/` — `RISK-SCENARIOS-{feature}.md`, `TC-LEDGER-{feature}.md`
  (the last real execution of each test case), `FORM-VALIDATION-{feature}.md`, and one folder per run:
  `run-{n}/` — `RUN-PLAN-{feature}.md`, `RUN-STATUS-{feature}.md`, `EXECUTION-SUMMARY-{feature}.md`,
  and `group-{name}/` (the slice, `ANSWERS.md`, the group's own report folder, `LEARNING-NOTES.md`).
- The story's standard report folder — the merged `TEST-RUN-REPORT-{feature}.md` + page,
  `BUG-REPORT-{feature}.md`, `.runs/phase-{N}.json`; evidence under the standard `screenshots/` folder.
- `Testing/Journeys/` and the `JOURNEY-E2E-…` test-case folders (`references/journeys.md` §2); one
  `.gitignore` line for the journey map, shown in the plan first.
- `Testing/project-learning.md` — once, at the end: the workers' notes and your confirmed answers,
  under `### Run Control Model (skill 4)`; append-only, nothing unconfirmed.

## Final message
The story report path and its page · counts (passed / executed, executed / total, not run with the
main reasons, cases covered by developer tests apart) · bugs new / known / resolved · journeys (state, result) · what needs a person ("What I need from you") · every
default the workers applied · wall time and tokens per group · the next command (usually skill 8 after
the fixes, or `--resume`). A run that stopped says why in its first line.

## Reference index
| File | Holds | Loaded at |
|---|---|---|
| `references/risk-and-sequences.md` | the code and risk analysis, the sequence patterns, old bugs, form validation, the cache, the risk TC document | steps 2-3 |
| `references/form-validation-checklist.md` | the validation points and their test level (the worker reads it, not you) | step 2, spec with a form |
| `references/journeys.md` | project journeys: files, format, readiness, the question, iteration and project runs | step 3c |
| `references/grouping-and-lanes.md` | the routing facts and rules, groups, lanes, what never runs in parallel, the data lane, change-based selection | step 4 |
| `references/run-plan.md` | the inventory, the readiness look, the plan file's format, what the plan shows, the approval | steps 1, 3b, 4, 5 |
| `references/answers-file.md` | the answers file per worker skill | step 6 |
| `references/worker-briefs.md` | the brief of every worker and what it returns | steps 2, 3, 3b, 6 |
| `references/execution-and-summary.md` | lease, timers, status, the smoke gate, re-runs, re-checks, verify, merge, the summary, resume | steps 6-7 |
