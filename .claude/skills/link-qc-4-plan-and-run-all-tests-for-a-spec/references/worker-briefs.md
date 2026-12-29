# Worker briefs — what each subagent is told and what it returns

Every worker is started with the Agent tool, in the background, and gets a brief that stands on its
own: it has none of your context. The common part comes first, then the part of its kind.

## 0. The common part — in every brief

```text
You are one worker of a run-control lead. Do exactly this task and return.
Project root: {absolute path}. Work only inside it.
Read {skill folder}/SKILL.md and follow it to the end, with the arguments: {arguments}.
Load its references as it tells you. Do not use the Skill tool.
You are unattended: never ask a question and never wait for a person. The skill's unattended rules
say what to do at every point where it would ask.
A command that runs longer than about 3 minutes is moved to the background by the harness: WAIT for
it — never start it a second time.
Never print, log or write a password, token or secret value. Never read a secrets file or a .env value.
Write no file outside your group folder {group folder}, except what the skill itself writes.
When you are finished, create the empty file {group folder}/DONE as your last action.
Return ONLY: the report path · counts per status · bug ids · one line per test case that is not PASS
(id, status, reason) · the skill's last line "Unattended defaults applied: …". No log, no narration.
```

`{skill folder}` is the folder of that skill beside this one — the same parent folder as this skill, given as an absolute path. Model: the plan's
`Model` for the group (`sonnet`, or leave it out for the session model).

## 1. Code and risk analysis (step 2) — session model
Arguments: the requirement / spec path. Skill: 10's `SKILL.md`, then `references/risk-and-sequences.md`
of this skill (give its path). Extra lines: "Skill 10 says ask and wait when something is missing: you
do not — write every open point under Unverified. Do not write `Testing/project-learning.md`: put your
notes in {run folder}/LEARNING-NOTES-analysis.md. Also write `RISK-SCENARIOS-{feature}.md` in {story
execution folder} and the table `Requirement | Files`. The spec has a form: also write
`FORM-VALIDATION-{feature}.md` there, as §6 says — read `form-validation-checklist.md` and the unit and
integration tests, never run one — and run the `forms` command until it answers `ok: true`. Change no
source file and no test." Returns: the paths, counts per rating, the counts of `forms`, the open points.

## 2. Additional test cases (step 3) — session model
Skill: 3L's `SKILL.md`. Arguments: `{the kept scenarios file} --unattended`. Extra lines: "The output
folder is {run}/additional and the feature name is `{feature}`. The story already has test cases in {TEST-CASES path} and
data in {TEST-DATA path}: read them, do not change them. Number the new cases from {nextIds.tc}. An account, data item
or environment row that is there keeps its ID and its name; a new one starts at {nextIds.account} / {nextIds.data} /
{nextIds.env}. In the coverage tables use the story's own AC and REQ-ID names. Design only what the scenarios name — no case
the story already has, no smoke case. Expected results come from the spec {path} only." Returns: the two file paths, the count, the `derived` cases, the open questions, 3L's
defaults line — or `BLOCKED — approved document, not overwritten`.

The input also holds the `newCases` of `forms`: "one data-driven case per field, one row per point". When 3L
designs the MAIN set and the strategy has section 6 journeys, add: "Do not design the journeys of section 6
that need another story: they have their own files."

## 2b. Journey steps (step 3c) — no worker of its own
The file is 2 to 6 short steps, and a new worker costs about 92,000 tokens for it (measured). So the worker
of §2 gets this with its own task, or by the message tool right after it. No such worker in this run → you write the
file yourself by the same text. It needs `journeys.md` §3 and skill 3L's rules for a step (one action,
one visible result, plain names). "Write ONLY {this spec's journey file}. Main steps to write: {the ones of
`openSteps` this spec's requirements describe — you choose them: journey, roles in order, step number, exact text, role,
requirement IDs; every requirement ID of `requirementIds` must land in one of them}. Expected results come from the spec {path};
names of screens and buttons from the story's test cases {path}. {`existingCases`: take their steps and
name them under Reuses}. Start at the point where the step before ends ({its checkpoint}); end with a
checkpoint the NEXT role can see. 2 to 6 test steps per main step. Copy accounts and data from {TEST-DATA}.
Something the spec does not say → no step for it: report it." Returns: the path, one line per main step, the open points.

