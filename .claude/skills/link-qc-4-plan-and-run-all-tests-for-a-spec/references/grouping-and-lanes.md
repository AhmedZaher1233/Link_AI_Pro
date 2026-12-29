# Grouping and lanes — which skill runs which test case (step 4)

Loaded by SKILL.md step 4. The rules here are the ones `run-control.mjs check` recomputes: a plan that
disagrees with them is refused.

## 1. Three inputs decide — never the TC fields alone

| Input | Where it comes from | What it gives |
|---|---|---|
| **TC fields** | the TC document (`inventory` reads them) | `[HUMAN]` / `[API]` / `[DB]` steps, Smoke, Automation Candidate, Data effect, the `[A{n}]` / `[D{n}]` tokens, the step count |
| **Code state** | skill 10's report + `git log` of the area's files | implemented · partly · not; files of the area changed since the last run or in recent commits; an automated test that already holds the TC |
| **Strategy** | plan section 5.1 (`inventory --strategy`) | the requirement's priority; `core` = its row names regression or automation |

With no strategy rule 10 never fires — say so in the plan. "Code still changing" is a signal read from
git history, not a fact: the plan shows the evidence and the tester can overrule it.

## 2. The facts of one test case — the `Routing` row

You fill one row per test case of every document; `check` reads the TC-derived facts from the document
itself and the rest from the row.

| Column | Values | Source |
|---|---|---|
| `Data` | `ready` · `prepare` (a way to create it exists) · `missing` (no way is known) | TEST-DATA + the readiness look |
| `Implemented` | `yes` · `partly` · `no` | skill 10's report (no report → `yes`) |
| `Automated` | `none` · `same` (a test holds it and the ledger's hash equals the TC's hash now) · `changed` (hash differs) · `no-hash` (a test holds it, the ledger has no hash) | the automation project (`[TC-ID]` in a test title) + `TC-LEDGER` + `inventory`'s `hash` |
| `Helper` | `yes` · `no` — the project has an API client / DB helper | the automation project |
| `Area changing` | `yes` · `no` | git history of the area's files |
| `Core regression` | `yes` · `no` | strategy |
| `Special` | `—` · `visual` · `race` · `risk` · `ai` · `one-time` | the TC and the risk file |
| `Consumes` | `no` · `once` — the TC uses up data that cannot be created again | the readiness look (`inventory` flags candidates: `mayConsume`) |
| `Dev test` | `covered: {file} › {test name}` · `partly` · `none` (column left out when the spec has no form) | `forms` → `devTest` (`risk-and-sequences.md` §6) |
| `Rule` · `Skill` · `Group` · `Reason` | what §3 gives; the reason names the deciding input and its evidence | — |

## 3. The rules — the first match wins

| # | Test case | `Skill` | Input |
|---|---|---|---|
| 1 | Data missing and no way to create it is known | `not-run` — "What I need from you" | TC + data look |
| 2 | Area not implemented | `pending` — pending implementation, never a bug | code |
| 3 | Needs visual or exploratory judgement | `person` (a design comparison → skill 6) | TC |
| 4 | `[HUMAN]` step | `13` up to that step, then a person | TC |
| 5 | Automated test exists, TC hash unchanged | `lead` — you re-run it, no worker, also in a changing area | automation map |
| 5a | Every form validation point it checks is covered by a developer test | `dev-covered` — in no group; a Not-run row `covered by developer test {file} › {name}` | developer tests |
| 6 | Automated test exists, TC hash changed | `5.1>5.2` — validate, then update the test | automation map |
| 7 | Automated test exists, no saved hash | `5.2` — it checks the test against the TC | automation map |
| 8 | `[API]` / `[DB]` step | `5.2` when the project has a helper; none → `listed` | TC + code |
| 9 | The area's code is still changing, no automated test yet | `13` this run; listed as "automate when stable" | code |
| 10 | The strategy names the area core regression | `5.1>5.2`, even for a smoke case | strategy |
| 11 | Smoke, no automated test | `13`, first group | TC |
| 12 | Real race condition | `5.2` (API-level script) with an API client; else `13`, run twice | code |
| 13 | Risk sequence, AI reply or one-time check | `13`, on the session model | TC + code |
| 14 | Automation candidate — stable and worth repeating | `5.1>5.2` | TC + strategy |
| 15 | Anything else (not an automation candidate) | `13` | TC |

