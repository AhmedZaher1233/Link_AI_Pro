# The inventory, the readiness look and the run plan (steps 1, 3b, 4, 5)

## 1. Inventory — step 1

1. Find the story: the TC document(s) in the manual test-cases folder (`Testing/qa-manifest.json`
   `paths` first, else the suite defaults), the TEST-DATA beside each, the requirement / spec file,
   `Testing/Test-Strategy/detailed-testing-plan.md`, `Testing/project-learning.md` (the `## Index` row,
   this module's lines, `[type: env]`, `### Run Control Model (skill 4)`), the story's report folder,
   `ADO-BUG-MAP.md`, and `Testing/Test-Execution/US-{id}-{name}/` (earlier runs, the ledger, the cache).
2. One command gives the rest:
   ```text
   node .claude/skills/link-qc-4-plan-and-run-all-tests-for-a-spec/scripts/run-control.mjs inventory
     --doc main={TEST-CASES md} [--doc risk={risk TEST-CASES md}] [--strategy {detailed-testing-plan.md}]
     [--ledger main={TC-LEDGER md}] [--links {Requirement | Files table}] [--repo {git root}]
     [--reports main={story report folder}]
   ```
   Per document: status, counts, every test case with its markers, tokens, step count, priority,
   `hash`, ledger row and `mayConsume`; the TEST-DATA rows; `selection` (when a ledger exists); and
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

## Groups
| Group | Doc | Skill | Model | Lane | Runs after | TCs | Time limit | Reason |
## Routing
| Doc | TC-ID | Data | Implemented | Automated | Helper | Area changing | Core regression | Special | Consumes | Dev test | Rule | Skill | Group | Reason |
## Not run
| Doc | TC-ID | Why | Needs |
## Data
| Doc | Item | State | Way | Approved | Records |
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
- After the tables come the sections a person reads (§4). Then:
  ```text
  node …/run-control.mjs check --plan {RUN-PLAN md} --doc main={…} [--doc risk={…}] [--ledger main={…}] --root {project} --strict
  ```
  `ok: false` → fix what `problems[]` names and check again. Never show a refused plan. After the approval run
  it once more with `--approved`: a journey still on `ask` is then refused.

## 4. What the plan shows the tester (after the tables)

1. **Current situation** — test cases ready now / waiting for data / blocked, as a percentage; coverage
   per priority; what already passed.
2. **Risks found** — new sequences, old-bug patterns, the new test cases (each one listed; the tester
   may remove any).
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
4. **Data, per named item** — ready · created by helper / endpoint / database / UI · impossible. The
   tester's "yes" is per item.
5. **What I need from you** — missing data, accounts, secret names, a URL, open questions. Also the one
   extra account that would let groups run in parallel, when a shared account makes them wait.
6. **Not covered** — and any difference from the QC lead's strategy, with its reason.
7. **Before you leave** — the permission rules to allow (each command form of the rehearsal that asked),
   accounts that still need an attended login, who else holds or reserved the environment, each spec
   that must not be tested at the same time as this one, also from another PC (§1.6: its `R-` ID and
   reason), the expected end time when an earlier run recorded one, the one `.gitignore` line for the journey map when
   it is new, and: keep this window open and the PC awake.

## 5. The approval — the one stop

Ask once (the question tool; plain text when there is none): **Approve and run** · **Change something**
· **Save the plan only**. In the SAME round, one question per complete journey: run it after this spec
passes — **Yes** · **Not now** (`journeys.md` §6). No answer to it = not now.

- *Approve and run* approves the plan, the data items marked `Approved: yes`, and the risk TC document:
  you set `Status: APPROVED` on the RISK document only. An approved risk file is never overwritten —
  later sequences go into a new numbered risk document.
- *Change something* → change, `check` again, ask again.
- *Save the plan only* → stop; nothing ran. `--resume` does not apply (no status file).
- No answer is never an approval.
