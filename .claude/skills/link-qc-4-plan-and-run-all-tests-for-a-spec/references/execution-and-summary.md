# Execution and summary (steps 6 and 7)

Loaded when the plan is approved. `{rc}` = `node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/run-control.mjs`,
`{cap}` = `node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs`,
`{run}` = `Testing/Test-Execution/US-{id}-{name}/run-{n}`.

## 1. Right after the approval — while the tester is still here

1. **Task "Add additional test cases"** (when the plan has it):
   ```text
   {rc} add-tcs --tc {TEST-CASES} --draft {run}/additional/TEST-CASES-{feature}.md --plan {plan} --run {n} --root {project} --write
   ```
   It adds the cases and their data rows, keeps the `Status:` line and every old case by bytes, and refreshes an
   existing spec-folder copy. `ok: false` → nothing was written: tell the tester now, give the cases free numbers,
   `tasks` and `check` again. `warnings` go into the summary.
   **Task "Update the detailed testing plan"** (when the plan has it):
   `{rc} strategy --apply --strategy {detailed-testing-plan.md} --plan {plan} --doc main={…} --run {n} --write`.
   It writes only the approved cells and rows. An Approved strategy keeps its status and gets one version row in
   `test-strategy.md`; a Draft gets none. A `refused` update (somebody changed the cell) is reported, the others are
   written and the run goes on.
   Journeys with a yes → `journeys --promote` (`journeys.md` §6). Then `check --approved`, without `--add`.
2. `{rc} status --file {run}/RUN-STATUS-{feature}.md --init --plan {plan} --doc key={TEST-CASES} … --write`.
3. **The lease, without waiting:** `{cap} lease acquire --env {E1,…} --test-data {TEST-DATA} --run-file
   {run}/RUN-STATUS-{feature}.md --wait 0`. Held by another run → say it NOW, with the holder's run id,
   and offer: wait up to 10 minutes, or stop. This is the only wait a run may have, and only by the
   tester's choice.
4. **The first login of every account** the readiness look did not prove in this session (one worker,
   brief §5). A failed login → said now; that account's groups will be `NOT_RUN`.
5. Slices and answers for every group (§2), then start lane C (brief §3).
6. Print exactly one line: `You can leave now — expected end about {time}` (the time only when an
   earlier run of this story recorded its wall time), and under it the permission rules that must
   stay allowed. From here on you ask nothing.

An environment that does not answer at step 3 or 4 is the second of the two stops: release the lease,
write the summary, end.

## 2. Slices and answers — one folder per group

```text
{rc} slice --tc {TEST-CASES} --data {TEST-DATA} --ids {the group's TCs} --out {run}/group-{G} --write
{rc} answers --out {run}/group-{G}/ANSWERS.md --set … --write          (keys: answers-file.md)
```
`slice` must answer `byteEqual: true`; anything else → that group is `failed`, its test cases
`NOT_RUN — slice refused`, the run continues. A `lead` group gets no slice and no answers.

## 3. Starting a group — worker + timer