## 3. Lane C — data preparation (step 6, first)
No skill file: the brief carries the rules. "Prepare ONLY these items, each ONCE: {item — the
way — how many records}. You may create them: no approval is needed on this {test | staging} environment. Order of
ways: existing helper, endpoint, UI journey, database (only through the project's own DB helper) — start with the one
the plan names, take the next when it fails. Verify each on its screen. Never on Production. Never change a record you did not
create. A refusal by the permission layer stops that item: report it, do not work around it. Use a
temporary script in {scratch folder} — no new file in the repository." Returns per item:
`READY — {identity and system-set values}` or `NOT PREPARED — {reason}`.

## 4. A test group (step 6)

| Group skill | The worker reads | Arguments |
|---|---|---|
| `13` | skill 13's `SKILL.md` | `{slice TEST-CASES path} --answers {ANSWERS.md} --unattended` |
| `5.1>5.2`, first part | skill 5.1's `SKILL.md` | `{slice path} --answers {ANSWERS.md} --unattended` |
| `5.1>5.2`, second part · `5.2` | skill 5.2's `SKILL.md` | `{slice path} --unattended --answers {ANSWERS.md} --max-workers {n}` |

- A `5.1>5.2` group is ONE worker when it fits (it runs 5.1, then 5.2 on the patched slice) or two workers
  one after the other; 5.2 never starts before the smoke gate allowed script writing.
- A rule-12 group without an API client: add "run each test case twice; one hit in two is
  `intermittent`".
- 5.2: add "a test case the skill marks SKIP must not run in any stage — leave it out of every command".
- Extra return line for 5.2: the paths under `## Result files`.
- A journey, 5.1: add "several roles: one named browser session per role, both open until the end; keep the
  item you created and follow it". 5.2: add "one test for the whole journey, `test.step` per main step of
  `## Journey Steps`; one signed-in browser context per role inside that test; a unique name for the item it
  creates; `test.setTimeout` for the whole path; the failure message names the step number". Both: "a bug entry says `failed at step {n}` with the
  number of the test case's step".

### 4b. The next group for a worker that already finished one
Sent with the message tool, never a new worker: "Next group for you: {G}, skill {N}. You know the skill;
do not read it again unless you need a detail. Follow it with the arguments: {arguments}. This group has
its own ANSWERS.md, report folder and learning notes: a NEW report, not an addition to the last one; its
phase and bug numbers start at 1. Do not run the earlier group's test cases again. The same command prefix
and limits as before apply. Create {group folder}/DONE as your last action. Return ONLY: …". For a case
that consumes its data add: "the data works once — do not use it by hand or in a probe; a failure after it
was used is reported, never re-run." For a case that may stop the application add: "if it stops answering
right after the step, that is the observation: take the evidence, do not restart anything."

## 5. The readiness look (step 3b) — Sonnet
No skill run. "Through playwright-cli only, read-only: log in once as each of {accounts with their
login method}; look once for each of {data items}; {if needed: open a second browser for account X and
see whether both stay signed in}; run each of these commands once to see that it is allowed:
{command forms}. Close every browser. Change nothing." Returns: per account `proven` / `failed` /
`attended only`; per item its state, identity and the way to create it; per command form `allowed` /
`asked for permission`.

## 6. Classifying failed re-runs · the re-check group
- **Classify** (only when the gate says `classify first`): one skill 5.2 worker gets the failed tests and
  the result file; it returns per test `app_bug` or another class from 5.2's list, with one sentence. It
  changes no test.
- **Re-check group** (only when `recheck_failures` was `no` for the run): ONE skill 13 worker gets one
  slice of every failed, read-only test case of the run and runs each once. It never becomes one worker
  per test case.

## 7. What you do with a return
Record it with `status` (state, your own wall time, the tokens of the finish notice); the script reads
the per-TC results from the group folder. Read nothing else of the worker's output into your context: `verify` and
`merge` read the group folder.