- **Consumed data skips 5.1.** On rules 6, 10 and 14, `Consumes: once` sends the test case **straight to
  `5.2`**: 5.1 would use the data up while validating and 5.2 could then not run. `check` refuses such a
  case in a `5.1>5.2` group (`consumed-data-in-5.1`).
- Rule 5a never takes a smoke case, a journey or a happy-path case (`must-run-case-left-out`), and `check
  --root` looks for the named test file. The tester may put any of them back: `Dev test` → `none`.
- A journey (`journeys.md`) has `Core regression: yes`: rule 10, later 5 or 6.
- Rule 9 comes before rule 10: a core regression area that is still changing runs by CLI now. An
  `[API]` / `[DB]` case (rule 8) is automated even there — no other tool can run it.
- A race: one CLI worker cannot time two actions exactly. One hit in two is reported "intermittent,
  needs confirmation"; a clean CLI result is never reported as "no race".
- Rule 7: the plan shows how many automated tests have no saved hash, so the cost of the first run is
  seen before approval.
- Other test types the strategy asks for are their own groups with no test cases: UI audit (skill 6),
  spelling (skill 9), code-only checks (skill 10). Retest (skill 8) is a command for the tester in the
  final message. A type with no skill is a gap under "Not covered".

## 4. Groups

- One group = one worker = one slice = one skill. Every test case is in **one** group; 5.1 is used only
  inside `5.1>5.2`, and only for cases not already validated.
- A group is capped at **150 steps** (`check --step-cap`). A larger set becomes two groups in the same
  lane. Starting a worker has a fixed cost (§9), so do not make a group for one or two cases when they
  fit an existing group of the same skill and account — or put it after a group of the same skill and
  model, so the lead can reuse that worker.
- The time limit of a group comes from its step count (`check` returns `timeLimitMs`).
- `Model`: `session` for the analysis, the risk file and every group that holds a rule-13 case;
  `sonnet` for plain cases, validation and seeding. Skill 13 pins a stronger model when a person starts
  it; a worker does not get that. When the session model is weaker, the plan warns that risk and AI
  groups would be judged by it and offers to run those groups on the stronger model at a higher cost.

## 5. Lanes and order

```
Lane C   prepare the data ─► releases the groups that wait for it
Lane B   your re-runs of automated smoke ─► skill 13 smoke group ─► GATE ─► the other CLI groups, Critical first
Lane A   5.1 validates ──────────────────────────► (after the gate) 5.2 writes scripts ─► 5.2 runs
Lane D   no-browser groups (spelling from code, code-only checks)
```

Order inside a lane: data ready first, then Critical → Low, then the longest group. `Runs after` in the
plan names the groups a group waits for; two groups are parallel unless one runs after the other.

**Never in parallel** (`check` refuses the plan):
- two groups that share an account when either changes data (`account-shared-while-changing-data`);
- two read-only groups on one account, unless the readiness look saw one account work in two browsers
  (`**Same account in two browsers:** proven` in the plan header);