For each group whose `Runs after` groups are `done` and whose lane is free:
1. `{rc} status … --group {G} --state running --folder {run}/group-{G} --write`
2. **Reuse a worker that finished less than 4 minutes ago.** When it ended normally, has the plan's
   model and already followed this group's skill, it gets the group through the message tool (brief
   §4b): it keeps what it read, so the group costs only its own test cases. Later than that its cache
   is gone and it reads everything again at full price — then start a new worker, as when there is no
   such worker (Agent tool, background; brief §4; the plan's model). So give it the next group at
   once, before other bookkeeping. A worker above about 300,000 tokens is not reused.
3. Start its timer as a background command:
   `{rc} timer --group {G} --limit-ms {the plan's time limit} --done-file {run}/group-{G}/DONE`
   It ends when the worker created `DONE` or the limit passed. `action: start the next timer…` (a limit
   above 2 hours) → start it again with the remaining time.

**The tester sees the tasks move.** After every finished task run
`{rc} tasks --plan {plan} --doc main={…} --status {run}/RUN-STATUS-{feature}.md` and print the new line of `progress`
(`Task 5 of 10 done: 13 run-manual-tests — 5 passed, 1 failed`), nothing else.

**You are woken by two things only:** a worker's finish notice, and a timer that ended.
- Worker finished → `{rc} status … --group {G} --state done --root {project} --duration-ms {n} --write`.
  The script reads the group's results from its folder into the status — you never type them; that is
  what the smoke gate and `--resume` stand on. `warnings` holds `group-folder-without-results` → the
  folder or the root is wrong: correct it before you go on. The time is your own clock, from
  `Started` to the notice. Tokens come from the notice's usage block, which can arrive a moment after
  the report: go on, add them with `--group {G} --tokens {n}` (no `--state`) when they come. Never
  there → leave them out, the summary says "tokens not available". A reused worker's tokens are its
  TOTAL so far: record the difference to its last notice.
- Timer ended with `finished: false` → stop that worker with the stop tool, close its browsers
  (`playwright-cli list`, then `playwright-cli -s={name} close` for each session whose name ends with
  the group's `session_tag` — never `close-all` / `kill-all`), release their holds
  (`{cap} hold release --run-file … --session {name}`), then
  `--state "stopped — time limit" --root {project}`. What it already reported is kept; its unfinished test cases are `NOT_RUN — group time limit reached`;
  `--resume` picks them up. Never wait longer, never start the same group again in this run.
- A worker that ends with an error and no report → `--state failed --note {one line}`.

## 4. Order

1. **Lane C** — data, no question asked. `{rc} status … --data-state "done: {items}" --write` when it returned
   (`partly done: …` when an item failed). Each returned item goes into the answers file of the groups that use it
   (`data_D{n}: READY — {identity}`) BEFORE those groups start. Not prepared → `MISSING`; the group
   still runs and skips those test cases itself.
2. **Your own re-runs of automated smoke** (§5) and the **skill 13 smoke group**, at the same time.
   5.1 of lane A may start now too (it writes no script).
3. **The smoke gate** (§6).
4. Everything else, by lane: Critical first, then the longest group. 5.2 script writing starts only
   after the gate allowed it. One automation writer at a time.
5. **Your re-check of the automated FAILs** (§7) — as soon as the last automation group is done.
6. **Journeys**, one at a time — first the second readiness check (`journeys.md` §5, `--status` with
   `--live {doc key}={TEST-CASES}`). `ready: no` → do not start it: `--state done --note "{first blocker}"`, its
   case with `--result {TC}=NOT_RUN`. Then slices and answers as for any group.
7. The group that may stop the application, last and alone. After it nothing else can be tested.

**Machine limit.** Skill 13's browsers take their own holds. You count the rest: before starting a 5.1
or 5.2 worker read `{cap} status`, and give 5.2 `--max-workers {free slots − running 5.1 browsers}`
(at least 1; no free slot → the group waits for the next finish notice).

**Adapting.** After each group, an area with a new Critical / High bug moves its remaining groups
forward. Order only: never a group, test case or data item the plan did not hold.

## 5. Your own re-runs (group skill `lead`)

A `lead` group is an unchanged automated test: no worker. In the automation root run
```text
PLAYWRIGHT_JSON_OUTPUT_FILE={run}/group-{G}/rerun-{k}.json npx playwright test {spec files} --grep "{TC ids}" --reporter=line,json --global-timeout={ms}
```
(as a background command when the group is long), then mark the group `done`. The variable in front
is what puts the result file into the group folder; the readiness look rehearsed this exact form. `verify` reads the
result files: a test with a passed entry is PASS, a failed entry FAIL, no entry `INCOMPLETE`. You
never open a test, change it or judge it by reading output: a failed re-run is classified by a worker
only when the gate asks (§6), otherwise it is re-run once (§7) and reported.

## 6. The smoke gate

`{rc} status --file …` returns `smokeGate` over the smoke cases that have a verdict from your re-runs
and the skill 13 smoke group:

| `verdict` | You do |
|---|---|
| `passed` | start the remaining lanes; 5.2 may write scripts |
| `no gate` | the same — nothing had a verdict; the summary says "no gate" |
| `classify first` | one worker (brief §6) classifies the failed re-runs; record with `--result TC=FAIL:{class}`; read the gate again |
| `stopped` | `--run-state "stopped — smoke gate"`; stop the running workers as in §3; go to §8 with what exists. No new group starts |

Smoke cases whose test is still to be written (`smokeOutsideGate`) are not part of this gate; 5.2
applies its own when it runs them.

## 7. Verdict checks and the FAIL re-check

`{rc} verify --status … --plan … --key {doc} --tc {source TEST-CASES} --root {project}`, once per
document: once when the last automation group is done — before a group that may stop the application —
for the re-checks, and once after the last group:
- `verdictChanges` — a PASS without evidence already reads `INCOMPLETE`. Accept it; never restore it.
- `rechecks` — each FAIL with its state:

| State | Meaning | You do |
|---|---|---|
| `reproduced` / `intermittent` | the skill 13 worker re-checked it itself (`recheck_failures: yes`) | nothing |
| `pending`, skill `13` | not re-checked yet | **one** re-check group for ALL of them (brief §6), then pass each answer as `--recheck TC-003=reproduced` / `=not-reproduced` |
| `pending`, skill `5.2` / `lead` | an automated FAIL | re-run those tests yourself once, in ONE command (as §5, file `{run}/recheck/recheck-1.json`); passed now → `=not-reproduced` |
| `not re-checked — data consumed` | a `modifies` / `deletes` case: the record it needs is no longer in its first state (`read-only` and `creates` cases can always run again) | nothing — reported as seen once |

A FAIL that stopped the application is not re-checked: nobody can start it again. Say so in the
summary; the bug stands on its evidence.

Lane C can prepare a consumed item again the same way → do it once, name those test cases in
`--repreparable`, and they become `pending`. A re-check never starts one worker per test case.
`needsConfirmation` rows (a failed `derived` case) are reported, never filed as bugs.

## 8. Merge, render, ledger

```text
{rc} merge --status … --plan … --key {doc} --tc {source TEST-CASES} --root {project} --automation-root {dir}
     --reports {story report folder} --ledger {story execution folder}/TC-LEDGER-{feature}.md --run {n}
     --commit {git rev-parse HEAD} --environment "{name}" [--recheck …] [--repreparable …] --write
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/render-run-report.mjs --report {merged report} --bugs {bug report} --runs {folder}/.runs --write --strict
```
- First without `--write`: `ok: false` → read `problems`. `story-report-in-5.2-shape` → the merged
  report is NOT written; the summary says so and names the file the tester must move. Every other
  problem: fix its cause once, else report it — never edit the merged files by hand.
- Renderer exit 0 = delivered. 1 (MISMATCH) → the page is not delivered: the summary gives the
  mismatches and the markdown report stands. 2 / 3 → say so.
- One merge per document (the story's, an older risk document's, then each journey's, into its own report folder).
- `devCovered` lists the cases a developer test covers: `NOT_RUN` with the test's name, never in the pass rate.
- `merge` wrote the ledger: only test cases really executed in this run moved.
- The lease: `{cap} lease release --env {…} --run-file {run}/RUN-STATUS-{feature}.md` — here, and on
  every early end.

## 9. Learning file, copies, the summary

- **Learning file, once:** read every `group-*/LEARNING-NOTES.md` and `LEARNING-NOTES-analysis.md`, drop repeats and anything
  unconfirmed, append the rest under `### Run Control Model (skill 4)` with the run number. Also there:
  the proven login method per account, the way each data item was prepared, the measured time per
  step, and the tester's plan answers. Never a secret, never a guess.
- **5.1's wording fixes:** only when the plan allowed the merge-back, copy the changed test-case blocks
  from the slices into the source document (`Status` → `PENDING HUMAN REVIEW` if it was approved, as
  5.1's own rule says — this is the only step that changes a status, so the plan says it beside the choice) and refresh an existing spec-folder copy whose marker names that document.
  Not allowed → the summary lists the fixes and where they are.
- **`{run}/EXECUTION-SUMMARY-{feature}.md`** starts with the task list, State and Result included:
  `{rc} tasks --plan {plan} --doc main={…} --status {status} [--strategy {detailed-testing-plan.md}] --into {summary} --write` (after
  `--run-state finished`). Then: state of the run (finished · stopped — why) · the report
  paths · passed / executed and executed / total, the not-run count with reasons · bugs new / known /
  resolved, "needs confirmation", intermittent · bugs found by the original cases and by the additional
  cases · test cases added to the file, strategy updates written and refused · test data created (identity, kept) · every `Unattended defaults applied` line per group · what needs a person · per group: skill,
  model, test cases, wall time, tokens, tokens per test case (from `merge`'s `cost`) · total wall time
  against the sum of the groups' times · what was not covered.
  Form validation, when the spec has a form: cases left out with their developer test ("read, not run") and the
  missing unit tests for the developers. Journeys: state, result, the story of each failed step, and which
  one is next. An iteration or project run writes `JOURNEY-SUMMARY.md` instead (`journeys.md` §8).
- `{rc} status … --run-state finished --write`, then the final message (SKILL.md).

## 10. `--resume`

`{rc} status --file {the last run's RUN-STATUS}` → `unfinished`. Nothing unfinished → say so and end.
Otherwise: a new run folder `run-{n+1}`, a plan holding ONLY the unfinished test cases (same routing
rows, new groups; no additional cases and no updates — they are already written), `tasks`, `check`, and — because the scope is inside what was approved — no new approval when
the earlier plan was approved and no account or environment was added; else step 5 again.
Finished test cases keep their result: `merge` of the new run writes the next phase and the ledger
keeps each test case's last real execution.
