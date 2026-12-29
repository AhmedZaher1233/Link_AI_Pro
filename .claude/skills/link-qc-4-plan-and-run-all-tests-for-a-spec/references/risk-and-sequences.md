# Code and risk analysis, special sequences, old bugs (steps 2 and 3)

Loaded by SKILL.md step 2. One worker on the session model does steps 2 and 3 (`worker-briefs.md` §1-2).
`--no-risk` skips both: the plan then says "risk analysis: skipped by the tester".

## 1. What the analysis must answer

1. **Code state per acceptance criterion** — implemented · partly · not, with file and line (skill 10's
   phases and its `.project-profile.md`; the worker follows skill 10's `SKILL.md` and asks nothing:
   every open point goes into its "Unverified" section and into the plan).
2. **The implementation map** — which code files serve which requirement, as a table
   `Requirement | Files` (the `--links` input of change-based selection).
3. **Special sequences the test cases miss** (§2).
4. **Old-bug patterns** that apply to this story (§3).
5. **Form validation**: which points the developers' own tests already prove (§6).

## 2. Special sequences

Build the state map of the feature from the code (states, the actions that move between them, who may
do each), then look for:
- a step repeated, reordered or interrupted; browser Back; double submit;
- two users on the same record; a role or status change in the middle of a flow;
- expired or stale data; a failure between two writes.

Keep a sequence only when there is **code evidence** (file and line that makes it possible) AND **no
existing test case covers it**. A scenario that a project journey walks (`journeys.md`) is left to the journey when this
spec completes it: name the journey in the entry, and no risk test case is written. Default limit 15 per story, highest risk first; the rest are listed in
the risk file, not dropped.

A **real race** (two actions that must overlap in time) is marked `race`: it goes to an API-level
script through 5.2 when the project has an API client, otherwise skill 13 runs it twice
(`grouping-and-lanes.md` rule 12).

## 3. Old bugs — project files only

Read `BUG-REPORT-*`, the Potential Bugs of the TC documents, white-box reports, `ADO-BUG-MAP.md` (rows
only — no Azure call) and the learning file. Group by type and module, and keep the patterns this
story's code can repeat ("a zero value is accepted", "Back re-submits"). A pattern is a reason to test,
never a finding by itself.

## 4. `RISK-SCENARIOS-{feature}.md` — the cache

In `Testing/Test-Execution/US-{id}-{name}/`. Header lines: `**Spec:** {path} — sha256 {12}`,
`**Code commit:** {sha}`, `**Code files read:** {list}`. Then one entry per scenario: the sequence in
plain steps, the code evidence (file:line), the old bug it repeats (if any), the requirement it belongs
to, whether an existing test case covers it, its rating (Critical / High / Medium / Low), and what became of it: the
additional test case (`TC-014, added in run 2`) or `removed by the tester {date}` — such a scenario is not proposed again.

On a later run, when the spec hash is the same, analyse again only the acceptance criteria and
sequences touched by a file that changed since the recorded commit (`git diff --name-only`); keep the
rest. A changed spec hash → the whole analysis again.

## 5. Additional test cases for the uncovered risk — skill 3L `--unattended`

- The worker follows skill 3L's `SKILL.md` with `--unattended`. Its input is the list of kept scenarios
  written as requirement text (each with the requirement ID it belongs to); **expected results come
  from the spec** — spec silent → a safe general rule marked `derived`, or an open question and no
  test case.
- **It writes a draft, not the tester's file:** `{run}/additional/TEST-CASES-{feature}.md` and its TEST-DATA — the
  same file names as the story's. The first number is `nextIds.tc` of `inventory`. Accounts, data and environment
  rows the story already has keep their IDs and names; only a really new one takes the next free ID.
- The plan shows every drafted case (`run-plan.md` §3). **After the approval** the script adds the approved ones to the
  story's own `TEST-CASES-{feature}.md` and TEST-DATA (`execution-and-summary.md` §1): its `Status:` line and
  every existing case stay as they are, and each new case gets a row in the Enhancement Log. From then on they are
  normal cases of the story: same slices, groups, ledger and report.
- An earlier version of this skill wrote `US-{id}-{name}-risk/` folders. One that exists is planned as its own
  document (`--doc risk=…`), as before; its scenarios count as covered. No new one is made.