- two groups where one changes a data item the other uses, unless lane C gives each changing group its
  own record (`Records` in the plan's Data table);
- two groups that write automation code (`5.2`, `5.1>5.2`) — only one automation lane writes code.

**A case that may stop the application** (the code analysis predicts a crash, an endless loop, a locked
account) runs LAST and ALONE: its own group, `Runs after` = every other group. The plan names it under
"Before you leave" with what it may break, and the tester may take it out. Nobody can restart the
application in the middle of the run.

**A journey runs after every other group** (`journey-too-early`), one journey at a time; only a case that
may stop the application comes later.

**Machine limit.** A skill 13 browser takes its session hold as always. 5.1 and 5.2 take none, so you
count their browsers yourself and pass `--max-workers` to 5.2 so that the total stays under the
ceiling `capacity.mjs status` reports.

## 6. Data — prepared once, by lane C only

- `check` returns `dataPlan`: per item the groups that only read it (they share ONE record) and the
  groups that change it (one record each).
- **Creating test data needs no approval** (user decision): testing on a test or staging environment means we may
  create data there. Never ask for it, not per item and not per test case; the plan only shows what will be made. The
  test cases that create, edit or delete data run too, on staging as well (`answers-file.md`).
- The first way that works: an existing API helper → an endpoint of the application → a UI journey → the database
  (last, and only when the project already has a DB helper; read back). Only new records: a record lane C did not
  create is never changed.
- **Production, or a class nobody named: no data is created or changed.** That is not a question of approval.
- **5.2 is different:** its tests create the records of their own preconditions, inside the test, and do
  not use lane C's records. Lane C prepares for a 5.2 group only what no test can create. Such a group
  adds records even when all its cases are `read-only` (`check` reads the `Data effect` field and does
  not see it): when another group counts or lists the same records, put one after the other.
- Each item is verified on its screen; its identity and system-set values go into every group's
  answers file (`data_D{n}: READY — {identity}`). An item that could not be made → its test cases are
  `SKIP` with the reason; the rest runs.

## 7. The smoke gate — one, yours

`status` computes it over every smoke case that has a verdict before automation is written: your own
re-runs of automated smoke (rule 5, they go first) and the skill 13 smoke group (rule 11).

| `smokeGate.verdict` | You do |
|---|---|
| `passed` | start the other lanes; 5.2 may write scripts |
| `classify first` | above 30 % and a failed re-run is not classified: one 5.2 worker classifies them, record the classification with `status --result`, read the gate again |
| `stopped` | above 30 %, mostly application bugs: stop the run (`--run-state "stopped — smoke gate"`), the waiting groups are not started, go to step 7 |
| `no gate` | no smoke case has a verdict (none exists, or all must be written first): all lanes start and the plan said "no gate" |

Smoke cases whose test must be written or updated first (rules 6, 7, 10) are outside this gate: the
plan counts them and 5.2 applies its own 30 % gate when it runs them.

## 8. Change-based selection — from run 2

Run 1 runs everything. From run 2 the plan offers both scopes with their counts (`inventory` with
`--ledger`, `--links` and `--repo` returns `selection`):

- **Changed only** — selected: a new case, a case whose last REAL result was not a pass, a case never
  executed for any reason, a case whose code changed since the commit of its last real execution, a
  case that cannot be linked to code, and every smoke case.
- **Everything.**

The link is TC → requirement → code files (skill 10's implementation map, written as a table
`Requirement | Files` for `--links`) → `git diff` since the ledger's commit. `TC-LEDGER-{feature}.md`
moves only for a real execution; "not selected" never changes it and is never a reason to select.

A case that is not selected has `Skill: not-selected` and `Rule: —` in its Routing row and is in no
group. In the merged report it is `NOT_RUN` with one Skips row `not selected: passed in phase {n}, not
affected by the change`; it is never counted as passed. A changed-only run can read `GREEN` with many
cases not run — the not-run count and the scope are always shown beside it.

## 9. Fixed cost and minimum group size

Measured once, on a small sample application (2026-12-24, tokens a worker reports). Another project
gives other numbers: the learning file's own measurements win when they exist.

| Skill | A worker that read its skill and ran nothing | Each test case after that | Smallest group worth its own worker |
|---|---|---|---|
| `13` | about 126,000 | 7,000 – 18,000, by its steps | 5 test cases |
| `5.1>5.2` | about 96,000 (5.1), 99,000 (5.2) | about 2,000 in 5.1, 4,000 in 5.2 | 8 test cases |

About 75,000 of every worker is spent before it reads a skill: tools, and the project's own
instruction file. A long `CLAUDE.md` is paid for by every worker.

- A smaller group joins another group of the same skill, model and account, or runs right after one so
  that its worker is reused. These may stay small: the smoke group (the gate needs it alone), consumed
  data (rules 6, 10, 14), and a case that may stop the application.
- A journey of 15 steps and two roles, given to a worker that already knew 5.1 and 5.2, cost about 26,000 tokens and
  3 minutes the first time (validated, automated, run); after that the lead re-runs it in seconds with no worker.
- Re-checking inside the worker that found the failure cost about 3,700 tokens per test case; a separate
  re-check group about 53,700. Hence `recheck_failures: yes`.
- **Accounts decide how much runs in parallel.** Groups that share an account while data changes run one
  after the other (§5), so with one account per role nearly the whole run is sequential. Say in the plan
  which extra account would let which groups run at the same time.