- No TC document for the story at all → the same worker first designs the main set with 3L from the
  spec, in the story's normal folder; the additional cases go to the draft all the same.
- A `derived` case that fails is reported "needs confirmation" — never a bug (`merge` does that).

## 6. Form validation — what the developers' tests already prove

Same worker, same step. No form element in the spec → one line in the plan, "form validation: no form
element", and nothing else.

**1. Fill `FORM-VALIDATION-{feature}.md`** (story execution folder, beside the risk file):

```markdown
# Form Validation Coverage — {feature}
**Spec:** {path} — sha256 {12}
**Code commit:** {sha}
**Developer tests:** read, not run

## Points
| Check | Field | Point | Level | Status | Test | Requirement | Test case | Rated | Raised by | Priority | Decision |
```
- Per form field: the points of its group in `form-validation-checklist.md`; once per form: `GEN` and
  `SEC`. An "if …" point counts only when the spec states that rule. Limits, formats and messages come
  from the spec, never from the checklist's examples; a rule the spec does not give → an open question.
- The project's `Testing_plans.md` holds a "Unit and Integration Test Coverage" table → start from it and
  confirm each named test in the code instead of searching again.
- A point the spec gives no rule for (trimming spaces, for example) → `Requirement` = `—`: the script makes it an
  open question, never a test case. General points (`GEN`, `SEC`) take the form's own requirement ID.
  Points about Arabic count only when the application has Arabic.
- One mandatory field left empty → a `GEN-12` row with that field's name; `TXT-4` is only spaces, `GEN-8` the whole
  empty form.
- Read the test: it must assert **this point, for this field**. A name that sounds right is not enough.

| `Status` | Meaning |
|---|---|
| `covered` | a test asserts it at every level the checklist names |
| `partly` | one level is missing — usually the screen checks it and the server does not — or only some of the values or messages are asserted |
| `not covered` | no test, or it is skipped, commented out, empty or asserts something else (name a skipped test, so a later change is noticed) |
| `wrong` | the test states a rule that differs from the spec, in its assertion or its name — a finding |
| `review` | only a person can judge it (level `Review`) |

- `Test`: `FE: {file} › {test name}; BE: {file} › {test name}` (`INT:` for integration). `Test case`: the TC
  ids that check this point. `Rated`: your own rating; a strategy priority replaces it. `Raised by`:
  `money` · `quantity` · `dates` · `permissions` · `old bug` · `code breaks it` (you read the code: this value gets through) when true, else `—`. Leave `Level`, `Priority` and
  `Decision` as `—`.

- A test case with form points that ALSO checks something else — another rule, screen, role or amount — goes into a
  second table `| Test case | Also checks |` and is never left out. "Nothing is saved" or "the status does not change"
  after a refused value is part of the refusal, not something else.

**2. The script checks it and decides:**
```text
{rc} forms --file {FORM-VALIDATION md} --root {project} --tc {TEST-CASES} [--strategy {detailed-testing-plan.md}] [--repo {git root}] --write
```
`ok: false` → correct the rows it names (a missing file or name, a skipped test, `covered` with a missing
level). It raises the priority one level when the server test is missing, the test is `wrong`, the field is
a file upload, or `Raised by` holds a reason; then:

| Case | Decision |
|---|---|
| a test case whose points are ALL `covered` | left out, listed with the test's name (rule 5a) |
| a test case with any other point | runs, ordered by its priority |
| a smoke case, a journey, a happy-path case | always runs |
| a gap with no test case, Critical / High (`newCases`) | 3L writes ONE data-driven case per field into the draft (§5) |
| the same, on the server only | an `[API]` case — through 5.2 with a helper, else listed |
| a gap the spec has no rule for | an open question |
| a gap with no test case, Medium / Low | listed, not run |

The payload's `devTest` gives the `Dev test` cell of each test case (`grouping-and-lanes.md` §2),
`forDevelopers` the missing unit tests for the plan.

**3. The next run** reads the same file: only fields whose spec, code or tests changed are judged again
(`recheck` names the rows whose test file changed since `Code commit`). A changed or deleted test
brings its test case back until the row is confirmed again.

**The limit, said in the plan and the summary:** the tests are read, not run. A developer test that fails or
is never run still counts as `covered`.
