# Changelog

All notable changes to the Link_AI_Pro skill suite. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); consumer projects pick a change up on
their next `/sync-skills`, so every entry under *Unreleased* is a release once it is pushed to `main`.

## [Unreleased]

### Skill 1 — second update from the source skill (`link-qc-1-create-risk-based-test-strategy`)

Merged 2026-12-29 from `link-qc-test-strategy-architect` (three-way, against the version merged on 2026-12-27).

- **Risk register rebuilt (strategy 4.1, analysis-rules part 10):** a risk is a project condition that could stop the team from testing
  the agreed scope, on time, and getting acceptance. Six steps: ask for the project facts, sort by who would fix it, three
  conditions, shared testers, rate, write. Columns: `ID | Risk | Evidence | Likelihood | Impact | Mitigation | Owner | Status | Closed when`.
  Critical product areas are no longer turned into risks; plan section 2 rates them.
- **Project facts are asked once**, in the same message as the other questions: environments, test data, timeline, team, customer
  approval, exclusions, UAT and sign-off. Timeline and resources were never asked before. They still never block.
- **Strategy 4.2** rows are constraints with `C-###` IDs and no rating. **Plan 10.2** holds agreed deliveries only (columns Provided by,
  Agreed date and source).
- **Azure DevOps is a fixed default** (content rule 9), no longer an assumption: five allowed exceptions instead of six.
- **Items that no longer apply:** never approved → removed completely; approved → kept as "Retired in {version}".
- Older strategies are migrated on the next run (register, wording, C-IDs, "Retired before approval" rows).
- **Adapted to the suite:** the run sheet follows the same removal rule; a row skill 4 added to an Approved strategy counts as
  approved; a removed number is never reused while a run plan or journey file cites it; an unconfirmed fact never reaches the
  learning file; the steering documents and the learning file are searched before a project fact is asked. The source's
  `README.md` not copied.
- **Unchanged:** the frozen plan tables 5.1, 6 and 8.1, so no other skill or script needs a change (skill 4 finds 4.2 by its title).
- `NOT_RUN`: a real strategy run, and a migration of an existing strategy.

### Skill 4 — ordered tasks, additional test cases in the TC file, a two-way link with the strategy (`link-qc-4-plan-and-run-all-tests-for-a-spec`)

User decisions of 2026-12-29.

- **Ordered tasks:** `RUN-PLAN` and the chat start with `## Tasks` (#, task, skill, test cases, starts after). New command `tasks` builds
  the list from the plan's own tables; `check` refuses a missing or outdated one. The final message and the summary show it with
  State and Result.
- **Additional test cases:** 3L drafts them in `run-{n}/additional/`, the plan shows them in full, and after the approval the new command
  `add-tcs` adds them to the story's `TEST-CASES` + `TEST-DATA`. The `Status:` line and every existing case stay equal by bytes.
  Replaces the separate risk document (2026-12-24); existing `US-…-risk` folders are still run.
- **Strategy, both ways:** new command `strategy` lists every row of the detailed testing plan linked to the spec; `check --strategy`
  refuses a plan that leaves one out. Better values are proposed as `U-{n}`; `strategy --apply` writes the approved ones. An Approved
  strategy stays Approved and gets one version row; a Draft gets none.
- **Test data** on test / staging is created by default, no approval asked; the `Approved` column left the plan's Data table (a plan
  that has it is still read). Production: unchanged, no data change.
- `inventory` returns the next free IDs. New modules `tasks.mjs`, `additional.mjs`, `strategy.mjs`; fixtures `additional/`, `strategy/`;
  self-test 27 → 35 cases.
- **Skill 1** (`SKILL.md` versioning table, `references/section-rules.md`): an update from an approved run plan adds a version row and
  leaves the status unchanged. **Keep this in the next merge from the source skill.**
- In step: skill 0 `testing-layout.md`, `README.md`, `CLAUDE.md`, `AGENTS.md`; plugin 5.1.0. Skill 3L and the other lite skills are unchanged.
- `NOT_RUN`: a real skill 4 run with workers on a real project.

### Skill 4 — the plan shows specification order and the open question (`link-qc-4-plan-and-run-all-tests-for-a-spec`)

User decision of 2026-12-27, after the skill 1 update below. Instructions only; the script, routing and plan tables are unchanged.

- **Specification order and conflicts:** the run plan reads section 4.2 of `test-strategy.md`, found by its title, and warns when
  another spec should be tested before this one (with that spec's latest run, or "no run report found") or must not be tested at
  the same time. Information only: never a question, a wait or a stop. No matching row, no line.
- **Journeys that wait for an answer:** the plan quotes the question from `questions-and-assumptions.md` beside its `Q-` ID
  (an older strategy: section 4.4).
- `NOT_RUN`: a real skill 4 run with these lines.

### Skill 1 — update from the source skill (`link-qc-1-create-risk-based-test-strategy`)

Merged 2026-12-27 from the updated `test-strategy-architect` (three-way, against the version imported on 2026-12-23).

- **New file `questions-and-assumptions.md`** (new template): business requirement questions, project and testing questions,
  assumptions. The strategy holds no question, `Q-###`, question count or assumption list; missing information reads
  "To be confirmed by {role}". Strategy sections: 4.3 is now Recommendations, 4.4 is gone, 14.3 is now Changes in this run.
- **Strategy 4.2, specification dependencies and conflicts:** what cannot be tested in parallel or must be tested first. The
  waves (plan 8), the critical path and, added here, the run sheet (8.1) follow it.
- **No defect or execution data:** existing bugs, test case statuses and results are never listed, never rating evidence, never
  a risk. The risk register holds project-level risks only; the category Testing is gone.
- **Accessibility** defaults to WCAG Level AA (a sixth allowed assumption; a standard in the steering documents wins) and has its
  own activity rows. Out-of-scope sources are readable text. Tables with an Owner column are sorted by Owner. Screaming Frog is
  deprecated and never named.
- **Older strategies** are moved to this layout on the next run, IDs unchanged.
- **Adapted to the suite:** the files of the other skills (`organization-skills.md` part 2) follow the no-defect rule — reports give
  run times only, bug files are not read; missing steering documents are a gap, not a "Testing" risk; the spelling check
  (skill 9) added as the content-review capability; the source's `README.md` not copied (`INPUT.txt` covers it).
- **Unchanged:** the frozen plan tables 5.1, 6 and 8.1 and the ID scheme, so 5.1, 5.2, 8, 13 and skill 4's script need no change.
- **In step:** skills 2, 3L and 12 look for the strategy's questions in the new file (an older strategy: section 4.4), skill 0's
  `testing-layout.md`, `README.md`, `CLAUDE.md`, `AGENTS.md`, the plugin's 5.0.0 note. Size: 3L 19 037 → 19 089 bytes.
- `NOT_RUN`: a strategy run in a real project, new or migrated.

### New numbers — the retest is skill 8, the spelling check skill 9

User decision of 2026-12-25. Only numbers changed; behaviour, file formats and the purpose part of each name are the same.

| Before | Now |
|---|---|
| `link-qc-9-retest-fixed-bugs` | `link-qc-8-retest-fixed-bugs` |
| `link-qc-17-check-spelling-and-grammar-arabic-english` | `link-qc-9-check-spelling-and-grammar-arabic-english` |

- **Entries below this one keep the old numbers:** "skill 9" = the retest (now 8), "skill 17" = the spelling check (now 9), "skill 8" =
  the retired bug sync.
- **Migration:** the old folders are in `SKILL_RENAMES`; the next `/sync-skills` installs the new ones and removes the old.
- **Learning file:** `### Spelling Check Model (skill 17)` → `(skill 9)`, renamed in place by skill 0's repair or the spelling skill.
  `### Azure Sync Model (skills 7 to 9)` keeps its name and is still the retest's.
- **Reports:** new retest rows say `(retest — skill 8)`; rows written as `(retest — skill 9)` stay as they are and are still read.
- **Browser sessions:** the retest uses `qa8-…`, the spelling check `qa9-…`. Finish a running retest before you sync.
- Fixed two lists in skill 0's `toolchain.md` that still named the live validator "4".

### New numbers — run control is skill 4, the live validator 5.1, the automation 5.2

User decision of 2026-12-25. Only numbers changed; behaviour, file formats and the purpose part of each name are the same.

| Before | Now |
|---|---|
| `link-qc-18-plan-and-run-all-tests-for-a-spec` | `link-qc-4-plan-and-run-all-tests-for-a-spec` |
| `link-qc-4L-validate-test-cases-live-in-app-lite` | `link-qc-5.1-validate-test-cases-live-in-app-lite` |
| `link-qc-5L-automate-and-run-playwright-tests-lite` | `link-qc-5.2-automate-and-run-playwright-tests-lite` |

- **Entries below this one keep the old numbers:** "skill 18" = 4, "4L" = 5.1, "5L" = 5.2, and "skill 4" = the retired full validator.
- **Migration:** the old folders are in `SKILL_RENAMES`; the next `/sync-skills` installs the new ones and removes the old.
- **Learning file:** `### CLI Validation Model (skill 4)` → `(skill 5.1)`, because skill 4 now names run control; skill 0's repair or
  skill 5.1 renames it in place, skill 13 reads both. `### Automation Model (skill 5)` keeps its name. New header stamps say `by 5.1 on …`.
- **Run control:** the routing values are `5.2` and `5.1>5.2`, the problem codes `consumed-data-in-5.1`, `story-report-in-5.2-shape` and
  `story-bug-file-in-5.2-shape`. A run plan written with the old values must be planned again.
- **Plugin build:** the name patterns accept a dot (`5.1-…`), covered by a new check in its self-test. Size: 5.1 17 766 → 17 840 bytes,
  5.2 22 680 → 22 685.

### Skill 5L — tests create their own data (`link-qc-5L-automate-and-run-playwright-tests-lite`)

User decision of 2026-12-25. Before, the rule was "reuse TEST-DATA rows first" and nothing covered `Preconditions`, so a
test passed only where the environment already held the record.

- **Own data:** a fixture creates every record a precondition or a `[D{n}]` row needs, with a unique prefix, and removes it
  after the test — also when the environment already has one. Existing API client / helper first, else the screens; on the
  Azure pipeline the screens only; never an endpoint read from source, never a DB write.
- **From the environment:** the URL, accounts and fixed lookup values, by variable. No environment record ID or name in code.
- **Cannot be created** → found by state at run time, read only, reported `environment-dependent`; none →
  `SKIP (data_missing)`, now the second allowed `test.skip`.
- **Behaviour change:** creating a record counts as a data change for a `read-only` TC too — on staging it needs the per-TC
  approval, on production / unknown it is `SKIP (data changes not allowed)`.
- Checkpoint A has a fifth check (own data). A failed setup is never a bug of the TC under test. Older tests of a document
  are changed to the rule when 5L runs on it again.
- In step: skill 18 (`grouping-and-lanes.md` §6, `answers-file.md`), README, CLAUDE.md, AGENTS.md, the plugin's 5.0.0 note.
  Size: 5L 20 561 → 22 680 bytes. No TC field, report section or script changed.

### Skill 3L — the detailed testing plan is an input (`link-qc-3L-design-manual-test-cases-lite`)

User decisions of 2026-12-24. Optional as before: no plan → `strategy: not used`, no question, no stop.

- **What it takes from `detailed-testing-plan.md`**, besides the priority (5.1) and the journeys (6) it already read: the
  scenarios under Expected Coverage (1), the gaps (5.1), and the accounts and data items (4) for TEST-DATA. Only the rows
  of the story's requirement IDs. Used Draft or approved; the final message names the status.
- **The spec wins:** when the two differ the TC follows the spec, and a plan scenario the spec does not support gets no TC;
  each is an open finding. The plan's open `Q-###` go to `## Open Questions`; the plan never causes a question to the user.
- **Journeys (section 6):** the TC holds only the steps this story's spec describes and its heading names the `E2E-###` (skill 18
  finds it by that name); another story's steps are a gap line.
- **Priority in `Tags`** (`critical` / `high` / `medium` / `low`); no new field, and `Tags` is outside the TC hash. Smoke
  prefers Critical, then High.
- In step: skill 1 (`SKILL.md`, `INPUT.txt`, `organization-skills.md`, `section-rules.md`), README, CLAUDE.md, AGENTS.md,
  the plugin's 5.0.0 release note. Size: 3L 17 314 → 19 031 bytes.

### Skill 18 — run control: plan and run all tests for one spec (`link-qc-18-plan-and-run-all-tests-for-a-spec`)

New skill, user decisions of 2026-12-24. The sync set is seventeen folders. Above the chain, optional, gates nothing,
replaces no skill. No plugin version bump: `link-qc` 5.0.0 is not published yet and the release-notes line sits in its
section.

- **Form:** one lead — the skill, in the main conversation, explicit invocation only — plus worker subagents that read a
  skill's `SKILL.md` and follow it with `--answers {file} --unattended` (skills 13, 4L, 5L, 3L; skill 10's method for
  the code audit). Never the Skill tool: skill 13 pins a model.
- **The run:** inventory → code and risk analysis (special sequences with code evidence, old-bug patterns from project
  files only; cached by spec hash + commit in `RISK-SCENARIOS-{feature}.md`) → risk test cases by 3L in their own folder
  `US-{id}-{name}-risk/` → a read-only readiness look (logins, data items, a rehearsal of every command form) →
  `RUN-PLAN-{feature}.md` → **the one stop: the tester approves** → lease, first logins, data lane, the line
  `You can leave now` → the lanes → verdict checks → one merged report per story.
- **Routing** (first matching rule wins; inputs: TC fields, code state, strategy): data missing · not implemented ·
  needs a person · `[HUMAN]` · automated and unchanged (the lead re-runs it, no worker) · automated and changed
  (4L → 5L) · no saved hash (5L checks) · `[API]` / `[DB]` · area still changing (CLI now, automate when stable) · core
  regression (4L → 5L) · smoke (13 first) · race · risk / AI reply / one-time (13, session model) · stable and
  repeated (4L → 5L) · not an automation candidate (13). **A TC that consumes data which cannot be prepared again goes
  straight to 5L** and `check` refuses it in a `4L>5L` group.
- **Only two things end a run early:** the smoke gate (one gate, computed by the lead over its own re-runs and the
  skill 13 smoke group) and an unreachable environment. A group over its time limit is stopped by a background timer and
  its test cases are `NOT_RUN`; `--resume` continues them.
- **Verdicts:** a PASS needs evidence — the screenshot (skill 13) or the test's passed entry in a Playwright result file
  (5L and the lead's re-runs) — else `INCOMPLETE`; a FAIL is re-checked once, by the worker that found it
  (`recheck_failures: yes`) or in ONE re-check group, never one worker per TC, and only when it is read-only, creates its own
  record, or its data can be prepared again; a failed `derived` case is "needs confirmation".
- **One report per story:** `run-control.mjs merge` writes an ordinary `## Phase N` (run file `framework: "merged —
  skill 18"`) into the story's standard folder with stable bug ids, and skill 13's renderer renders it with
  `--strict`. A folder that holds a report in 5L's shape is never rewritten. From run 2 the plan offers "changed only";
  `TC-LEDGER-{feature}.md` records each TC's last REAL execution — "not selected" never moves it.
- **Files:** `SKILL.md` (113 lines), `INPUT.txt`, six references, `scripts/run-control.mjs` (`inventory` · `check` ·
  `slice` · `answers` · `status` · `timer` · `verify` · `merge`; zero dependencies, dry run unless `--write`) and
  `scripts/selftest.mjs` — the **tenth harness**, 20 cases over `fixtures/`.
- **Registration:** `lib.mjs` (`SKILLS`, `### Run Control Model (skill 18)`), the learning template, skill 0's
  `SKILL.md` / `INPUT.txt` / references (the folder `Testing/Test-Execution/` is optional and created by skill 18, like
  `Spell-Check/` — no manifest key, never required), `/sync-skills`, the skill 12 overlay, `README.md`, `CLAUDE.md`,
  `AGENTS.md`, `plugin/WHATS-NEW.md`. Skill 13's `references/run-report.md` §3 names the merged phase.
- **Trial with real workers** (a small sample application, 15 test cases, seeded bugs, one of them reachable only by a
  special sequence; the approval was given by the builder, not by a tester). Compared with skills 4L, 5L and 13 run one after
  the other on the same 15 test cases: 342,311 tokens instead of 496,857 (−31 %), about 13.5 minutes instead of 22.9, the
  same two bugs, and one test case (one-time data) really tested that the by-hand order could not test. Planning (analysis,
  risk test cases, readiness look) cost 366,777 tokens and the 8 risk test cases about 266,000 more, so the whole run cost
  about 975,000; the risk test cases found four more bugs, one of them a crash of the application. Both merged reports rendered
  with gate PASS.
- **Measured costs** (`grouping-and-lanes.md` §9): about 75,000 tokens per worker before it reads a skill; with its skill
  read about 126,000 (13), 96,000 (4L), 99,000 (5L); per test case after that 7,000-18,000 (13), 2,000 (4L), 4,000 (5L).
  Smallest group worth its own worker: 5 test cases for 13, 8 for 4L > 5L. A FAIL re-check costs about 3,700 tokens per
  test case inside the same worker and about 53,700 in a separate group.
- **Fixed because of the trial:** a finished group's results are now read from its folder into `RUN-STATUS` (before,
  `--resume` offered 18 finished test cases again); a `creates` test case may be re-checked; the group folder is accepted
  as well as its `report/`; a group marked done with no result is a problem, not an empty run; a just-finished worker gets the
  next group (within 4 minutes, while its cache lives); a case that may stop the application runs last and alone, after the
  lead's re-check of the automated failures.
- **`NOT_RUN` here:** a real project, a real login, a tester's own approval, Azure DevOps, the Workbench app reading a merged
  report, and parallel lanes in one full run (the sample had two accounts, so the account rule put every group in a row).

### Skill 18 — project journeys and form validation coverage

User decisions of 2026-12-24. No plugin version bump (5.0.0 is not published yet). Skills 3L, 4L, 5L, 10 and 13 are not
changed; the sizes of the lite files stay as below.

- **Project journeys** (`references/journeys.md`, step 3c, `--journeys map|iteration|project`, `--no-journeys`): the end-to-end
  scenarios of the strategy's detailed plan, section 6 (`E2E-###`), are the only list — read, never written. Each spec adds its
  steps in its own file `Testing/Journeys/specs/US-{id}-{name}.md`; the general map is built by script and git-ignored; the
  test case of the whole path is built, by bytes, only when every main step and requirement ID is written. The plan of the last spec
  asks whether to run it (no answer = no). It runs after all other groups, 4L then 5L, later as the lead's own re-run. Two
  readiness checks by script; an approved journey is replaced only after a yes; a merge of two branches loses no step.
- **Form validation coverage** (`references/risk-and-sequences.md` §6, `references/form-validation-checklist.md`): the analysis worker
  reads the developers' unit and integration tests per field and point and writes `FORM-VALIDATION-{feature}.md`; the script checks
  every named test (file, name, not skipped, every level), raises the priority where it must, and decides. New routing rule
  **5a** (`dev-covered`) and plan column `Dev test`: such a case is `NOT_RUN — covered by developer test … (read, not run)`, outside
  the pass rate; never a smoke, journey or happy-path case.
- **Script:** `run-control.mjs` commands `journeys` (`scripts/journeys.mjs`) and `forms` (`scripts/forms.mjs`); `check --root
  --approved`. **Fixed:** accounts are now compared by username, so two documents that share a user can no longer change data at
  the same time. Self-test 27 cases.
- **Trial with real workers** (a small sample application split into three specs, a strategy with two journeys, developer tests
  of mixed quality, planted bugs; the approval was given by the builder, not by a tester). Specs 1 and 2 only added their steps;
  spec 3 completed the journey and the plan asked for it. The journey found the planted hand-over bug that every single-spec
  case missed and named the right story; the code analysis had predicted it too. After the fix the project run passed in 11
  seconds with no worker, closed the bug, and the summary said "not ready" because the second journey still waits for a spec.
  Form validation: the correct, skipped, wrong-limit and screen-only developer tests all got the right status; 2 of 6 cases were left
  out; the new case for an uncovered limit found the planted bug. Reported tokens: analysis with the form check 167,175; risk
  cases + journey steps 128,862; smoke group 174,991 and the risk group 26,518 more in the same worker; 4L > 5L group of three
  133,155, then form case 19,972 and journey 26,224 more in the same worker. The two left-out cases save about 12,000 tokens
  (estimate from the measured cost per case): on a small form the gain is the gaps found, not the tokens.
- **Changed because of the trial:** journey steps are written by the test-case worker or the lead (a worker of its own cost about 92,000
  tokens for one small file); a point the spec has no rule for is an open question, not a test case; a case that checks more
  than its form points is kept; a scenario a journey walks gets no risk case; roles in a journey keep their own browser session;
  carried items are named in words, never by a step number.
- **`NOT_RUN` here:** a real project, a real login, a tester's own answer to the journey question, `--journeys iteration` and `--back`
  with real workers (self-test only), a developer test that is read as covered but fails.
- **Skill 1 (text only):** section 6 of the detailed plan is now a contract table like 5.1 and 8.1; the columns are unchanged. New
  advice: number the main steps and name every requirement ID of the path.
- **Registration:** skill 0 `references/testing-layout.md` (optional folder `Testing/Journeys/`), `README.md`, `CLAUDE.md`,
  `AGENTS.md`, `plugin/WHATS-NEW.md`.

### Unattended mode in skills 13, 4L, 5L and 3L (`--answers <file>`, `--unattended`)

User decision (2026-12-24): these four skills may be edited for this one purpose — the run-control lead (skill 18, the
entry above) starts them as workers after the tester approved its run plan and left. **Without the flags every skill behaves
exactly as before** (checked by script: each file minus its unattended text is byte-equal to the earlier file). No plugin
version bump: the release-notes line sits in the 5.0.0 section.

- **The answers file** — plain `key: value` lines, `#` comments, secret NAMES only: `approval`, `base_url_E{n}`,
  `env_class` (`test` | `staging` | `production`; anything else or absent is Production: no data change, no preparation),
  `env_notes`, `username_A{n}`, `login_A{n}` (`secrets {USER name} {PASSWORD name}` | `attended`), `data_changes`,
  `implementation_status`, `data_D{n}`, `report_folder`, `session_tag`, `learning_notes`, `recheck_failures` (13),
  `authorize_revision` (4L), `data_changes_tcs` and `credential_vars_A{n}` (5L).
- **`--unattended`** — never ask, never wait. A missing key takes its fixed default; a point that is never defaulted (an
  attended login, Production unknown, overwriting an approved document) costs only its own TCs (`NOT_RUN` / `SKIP` /
  `draft — not app-validated`, with the reason). Every applied default is listed on the last line of the final message:
  `Unattended defaults applied: point = default; …` — or `Unattended defaults applied: none`. A worker never prepares
  test data in this mode.
- **Skill 13:** new `references/unattended.md` (7,925 bytes) holds the whole table; `SKILL.md` 29,476 → 30,098 bytes
  (the pointer, one paragraph, one index row, `argument-hint`); `INPUT.txt` 16,494 → 17,452. With `report_folder` the
  run file has `results_root: "."` and the phase / bug numbers are local to that folder; `recheck_failures: yes` re-runs
  each FAIL once alone before the reconcile — the status stays FAIL, the re-check is text and one image, never an attempt.
- **Skill 4L** (lite): `SKILL.md` 16,151 → 17,766 bytes — one block before §3 and the `argument-hint`.
- **Skill 5L** (lite): `SKILL.md` 19,498 → 20,561 bytes — `--unattended` = `--pipeline`, always this PC, plus the answers
  file. In this mode each stage runs with `--reporter=line,json` into its own file under `qc-results/` (one config line),
  and the report lists them under `## Result files`: the test's entry in Playwright's result file is the evidence of an
  automated PASS. A stage that holds no test is skipped.
- **Skill 3L** (lite): `SKILL.md` 16,746 → 17,314 bytes — one paragraph at the end of §2 and a new `argument-hint`:
  no known time control or test interface → the `[HUMAN]` step; business ambiguity → no TC, an open question;
  spec-folder copy → no; an `APPROVED` document in the output folder → nothing written, `BLOCKED — approved document,
  not overwritten`.
- **Docs:** skill 13's reference count 11 → 12 in `CLAUDE.md`, `AGENTS.md` and `README.md`.
- **Checked:** the script check (91 points) and 14 trial runs on a throwaway local application — full answers file, empty
  file, a never-defaulted point, no flags, for 13 / 4L / 5L, and two runs of 3L. A real project, a real login and a
  published plugin are `NOT_RUN`.

### Skill 5L hosted scripts — `capacity.mjs hold release --token` counted its own command as the session

- **Fixed:** `hold release --token <t>` carries the token on its own command line, so the release command (and the shell
  that started it) was read as a live process of the session: the release answered "still running" (exit 1 with
  `--strict`) although the browser had ended. `releaseHold` now leaves the caller and its ancestors out of the token
  match (new parameter `self`); any other process that carries the token still holds the slot. Release by
  `--run-file` / `--session` was not affected. No contract change.
- **`selftest-capacity.mjs`: 27 → 28 cases** — case 28: the injected table (session open, another carrier of the token,
  a caller outside the chain, session closed) and the real command against the real process table.

### Skill 17 — spelling and grammar check, Arabic / English — `link-qc` 5.0.0 (plugin)

User decisions (2026-12-23). `SKILLS` holds 16 folders. No second plugin version bump: the release notes line sits in the
5.0.0 section of the entry below.

- **Added `link-qc-17-check-spelling-and-grammar-arabic-english`** (imported from a standalone "Arabic spell checker"
  skill that crawled a site with the Playwright MCP and wrote CSV + JSON + HTML). Changed for the suite:
  - **The language is the first question** — Arabic / English / Both (`--lang ar|en|both` answers in advance). English is
    checked like Arabic, with its own rules; the two have separate counts in one report.
  - **Code first.** The text comes from the project's translation and resource files and from text written in the
    templates (`references/text-from-code.md`): no browser, every string once, with file, line and key. The running site
    is opened only for a language the code cannot serve, or on `--source live|both`.
  - **playwright-cli, never the Playwright MCP** (`references/browser-cli.md`): probe, one session, one session hold
    through 5L's hosted `capacity.mjs`, attended login or secret names, a read-only breadth-first crawl (default 40
    pages). One command per page: `assets/page-text.js`, loaded with `run-code --filename`, returns the visible strings
    with their element kind and the new same-origin links, and does not return a string twice in one pass.
  - **Translation gaps** when both languages come from code: missing key, Arabic value left in Latin text, same text in
    both, placeholder mismatch — their own table and count, never findings.
  - **Report = Markdown + CSV**, no JSON and no HTML page: `SPELLING-REPORT-{scope}.md` in the fixed shape of
    `references/report.md` (findings `SP-{n}` with type, severity, priority, confidence `clear` / `needs review`, place,
    element, occurrences), in `Testing/Spell-Check/{scope}-{date}/` (created on first use — not in `TESTING_FOLDERS`, so
    no project gets a row for it).
  - Honest limits: judgment-based, no rule IDs; a language or part that was not checked is `NOT_RUN` with its reason;
    BLOCKED only when no selected language could be checked. Read-only on source code; files nothing in Azure DevOps.
  - No person, project or host name from the source skill; its Python-script history is dropped.
- **`scripts/report-to-csv.mjs`** (new, zero dependencies, self-contained): the only producer of the CSV copies —
  `SPELLING-REPORT-{scope}.csv` and, when there are gap rows, `TRANSLATION-GAPS-{scope}.csv`; UTF-8 with a BOM, CRLF,
  RFC 4180 quoting. It refuses a report whose header counts, IDs, vocabulary or cell counts disagree with its tables
  (`mismatches[]`); dry-run by default; `--strict` PASS 0 · MISMATCH 1 · BLOCKED 2. **`scripts/selftest.mjs`** (8 cases)
  is the **ninth harness** of the repository.
- **Skill 0:** `SKILLS` + the new folder; `LEARNING_MODEL_SECTIONS` + `### Spelling Check Model (skill 17)` (thirteen model
  sections; the learning template has it); counts "sixteen" in `SKILL.md`, `INPUT.txt`, `run-modes.md`, `skills-sync.md`,
  `project-learning-protocol.md`; `testing-layout.md` documents `Spell-Check/`; the playwright-cli user lists name skill
  17 (prose and script comments / hints — no logic change: the preflight warning for a missing playwright-cli is
  unchanged, because skill 17 works from the code without it).
- **Elsewhere:** both `sync-skills` commands, the skill 12 overlay (`SKILL.md`, `qa-pipeline.md` row 17), `README.md`
  (layout, section 17, harness list), `CLAUDE.md` / `AGENTS.md` (layout, the scripts section, `allowed-tools`, the
  password and capacity rules, the hard rule "language first, code first", nine harnesses), `plugin/WHATS-NEW.md`
  (one bullet in 5.0.0), `plugin/plugin.json` description.
- **Checked:** the nine harnesses and the plugin build; the page reader by hand through playwright-cli 0.1.21 on a local
  two-page Arabic site; a trial run of the skill on a small project with seeded mistakes (code source, both languages).
  `NOT_RUN` here: a crawl of a real site with a login, a consumer project, a published plugin.

### Skill 1 is the test strategy, setup is skill 0 — `link-qc` 5.0.0 (plugin)

User decisions (2026-12-23). `SKILLS` holds 15 folders. In every earlier entry below "skill 1" means setup.

- **Setup renumbered 1 → 0:** `link-qc-1-setup-qa-project-foundation` → `link-qc-0-setup-qa-project-foundation`
  (`SKILL_RENAMES`; the two older setup names point to the new folder too). Every path, command, script message and
  "skill 1" in the skills, both `sync-skills` commands, the plugin scripts, `README.md`, `AGENTS.md` and `CLAUDE.md`
  follows. Learning heading `### Setup Model (skill 1)` → `### Setup Model (skill 0)`, renamed in place by repair
  (`LEARNING_LEGACY_HEADINGS`). Skill 15's `Get-PatNotFoundGuidance` accepts the new and the old folder names.
  **Migration:** a project's old sync script reports its setup folder `MISSING-IN-SOURCE` but still updates
  `.claude/commands/sync-skills.md`; the next `/sync-skills` follows the new command, installs the 15 folders and
  removes the old ones. `origin/main` still carried the pre-2026-12-16 names, so this adds no extra run
  (`skills-sync.md`, `README.md` "Upgrading an older project").
- **Added `link-qc-1-create-risk-based-test-strategy`** (imported from `test-strategy-architect`): a risk-based
  `test-strategy.md` + `detailed-testing-plan.md` + `capability-assessment.md` in `Testing/Test-Strategy/`
  (`TESTING_FOLDERS.testStrategy`, manifest `paths.testStrategy`), learning section
  `### Test Strategy Model (skill 1)`, `INPUT.txt` added. Adapted to the suite: `name` = folder, `argument-hint`,
  `allowed-tools` = the two read-only hash commands; output folder from the manifest; reads the learning file before
  asking and writes back only confirmed answers; reads `docs/steering/` first (L3 values are confirmed facts, never
  overridden); `references/organization-skills.md` rewritten for the current suite (no retired skill, no version
  literal, the Workbench app as the publisher) with a table of the suite files it reads as evidence; neutral examples;
  Azure DevOps vocabulary, TEST-DATA status words and `{story} D{n}` data IDs; English unless `--lang ar`; input
  versions recorded as `sha256` + 12 characters so a later run detects a changed specification. The risk method, both
  templates' section numbers, the ID scheme and the versioning rules are unchanged.
- **The other skills read the plan — optional, never a gate.** One sentence, word for word, in the `SKILL.md` of 2, 3L,
  4L, 5L and 9 and in skill 13's `references/intake.md` §2c (+ `run-plan.md`): when `detailed-testing-plan.md`
  exists, the priority of each requirement comes from its section 5.1; none → `strategy: not used`; never a question,
  a stop or a write there. Skill 2 tags Critical / High criteria and cites strategy questions; 3L sets depth by priority
  (never fewer than one TC per acceptance criterion); 4L, 5L, 13 and 9 work Critical first. No TC field, tag, report
  shape or hash changed — the Workbench app needs no refresh. Lite sizes: 3L 16 231 → 16 746 bytes, 4L 15 810 → 16 151,
  5L 19 137 → 19 498.
- **Two frozen tables in the plan:** section 5.1 Traceability (the lookup above) and the new section 8.1 **Run sheet**
  (`Order | Wave | Skill | Scope | Priority | Runs after | Parallel with | Ready | Linked TA / E2E`, IDs `RS-###`).
  **Open item:** the run sheet has no reader yet — a run-control skill that starts the run skills in its order is a
  later change and takes the next free number.
- **Removed:** the helper skill `testing-strategy` (never in `SKILLS`; it was shipped in the plugin only with `--extra`).
- **Registration:** skill 0 counts, templates (`project-learning.template.md`, `qa-manifest.template.json`) and
  references (`testing-layout.md`, `validation-contract.md`, `project-learning-protocol.md`, `run-modes.md`,
  `skills-sync.md`), skill 12's pipeline overlay, both commands, `README.md`, `AGENTS.md`, `CLAUDE.md` (new
  "when changing the strategy lookup contract" list and the hard rule "the test strategy is never a gate").
- **Plugin `link-qc` 5.0.0** — MAJOR: the setup command is now `/link-qc:0-setup-qa-project-foundation`. Not published.
- `NOT_RUN` in this repository: a strategy run in a real project, a consumer `/sync-skills` migration, a published plugin.

### Skills 3, 4, 5, 7 and 8 retired — `link-qc` 4.0.0 (plugin), link-qc-16 3.0.0

User decision (2026-12-23): the full skills are removed from the source and the plugin; the lite skills stay and their
`SKILL.md` files did not grow (3L 16 309 → 16 231 bytes, 4L 15 893 → 15 810, 5L 19 163 → 19 137). Scripts and references that
other skills still call were moved, not deleted. Skill 4 was retired in a second step the same day: 4L reads nothing from
its folder, so nothing had to move for it.

- **Removed:** `link-qc-3-design-manual-test-cases`, `link-qc-4-validate-test-cases-live-in-app`,
  `link-qc-5-automate-and-run-playwright-tests`, `link-qc-7-publish-test-results-to-azure-test-plan`,
  `link-qc-8-sync-bugs-with-azure-devops`. `SKILLS` holds 14 folders; `SKILL_RENAMES` maps the five names and every earlier
  name of theirs (3b, 3c and `link-qc-4-validate-manual-test-cases-cli` included) to `null`, so the next
  `/sync-skills --apply` removes them from a consumer project. Consumer files (test cases, test data, review pages,
  reports, learning file) are not touched, and the learning-file headings `(skill 3)`, `(skill 4)`, `(skill 5)`,
  `(skills 7 to 9)` keep their names.
- **Gone with skill 4, no owner in this repository:** the review renderer `render-tc-review.mjs`, its harness (34 cases),
  fixtures and goldens, `assets/tc-review.template.html`, and the references `tc-format-contract.md`,
  `validation-states.md`, `html-page.md`, `open-questions.md`, `learning-file.md`, `patch-rules.md`,
  `test-data-resolution.md` and the rest of its `references/`. No skill renders a `TC-REVIEW-*.html` page, writes the
  Arabic strings sidecar or takes `--lang ar` for a TC page any more; the Link QC Workbench app shows test cases as pages
  from its own vendored copy of the renderer, now the only copy. The upload-button contract (`linkqc-upload://`) left
  with the renderer. Also gone: the full validator's `--scope` / `--full` handling, the re-validation rule for legacy
  `tool: mcp` stamps, the per-TC `content-sha256` / `req-sha256` freshness and the test-data resolution order
  (`e2e scenario → api → db → set directly → manual`).
- **link-qc-4L-validate-test-cases-live-in-app-lite:** unchanged by the retirement of skill 4 — the only validator now
  (one `SKILL.md`, playwright-cli, every TC on every run, no scripts, no page, no session hold). It still writes the
  learning section `### CLI Validation Model (skill 4)`, the header stamp `by 4 on …` and the TEST-DATA status
  `NOT CREATABLE`; a missing item is created only through the application's own screens.
- **link-qc-5L-automate-and-run-playwright-tests-lite:** a new `scripts/` folder HOSTS what other skills call by path —
  `capacity.mjs`, `ledger-exec.mjs`, `scan-lib.mjs`, the canonical `tc-hash.mjs`, their two harnesses and fixtures (moved with
  `git mv`). 5L runs none of them and its `SKILL.md` names none; only "skill 3" / "skill 8" wording changed. The session
  holds are taken by skills 13 and 9 only.
- **link-qc-13-run-manual-tests-with-playwright-cli:** the owner of the run-report renderer, harness, body template, fixtures
  and of `references/run-report.md` (moved from skill 5), and — since skill 4 is gone — the single owner of
  `assets/report-shell.template.html`, the report-shell kit and the twelve test-data principles (harness case 26, the
  shell mirror, removed: 37 cases in `selftest-run-report.mjs`; case 28 still compares `scan-lib.mjs` with 5L's copy).
  New rule: a report in another shape (5L's `## Run {n}`) is never rewritten — BLOCKED before any write.
- **link-qc-9-retest-fixed-bugs:** one route — every bug is retested through playwright-cli (`references/automation-rerun.md`
  deleted; `run-stage.mjs` / `impact.mjs` left `allowed-tools`). It owns `qc-contract.md` (single copy) and
  `md-to-azure.md` (moved from skill 8), takes the lease and the session holds through 5L's `capacity.mjs` and renders with
  skill 13's renderer. The Test Plan outcome push is gone; bugs reach Azure through the Link QC Workbench app, skill 9
  creates only incidental defects; a 5L report (`## Run {n}`) is never edited.
- **link-qc-16-create-azure-classic-playwright-pipeline 3.0.0 (MAJOR):** the stage run is removed — `pipeline-run.mjs stage`,
  `wait --run-file`, `scripts/lib/stage-bundle.mjs`, `assets/ci/lib/stage-run.mjs`, `references/stage-run.md`, self-test cases
  20-23 (20 cases now). Story runs for 5L and module runs are unchanged; case 9 reads `scan-lib.mjs` from 5L.
- **link-qc-1-setup-qa-project-foundation:** `lib.mjs` as above; the playwright-cli rows name skills 4L, 13 and 9, the
  `Execution limits` / `Coordination directory` rows the browsers of skills 9 and 13; self-test case 15 reads
  `capacity.mjs` from 5L (both folder names); references, templates and the Azure troubleshooting guide (now mirrored in
  skills 1, 2, 9 and 11) reworded.
- **Other skills (2, 3L, 6, 10, 11, 12, 15) and `/sync-skills`:** wording only — the designer is skill 3L, the validator
  skill 4L, the automation skill 5L; there is no `--revision` mode (a design change is a re-run of 3L with the corrections).
- **Mirrors left:** `scan-lib.mjs` (5L ↔ 13) and `azure-mcp-troubleshooting.md` (1, 2, 9, 11). Eight self-test harnesses
  run before a commit (skill 4's is gone).
- **Authoring tooling:** `tsconfig.json`, `package-lock.json`, the `typecheck` script and the devDependencies are removed —
  the only TypeScript they checked was skill 5's templates.
- **Plugin 4.0.0 (MAJOR):** 14 skills; one `WHATS-NEW.md` section covers all five retirements; not published.
- **Outside this repository, not done:** the Link QC Workbench still reads its vendored files from the deleted folders —
  point `sync-engines.mjs` at skill 13 (run-report renderer, body template, report shell, `scan-lib.mjs`, fixtures) and
  5L (`tc-hash.mjs`), and take the review renderer and its template out of the map: they have no source here any more and
  are the app's own files now.
- **Not verified here:** a consumer `/sync-skills`, a tester's plugin update, a real retest, a real 4L or 5L run (`NOT_RUN`).

### Skill 3L writes simple English — `link-qc` 3.1.0 (plugin)

Testers found the English of the lite test cases hard to read (2026-12-22, user request).

- **link-qc-3L-design-manual-test-cases-lite:** new *Wording* rule in §3 — sentences of about 15 words, common words, a
  description of one result (at most 12 words), one check per step, an Expected Result that does not repeat the steps, no
  AC / Q IDs or reasons inside a step; every check, value, exact message and token stays. The language-switch steps are shorter
  and no longer carry a "(label: to be captured live)" note; the template shows easy example lines. Other prose was
  tightened, so the file keeps its size. The document format is unchanged; existing documents are not rewritten.
- **Not verified here:** a full 3L run on a real story (`NOT_RUN`).

### Skill 5 can run on the team's Azure pipeline — link-qc-5 4.1.0, link-qc-16 2.2.0, `link-qc` 3.1.0 (plugin)

User decision (2026-12-22). Skill 5's own `run-stage.mjs` runs on the agent and its files come back, so Checkpoint B, impact
selection, healing and the report are unchanged; nothing is imported as "not applicable".

- **link-qc-5-automate-and-run-playwright-tests 4.1.0 (MINOR):** `--run-on local|azure`, `--allow-push`; the question joins the
  opening message (default this PC). New `references/azure-run.md`. On the pipeline with a test-class environment data-changing
  TCs are allowed without a question, with their exact IDs. `run-data.mjs report` writes a `Run on` line. Pre-approves
  `Bash(node *pipeline-run.mjs*)`.
- **link-qc-16-create-azure-classic-playwright-pipeline 2.2.0 (MINOR):** `pipeline-run.mjs stage`, `wait --run-file`,
  `scripts/lib/stage-bundle.mjs`, `assets/ci/lib/stage-run.mjs`, `references/stage-run.md`; self-test cases 20-23.
- **Not verified here:** a real Azure DevOps build, agent and Playwright run (`NOT_RUN`).

### Skill 5L runs unattended — `link-qc` 3.1.0 (plugin)

Testers start 5L at night and leave; it stopped on later questions (2026-12-22, user decision).

- **link-qc-5L-automate-and-run-playwright-tests-lite:** one question round before any file is written, then
  `AskUserQuestion` is never called; a table gives every open point its default. New flags `--pipeline` (no round) and
  `--env-class test|staging`. **Behaviour change:** data-changing TCs run without a question on a QC / test environment
  (create, edit, delete — what the TC describes); staging per TC, production / unknown never. A missing credential
  variable skips that role's TCs only; an unconfirmed selector or blocking ambiguity is `NOT_RUN` for that TC. Runs use
  pre-approved Bash forms only, `--global-timeout=540000` with a 10-minute tool timeout; `.auth/` is deleted by a
  `teardown` project. Report section `## Open questions`; the final message starts with the verdict. Prose tightened.
- **link-qc-12, `README.md`, `CLAUDE.md`, `AGENTS.md`:** the 5L description follows; the text about its removed engine is gone.
- **Not verified here:** a real night run and a real `claude -p` run need a consumer project (`NOT_RUN`).

### Skill 5L can run on the team's Azure pipeline — link-qc-16 2.1.0, `link-qc` 3.1.0 (plugin)

User decisions (2026-12-22): one pipeline per environment for the whole team; skill 16 stays a separate skill; 5L first.

- **link-qc-5L-automate-and-run-playwright-tests-lite:** `--run-on local|azure` and `--allow-push`; where to run, a missing
  pipeline or agent and the push consent are rows of the opening round, each with its default. On Azure the stages become
  `push` → `queue` → `wait`; healed TCs are queued alone; the report names the build. Pre-approves only
  `Bash(node *pipeline-run.mjs*)`.
- **link-qc-16-create-azure-classic-playwright-pipeline 2.1.0:** new `scripts/pipeline-run.mjs` and
  `references/story-run.md`. `run-playwright-ci.mjs` gains a story run (smoke → 30 % gate → positive → negative, no retries,
  secrets masked in the results, exit 3 when the application does not answer from the agent); module runs are unchanged.
  `build-definition.mjs` declares the `QC_STORY_*` variables except where Production can run, and accepts
  `environmentLabels`. Setup looks for the existing pipeline first, asks about the VPN, and records the pipeline in one
  learning-file line. An existing pipeline needs one approved update to accept story runs.
- **link-qc-15, link-qc-12, `README.md`, `CLAUDE.md`, `AGENTS.md`:** follow.
- **Not verified here:** a real Azure DevOps build, artifact download and agent (`NOT_RUN` — they need a consumer project).

### Every skill renamed to say what it does — `link-qc` 3.0.0 (plugin); link-qc-5 4.0.0, link-qc-15 2.0.0, link-qc-16 2.0.0

User decision (2026-12-16): the purpose part of each folder (and front-matter `name`) now names the action; numbers are
unchanged. `link-qc-1-generate-update-testing-structure` → `link-qc-1-setup-qa-project-foundation` ·
`2-review-requirements` → `2-review-requirements-for-testability` · `3-generate-manual-test-cases` →
`3-design-manual-test-cases` · `3L-…` → `3L-design-manual-test-cases-lite` · `4-validate-manual-test-cases-cli` →
`4-validate-test-cases-live-in-app` · `4L-…` → `4L-validate-test-cases-live-in-app-lite` · `5-test-run-automation` →
`5-automate-and-run-playwright-tests` · `5L-…` → `5L-automate-and-run-playwright-tests-lite` · `6-ui-testing` →
`6-audit-ui-against-design` · `7-sync-tc-status-to-azure` → `7-publish-test-results-to-azure-test-plan` ·
`8-sync-bugs-azure` → `8-sync-bugs-with-azure-devops` · `9-retesting` → `9-retest-fixed-bugs` · `10-white-box-testing` →
`10-audit-implementation-vs-requirement` · `11-discover-business-rules` → `11-find-undocumented-business-rules` ·
`12-adhd-output-style` → `12-adhd-friendly-chat-output` · `13-test-run-manual-cli` → `13-run-manual-tests-with-playwright-cli` ·
`14-visualplanner` → `14-visualize-plan-as-html` · `15-azure-self-hosted-agent-setup` → `15-setup-azure-devops-self-hosted-agent` ·
`16-azure-classic-playwright-pipeline` → `16-create-azure-classic-playwright-pipeline`.

- **All skills:** folders `git mv`-ed; every path, sibling reference and skill name in instruction text, scripts, fixtures,
  goldens, `README.md`, `CLAUDE.md` / `AGENTS.md` and `.claude/commands/sync-skills.md` follows. Skill 5's
  `assets/*.template.ts` keep their header comment unchanged on purpose (an installed helper is compared with its
  template's body hash; a comment-only change would mark every customised copy in consumer projects as outdated).
- **link-qc-1-setup-qa-project-foundation:** `lib.mjs` `SKILLS` renamed; `SKILL_RENAMES` maps the 19 previous folder
  names to the new ones (the next `/sync-skills --apply` removes a consumer's old folder once the new one is in place).
- **Versions:** the invocation name changed, so the versioned skills take a MAJOR bump — link-qc-5 4.0.0, link-qc-15 2.0.0,
  link-qc-16 2.0.0.
- **Plugin:** `plugin.json` 3.0.0 + `WHATS-NEW.md` section; testers now type e.g. `/link-qc:5-automate-and-run-playwright-tests`.
- **Not in this repository:** the Link QC Workbench app's `sync-engines.mjs` reads skill 3 / 5 files by folder path — point
  it at the new folders before its next refresh.

### The skills as a Claude Code plugin for the organization — `link-qc` 2.0.0 (plugin), with an update notice

Asked for by the user (2026-12-10): one install per tester, organization only, a notice of what changed, a simple
update. The skills are NOT moved or forked — the plugin is a build of `.claude/skills/`, and `/sync-skills` keeps
working for projects that use copies. No skill's `metadata.version` changed (no skill behaviour changed in a project
install).

- **New `plugin/` (authoring tooling, never synced):**
  - `plugin.json` — the manifest; its `version` is the plugin version (2.0.0: the library's 1.0.0 of 2026-10-27 still
    carries the pre-renumbering skills 3b / 3c / 4-publish).
  - `WHATS-NEW.md` — tester-facing release notes, one section per version; `hooks/whats-new.mjs` (SessionStart) shows
    the sections a tester has not seen, once per update (`systemMessage`), and is silent otherwise.
  - `build-plugin.mjs` — builds `~/.link-ai-pro/plugin-build/link-qc/` (outside the repository: a publish skips git-ignored files, and the build fails on an ignored out folder) from `lib.mjs` `SKILLS`: LF-normalised copies, project paths in
    instruction text rewritten to a `{suite}` token defined by a notice at the top of every `SKILL.md`, everything
    else byte-identical; verifies the result and fails on a version without release notes or a reference that does
    not resolve. `selftest-plugin.mjs` (7 cases). `commands/sync-skills.md` — `/link-qc:sync-skills`.
  - `npm run build:plugin` · `check:plugin` · `test:plugin`.
- **link-qc-1-generate-update-testing-structure:** the scripts decide the delivery from where they run
  (`lib.mjs` `scanPluginInstall`, `projectSkillCopies`). From a plugin: `scanSuite` reads the plugin's skills folder
  (`install`, `plugin`, `projectCopies` — new keys, `install: project` otherwise); `validate-setup.mjs` names the plugin
  version in `QA Skills` and replaces `Skills current` + `sync-skills cmd` with `Skill delivery` (WARN when the project
  still holds copies of our folders); `sync-qa-skills.mjs` fetches nothing and writes no skill folder or command
  (`install`, `projectCopies` in the payload) — the `.mcp.json` migration and `--tools` are unchanged. A project
  install behaves exactly as before. Self-test case 17 (18 cases). `SKILL.md` invariant 9, `skills-sync.md` "Plugin
  install", `validation-contract.md`, `INPUT.txt`.
- **Short skill names in the plugin (user decision, 2026-12-15):** the build ships every skill as
  `skills/{N}-{purpose}/` with the same front-matter `name` — `/link-qc:5-test-run-automation`, not
  `/link-qc:link-qc-5-test-run-automation`. Instruction text, the command file and the release notes follow
  (`renameSkills`; a skill typed as a command becomes `/link-qc:{N}-…`); new guards `skill-name-left` and
  `skill-name-clash`. The source folders, `SKILLS`, `SKILL_RENAMES` and `/sync-skills` are unchanged. Scripts stay
  byte-identical: `lib.mjs` reads a plugin's skill folder under either name (`SKILL_PREFIX`, `pluginSkillFolder`,
  `pluginSkillDir`; self-test case 17), and **link-qc-15 1.0.1** finds skill 1's `set-azure-devops-pat.ps1` under either
  folder name. Inside a plugin the harnesses' mirror cases report `skipped` (siblings are looked up by the full name).
- **Build guards found while publishing:** `--name` (the same build under another plugin name), `MAX_FOLDERS` 11 (the
  library refuses a path more than 12 folders deep — two maintainer-only fixtures of skill 5 are left out and listed in
  `omitted[]`), `skill-description-tag` / `skill-description-length` (the library refuses an XML-looking tag in a
  description — **link-qc-8-sync-bugs-azure:** `<page>` → `{page}` in the description), `nested-skill`.
- **link-qc-9-retesting:** the folder was nested inside `link-qc-6-ui-testing/` since 2026-12-03 (commit ed5eeb7), so
  `/sync-skills` reported it `MISSING-IN-SOURCE` and no consumer received its updates; moved back to
  `.claude/skills/link-qc-9-retesting/` (content unchanged; the Azure MCP guide is 8 identical copies again).
- **README, CLAUDE.md, AGENTS.md:** the plugin delivery, the release steps, the build rules.

### Spec version recorded in the TC document (alert only) and an optional copy of the test cases in the spec folder

Two additions asked for by the user (2026-12-10). Both are prose rules — no script, renderer, golden or TC hash changed
(the review renderer ignores the two new header lines; checked on the sample fixture: same gate, same warnings).

- **link-qc-3-generate-manual-test-cases, link-qc-3L (lite):**
  - New header line `Source version: {source} — {version}[ ; …]` — each source read as the requirement and its version
    (project file: `sha256` + first 12 characters of the file hash; Azure DevOps story: `rev {n}`; otherwise `not
    versioned`). Written on a fresh design and an existing-TC update; `--revision` never rewrites it. A run over an
    existing document shows a warning when the spec changed since.
  - New **export gate**: when the source is a spec FILE in the project outside the QA tree AND the precedent scan finds
    test-case markdown in another spec folder of the project (no hit → never asked, no copy), ONE question — also copy
    `TEST-CASES-{feature}.md` and `TEST-DATA-{feature}.md` into `{spec folder}/test-cases/`? `--export-to-spec
    [<folder>]` / `--no-export-to-spec` answer in advance; the answer is saved in the learning file; "no" / pipeline /
    no spec folder = unchanged behaviour (manual test-cases folder only). The copy starts with an `EXPORTED COPY —
    source: …` marker line, is recorded in the new header line `Spec-folder copy:`, is written last and never
    overwrites a file that is not its own copy. Write scope (invariant 9) extended by exactly those two files.
  - `allowed-tools` (skill 3): `Bash(sha256sum *)`, `Bash(shasum -a 256 *)` — read-only, for the hash.
- **link-qc-4-validate-manual-test-cases-cli, link-qc-4L (lite):** spec-version check at intake (`intake.md` §2b,
  invariant 19) — a warning in the first and the final message, never a question, a block or a state change; the
  per-TC `req-sha256` freshness is unchanged. An existing spec-folder copy is refreshed after a patch
  (`patch-rules.md` §4b) — never created. A path to an exported copy is redirected to its source. The two header
  lines are never written. Same two hash commands pre-approved.
- **link-qc-5 3.5.0 (MINOR), link-qc-5L (lite), link-qc-13-test-run-manual-cli:** the same spec-version check at
  intake — one warning line (first message, `### Deviations`, final message), never a gate, never a pipeline stop,
  never a changed verdict; an Azure DevOps entry is compared by skill 5 only under `ado_mode = linked`. An exported
  copy is never the input. The return's `TC document` / `Source document` line carries the result. Hash commands
  pre-approved in 5L and 13 (skill 5 already has `Bash`).
- **link-qc-9-retesting:** the same warning for the documents of the TCs it retests (step 1); never a BLOCKED, a
  route change or a verdict.
- **Docs:** README (skill 3 section, *Shared conventions*), CLAUDE.md (two hard rules, the TC-contract list,
  `allowed-tools`), the INPUT files of skills 3, 4, 5 and 13.
- **Limits:** a spec file holding several stories changes for all of them when any story changes — the warning names
  the FILE. Skills without Azure DevOps access report an Azure DevOps source as `not checked`. An *approve now* by
  skill 5 / 13 is not mirrored into a spec-folder copy (the next skill 3 / 4 write refreshes it).

### Two new skills — 15 the self-hosted pipeline agent, 16 the Classic pipeline for the automation

User decision, 2026-12-03. Both are optional, beside the chain and gate nothing. The sync set is nineteen folders; `/sync-skills`
(and skill 1 Mode B / C / new) downloads both.

- **link-qc-15-azure-self-hosted-agent-setup 1.0.0 (new):** the Windows machine Claude Code runs on becomes an Azure DevOps
  self-hosted pipeline agent — machine check, PAT discovery, pool list / create, verified download (SHA-256 + signature),
  Windows service, online check, troubleshooting, removal, setup report outside the project. PowerShell 5.1; a confirmation
  before every change. Reads the suite's PAT: `AZURE_DEVOPS_PAT`, `AZURE_DEVOPS_PAT_B64` and the `.mcp.json` `azure-devops`
  entry (the attachments entry skipped); `ConvertFrom-EncodedPat` accepts skill 1's stored `base64(":" + PAT)` form; a missing
  PAT → skill 1's `set-azure-devops-pat` first. Extra PAT scope: Agent Pools (Read & manage).
- **link-qc-16-azure-classic-playwright-pipeline 1.0.0 (new):** creates / validates / maintains an Azure DevOps CLASSIC build
  pipeline for the Playwright automation — variable group per environment, TestModule, first run without retries, reruns of
  failed tests behind a threshold, Tests tab + HTML report artifact, Production gate per run; commits `{automation root}/ci/`.
  `scripts/lib/pat.mjs` reads the suite's PAT on cloud and self-hosted entries (`toRawPat` — the stored encoded form is no
  longer encoded twice; org from `AZURE_DEVOPS_ORG_URL` on a self-hosted server; `--api-version` passed through).
  `references/suite-automation.md` is the CI profile of skill 5's automation: `PW_HEADLESS=1`, Chrome on the agent, ONE shared
  config, stages `@setup` → `@run:parallel` → each `@run:serial-{group}`, `E{n}` / `A{n}` variable names, runner `PW_*`
  variables never mapped (`inspect-repo.mjs` `runnerEnv`), data-changing `[API]` / `[DB]` tests never in a pipeline,
  passed-after-rerun = a finding. New harness `scripts/selftest.mjs` (10 cases, no network; case 9 keeps the `ci/` scripts readable by skill 5's code scanner —
  quotes inside their regex literals are written `"` / `'` / ```, scan output unchanged). No project, organization, pool or
  variable-group name is a default; examples and fixtures are placeholders only.
- **Both call Azure DevOps by REST with the PAT** — a documented exception (no MCP tool registers an agent or creates a
  Classic definition). Skills 7-9 stay MCP-only.
- **link-qc-1 (setup / sync):** `SKILLS` + both names (`19/19 skill folders`); `/sync-skills` wording "1-16, 3L, 4L and 5L";
  `testing-layout.md` — optional `Automation/ci/` row (written by skill 16, never by setup) and both skills beside the chain;
  `toolchain.md` — an agent on a tester's machine is outside the worker ceiling and the lease; `mcp-setup.md` — the extra PAT
  scopes. No `SKILL_RENAMES` entry (neither was released under another name), no learning-file section, no manifest key.
- **link-qc-5 3.4.3 (PATCH):** wording only — "Pipeline" mode is not an Azure DevOps pipeline (skill 16); `ci/modules.json`
  is a reference the config inventory finds and is rewritten to the shared config on consolidation; a pipeline agent on the
  machine is outside the ledger and the lease. `INPUT.txt` version line brought in step. No flag, script, schema or gate changed.
- **link-qc-5L:** environment values and credentials stay behind variable names (a pipeline feeds them from variable groups).
- **link-qc-7:** a build pipeline's Tests tab is never a source of TC outcomes.
- **link-qc-9:** `coordination.md` — the same agent-outside-the-lease note.
- **link-qc-12:** both skills in the pipeline overlay (beside the chain) and two rows in `qa-pipeline.md`.
- **Docs:** `README.md` (tree, flow, sections 15 / 16), `CLAUDE.md`, `AGENTS.md` (count, layout, scripts section, harness list).

### Publish skill deleted — the validator is skill 4, the lite twins are 3L / 4L / 5L

User decision, 2026-12-03. Entries below this one were written before the renumbering and keep the names in force
then: "3c" = skill 4, "3c-lite" = 4L, "3-lite" = 3L, "5c" = 5L, and "skill 4" there = the deleted publish skill.

- **Deleted:** `link-qc-4-publish-test-cases-azure` (SKILL.md, INPUT.txt, references, `ado-sync-plan.mjs`,
  `selftest-ado-sync.mjs`, its `tc-hash.mjs` copy and fixtures). Publishing Test Cases to Azure DevOps is done by the
  Link QC Workbench app only; the skills call it "the publisher" and only READ `ADO-MAP.md`.
- **Renamed folders (and front-matter `name`):**
  `link-qc-3c-validate-manual-test-cases-cli` → `link-qc-4-validate-manual-test-cases-cli`,
  `link-qc-3c-validate-manual-test-cases-cli-lite` → `link-qc-4L-validate-manual-test-cases-cli-lite`,
  `link-qc-3-generate-manual-test-cases-lite` → `link-qc-3L-generate-manual-test-cases-lite`,
  `link-qc-5c-test-run-automation-lite` → `link-qc-5L-test-run-automation-lite`. Rule: a lite twin carries its main
  skill's number + `L`. The sync set is seventeen folders.
- **link-qc-1 (setup / sync):** `SKILLS` updated; `SKILL_RENAMES` maps every old folder to its new one and the three
  publish-skill names to `null` — RETIRED: never downloaded again, removed from a consumer project by the next
  `/sync-skills --apply` (at once, no replacement needed; `planReplace`, `sync-qa-skills.mjs`, the `validate-setup.mjs`
  legacy row "retired, no replacement"). Learning headings: `### CLI Validation Model (skill 4)`,
  `### Publish Model (Azure DevOps)`; the old headings are in `LEARNING_LEGACY_HEADINGS`. `17/17 skill folders`.
- **link-qc-3 / link-qc-4 (mirrored):** the validator stamps `by 4 on …`; the renderer still reads `by 3c` and
  `by 3b` stamps (existing documents keep rendering); the page footer no longer names a publish skill; goldens
  regenerated; self-test case 20 covers the new and the legacy stamp.
- **link-qc-5 3.4.2 (PATCH):** `scripts/tc-hash.mjs` is now the ONE canonical copy (harness case 13 fails on a second
  copy); wording only elsewhere — no flag, script, schema or gate changed.
- **link-qc-2, 6, 7, 8, 9, 11, 12, 13, 3L, 4L, 5L:** references to the publish skill removed or reworded; the Azure MCP
  troubleshooting guide is mirrored in eight skills (was nine); `qc-contract.md` re-copied to 7 and 9; skill 12's
  pipeline overlay lost its publish row.
- **Docs:** `README.md`, `CLAUDE.md`, `AGENTS.md`, `/sync-skills`.
- **Link QC Workbench app (separate project):** refresh its vendored engines — `tc-hash.mjs` now comes from skill 5,
  `ado-sync-plan.mjs` is no longer in this repository, and `render-tc-review.mjs` changed.

### Bug-producing skills (13, 5, 5c, 3c, 3c-lite, 6) — the Azure bug ledger is compared at the end of a run

User decision, 2026-12-03. A manual run that found new bugs and resolved others left `ADO-BUG-MAP.md` behind: the
bugs were then filed and closed in Azure outside skill 8, so the ledger had no rows for the new items (a later
Workbench upload would have filed them a second time) and still showed `open` for the resolved ones.

- **link-qc-13-test-run-manual-cli:** step 12 compares the bug file with `ADO-BUG-MAP.md`, read only
  (`references/run-report-manual.md` §5a): **not in Azure** · **close pending** · **reopen pending** · **ledger
  behind**, reported on a new `**Azure bugs:**` line of the final message with the next step (skill 8 md → Azure, or
  the Workbench's *Upload bugs*). The downstream contract now also names `ADO-BUG-MAP.md` as never written, and an
  Azure bug write asked for in the session goes through skill 8 — never a direct Azure DevOps write; when it was done
  anyway, the work-item IDs go into the ledger before any upload.
- **link-qc-5-test-run-automation:** the same rule as `references/run-report.md` §5a (the `<ado_closeout>` touches
  test cases and the story only) and an `Azure bugs` bullet under *Needs attention* in `references/structured-returns.md`.
- **link-qc-5c-test-run-automation-lite:** the same rule in §9 after the bug format, and an `Azure bugs:` item in the
  §10 final message.
- **link-qc-3c-validate-manual-test-cases-cli:** item 5b of `references/patch-rules.md` §6 compares the Potential Bugs
  (`PB-n`, `Source` = the TC document) with the ledger; an `**Azure bugs:**` line in the structured return; the
  downstream contract names the ledger as read only.
- **link-qc-3c-validate-manual-test-cases-cli-lite:** the same for `PB-n` in §5 and the §6 final message.
- **link-qc-6-ui-testing:** Step 8 adds one `Azure bugs` line for the report's `Bug #n` (`BUG-{nn}` in the ledger) when
  the page's story has a ledger.
- Skill 9 already updates Azure through skill 8's recipes and keeps the ledger — unchanged.

### link-qc-3-generate-manual-test-cases-lite — the second language is checked inside the same TC

User decision, 2026-12-03. The lite designer used to write each scenario in the primary language only and add a `b`
variant for a few language-dependent results, so most TCs — validation and smoke included — never touched the second
language.

- **link-qc-3-generate-manual-test-cases-lite:** when the spec or the learning file state a second language, every smoke
  TC, every TC that asserts a displayed text and every other UI TC carries a **language pass** in the same TC
  (`Locale: en + ar`, primary first): switch the language → re-check the asserted text (text / validation TCs, repeating
  only the trigger) or the key function (smoke / functional TCs) → switch back to the primary language. One sign-in and
  one journey prove both languages, so the automation does not run a second test per language. No pass for a TC without
  a screen (`[API]` / `[DB]` only) or a long-wait `[HUMAN]` TC; a text that appears only after an unrepeatable action is
  covered once per distinct message in one extra second-language TC (`b`), not one per scenario; a data-driven TC
  re-checks each distinct message once. The header's `Total test cases` and `Patterns applied / skipped` lines, the
  coverage rule and the final message report the language pass. Format unchanged — `Locale` is the same field, a
  merged value is new; skill 3 (full) keeps its one-TC-per-locale rule.

### Skill 3b retired — 3c is the only live validator; skill descriptions shortened

User decision, 2026-12-03. The `link-qc-3b-validate-manual-test-cases` folder was already deleted from the repository;
every list, mirror, contract and prose reference now follows.

- **Skill 1:** `SKILLS` drops 3b (19 → 18 folders; `QA Skills` 18/18). `SKILL_RENAMES` maps both
  `3b-validate-manual-test-cases` and `link-qc-3b-validate-manual-test-cases` to `link-qc-3c-validate-manual-test-cases-cli`,
  so `sync-qa-skills.mjs --apply` removes a consumer's 3b folder once 3c is in place and `validate-setup.mjs` reports it as
  legacy. `LEARNING_MODEL_SECTIONS` drops `### Validation Model (skill 3b)` (12 → 11); an existing section in a consumer's
  learning file is left in place and still read by 3c / skill 3. The learning template's 3c section takes over 3b's notes.
  Prose of `SKILL.md`, `INPUT.txt` and the references updated.
- **Skills 3 and 3c (mirror):** the mirror set is now two folders (`MIRROR_SKILLS` = 3, 3c; banners say "Edit both").
  The renderer's chrome strings point to 3c (`val_none`, `s_log_note`, footer, banner — EN and AR); it still parses a
  legacy `by 3b on …` stamp so older documents render. Goldens regenerated (banner and string changes only).
- **Skill 3c:** no longer the "evaluation twin of 3b": COMPARISON mode, `references/cli-vs-mcp-comparison.md` and
  `assets/validation-comparison.template.md` removed; the `comparison/` output folder is gone from the write scope;
  invariant 17 / step 7b / `patch-rules.md` §1b renamed "Legacy evidence" — a `tool: mcp` or keyless stamp is still
  re-validated and replaced, never asked about; the `SHARED-3B-3C` markers in `test-data-resolution.md` removed.
- **Report shell (skills 3, 3c, 5, 13):** banner now lists four folders; goldens of 3, 3c, 5 and 13 regenerated.
- **Skill 5 (link-qc-5 3.4.1, PATCH):** wording only — references, `INPUT.txt`, the run-report template comment, the
  renderer's kit comment and the run-report harness's sibling list.
- **Skills 4, 6, 7, 10, 11, 12, 13, `/sync-skills`:** every "3b / 3c" reference now names 3c; skill 12's overlay drops the
  3b scope-gate example and table rows.
- **Descriptions (Agent Skills 1024-character limit):** shortened, trigger phrases kept — skill 2 (4167 → 1020),
  13 (3253 → 1020), 11 (2162 → 1015), 4 (2081 → 929), 9 (1551 → 805), 5 (1528 → 935), 3c (4046 → 1008). Skill 3-lite's
  description now names `link-qc-3-generate-manual-test-cases` (it named a non-existent `-exp` folder).
- **README, CLAUDE.md, AGENTS.md:** 3b sections removed; 3c described as the validator.

### The two lite skills join the sync set (names and numbers unchanged)

- **Skill 1:** `SKILLS` in `lib.mjs` gains `link-qc-3-generate-manual-test-cases-lite` and
  `link-qc-3c-validate-manual-test-cases-cli-lite` (17 → 19 folders). Both folders were in the repository since the
  previous push but in no list, so `/sync-skills` never copied them and `--only <name>` ignored them. No folder is
  renamed or renumbered and no `SKILL_RENAMES` entry is needed. A project that has not synced yet shows `QA Skills`
  17/19 until its next `/sync-skills`. The sync-set wording reads "1-14, 3b, 3c, 5c, 3-lite and 3c-lite" (skill 1
  `SKILL.md`, `INPUT.txt`, `run-modes.md`, `skills-sync.md`, `validation-contract.md`, `testing-layout.md`,
  `/sync-skills`, README, CLAUDE.md / AGENTS.md).
- **link-qc-3-generate-manual-test-cases-lite** (new in the sync set): manual test cases designed in one pass from one
  `SKILL.md` — no renderer, no HTML page; the same `TEST-CASES` / `TEST-DATA` format skills 3c, 4, 5 and 13 read; it
  writes its answers under skill 3's learning section. Description typo fixed ("one pass").
- **link-qc-3c-validate-manual-test-cases-cli-lite** (new in the sync set): live validation of a TC document through
  playwright-cli from one `SKILL.md` — no MCP, no scripts; patches the same files in place; skill 3c's learning section.
- **Skill 12:** the pipeline overlay has rows `3-lite` and `3c-lite`.

### Skill 5 (still 3.4.0 — unreleased): three harness failures fixed

- **link-qc-5-test-run-automation**
  - `parallel-plan.mjs` — a shared-state call (a reset endpoint, the server clock) inside a ONE-LINE function or method
    was read as module-level code, so every test importing that file ran alone ("at module load, for every importer");
    a site is now placed by its line against each function's line span. A unit that already ran alone for another
    reason dropped the reset from its claims; a shared-state barrier is now kept beside the earlier claim, so the TC's
    reasons and `readiness.conflicts_brief[]` name it. `selftest-parallel-plan.mjs` case 15 passes (it could not load
    before: a quoting error in the harness).
  - `check.mjs` (`complianceSlots`) — the opening sweep's process listing may use at most half the `--max-wait` budget
    (a listing of several seconds used all of a short budget, so a free slot was reported BLOCKED), and a budget that
    runs out before a reservation attempt still names the holders, read from the ledger (`alive: null`).
    `references/compliance-checkpoints.md` says so.
  - `selftest-scratch.mjs` — two cases depended on the machine: case 12's stub Playwright now has a `package.json`
    (a real `@playwright/test` in the user's home folder, above the temp folder, was found instead), case 13 bounds the
    ceiling at 2 in its own `config.json` (two held slots fill the ceiling only where Auto is 2; the start floor is 4).
    No script change.

### link-qc-5c lite — Checkpoint A checks this run's code only

- **link-qc-5c-test-run-automation-lite** — `SKILL.md` §5: Checkpoint A's scope is the files the run created or
  edited (specs, page objects, fixtures, helpers, config); untouched code is never checked or fixed. The compile
  still runs on the project, but only errors in a scope file (or caused by the run's change) count — an older error
  elsewhere is one Deviations line. The forbidden-call grep now also covers the run's own page objects and helpers.
  Checkpoint A runs once, before the first run: it is no longer repeated after a heal (§7 goes straight to the
  impacted re-run).
  - **A checkpoint never ends the run `BLOCKED`** (§5, §8, §9, §10): a failing check is repaired first (at most 2
    attempts). What cannot be repaired is reported, not blocked — at Checkpoint A the tests it touches are `NOT_RUN`
    with the reason and every other test runs; at Checkpoint B the item says what is missing (`Screenshot: not
    captured — {reason}`). The report is always written and opens with a **Problems block** directly under the title
    (checkpoint and check, what is wrong, what it affects, what was tried, what the user must do); the final message is
    `## COMPLETED WITH PROBLEMS`, never `AUTOMATION COMPLETE`. `BLOCKED` remains only for a run that never started
    (Playwright not installed, the user answered "stop"); `ENVIRONMENT_BLOCKED` is unchanged. The block is a
    blockquote without `**label:**` fields, so the Link QC Workbench's `lite-report.mjs` still reads the header below it.

### The Azure upload app leaves this repository — Link QC Workbench is its own project (was skill 15, never released)

- **Removed: `link-qc-15-upload-test-cases-azure-direct`** (user decision, 2026-11-30: it is an app, not a skill). The
  uploader, the Link QC Workbench (`LinkQC-Upload.exe`), its tests and its exe build moved to the separate project
  **LinkQC-Workbench**. The skill was never pushed from here, so no consumer has it: no migration, no `SKILL_RENAMES`
  entry. That project holds copies of skill 3's and skill 5's renderers and templates and of skill 4's two decision
  scripts, recorded by hash and refreshed with its `scripts/sync-engines.mjs --from <this repository> --apply`.
- **Skills 3 / 3c (mirrored; the 3b folder is not in this working tree):** the TC review page gains an **Upload to
  Azure DevOps** button at the top of the Test cases section. It carries the source file name only and opens
  `linkqc-upload://open?page=…&tc=…`, which that app turns into its upload dialog with the document filled in; a hint
  appears when nothing opens. No path is rendered, the shared report shell is unchanged; chrome strings `b_upload` /
  `b_upload_hint` (EN + AR), `html-page.md` §7d, self-test case 33, the four goldens regenerated.
- **Skill 1:** `SKILLS` is back to 17 folders; the sync-set lists read "1-14, 3b, 3c and 5c" again.
- **Skill 12:** the pipeline overlay has no row 15.
- **Repo (authoring only):** root devDependencies `esbuild` + `postject` and the `dist/` ignore rule removed (they
  served only the exe build); README and CLAUDE.md / AGENTS.md describe the app as a companion project; twenty-nine
  self-test harnesses.

### Automation run (skill 5 3.4.0, 5c lite 1.7.0): the playwright-cli healing is automatic

User decision 2026-11-17 — replaces the optional offer of 3.3.0 / 1.6.0 (below). Both engine copies; nothing always-loaded
grew (5c still 3981 tokens); no model step on a run where no TC qualifies.

#### link-qc-5-test-run-automation 3.4.0 and link-qc-5c-test-run-automation-lite 1.7.0
- **New script `cli-heal.mjs`** (skill 5 `scripts/`, 5c `engine/scripts/` — byte-identical) decides the trigger and keeps the book
  `artifacts/progress/cli-heal.json` (`skill5-cli-heal/2`): the same TC FAILED in two CONSECUTIVE commands of the active story
  run — across stages and phases, one failure per stage call (the alone re-check and burn-in repeats never count twice, so
  the normal fix has already failed once). A PASS ends the count; a failure under another definition of the TC (the summary's
  new `tc_def`, tc-hash), a superseded attempt, an archived run and INCOMPLETE / NOT_RUN / SKIP never count. One healing cycle
  per TC per story run (was: one offer per phase).
- **The stage payload's `cli_heal` (5c `cliHeal`) is now a directive**: the model heals after that stage call and before the
  next stage, without a question — `start` (refused while a stage runs or another heal holds the automation root's lock) →
  classification from the evidence (only an automation defect is healed; an application defect, an environment failure or an
  unclear cause is recorded skipped and the failure stands) → one Chrome look under a capacity session hold → the smallest
  test-code fix (a file outside the automation root is refused) → `record` → Checkpoint A refresh, `impact.mjs select` and the
  re-run of every affected TC, inside the existing ≤ 2 heal iterations. 5c: the new command `lite heal`.
- **The book decides the result**: after a recorded fix the TC's next verdict gives `Automation healed` or `Healing failed`;
  earlier attempts, errors and screenshots stay; the TC's status is always its latest attempt, so Overall, XFAIL, Checkpoint B
  and acceptance are unchanged. `run-data.mjs report` writes the `- **Automation healing:**` bullet of the phase's `### Run`
  (healed · failed · skipped with the reason) — no new TC status.
- **Never blocking:** no playwright-cli, no sign-in with the existing secrets, no free slot or a busy code base → skipped on
  record (no key in the payload), retried on a later failing command; never an install, a question or a wait.
- Self-tests: new `selftest-cli-heal.mjs` (12 cases: same phase, across phases, across stages, PASS reset, superseded /
  archived / older definition, application defect / inconclusive, no tool / no sign-in, healed, failed with evidence kept,
  one cycle, safety beside a running stage and another heal, the CLI); `selftest-run-stage` 42 (end to end through two stage
  calls) and 43 (the 4-worker start on scarce memory and on a small busy host, end to end); `selftest-run-report` 38 (XFAIL
  and `## Overall` / `### Workers` — dedicated renderer case, mirrored to skill 13); `selftest-lite` 41. What the model does
  between `start` and `record` (the investigation and the fix on a real project) stays NOT_RUN in this repo.

### Automation run (skill 5 3.3.0, 5c lite 1.6.0): report / Checkpoint B defects from a real run, aggregated report, 4-worker start, failed-only screenshots, optional playwright-cli investigation

Found on a 16-TC story run with `link-qc-5c-test-run-automation-lite` 1.5.1; fixed in BOTH engine copies (skill 5's
`scripts/` and 5c's vendored `engine/scripts/` — different code, each edited in place). User decisions 2026-11-16.

- **link-qc-5 3.3.0 / 5c 1.6.0 — defects.**
  - *Watchdog stops without an attempt:* `run-stage.mjs` now writes `attempt` / `command` on every `watchdog_events[]` entry
    (and `stage` / `group` / `attempt` on the watchdog / ceiling `timeout_events[]`); `run-data.mjs` keys an event by its
    attempt (`elapsed_ms` for an event recorded without one) and `judge` matches by `attempt` or `elapsed_ms`. Two stops of
    one test at one step are two events, classified — and, in 5c, superseded — one by one; check 48b can clear.
  - *Retained records listed after their teardown:* the data ledger (`dataLedger()`, run-stage `data_ledger`) is replayed
    by each line's `at`, never in file-name order.
  - *Checks judged other phases:* `loadSummaries(resultsRoot, phase)` and `cumulativeOf(progressDir, phase)` read only the
    run's phase (the progress folder is shared by all phases) — 16b / 54 / the totals / the smoke gate no longer see earlier
    phases' attempts; 5c's supersession also applies to 16b and 54.
  - *Expected failure counted as passed:* a TC whose attempt of record is a `test.fail()` that failed as expected is
    `XFAIL` — run file `totals.expected_failures`, an optional `Expected failure` column (Stages, Run history),
    ` · {n} expected failure` in the results lines, a tile on the page; never in "passed". Renderer vocabulary + checks
    extended (optional exactly like `Partial`: no golden changed). Outcome, smoke gate and acceptance unchanged.
  - *"parallel ×5" although 1 worker ran:* the `Headed / workers` bullet shows what RAN per stage and the ceiling
    (`yes / smoke ×1 · positive ×4 (ceiling 5)`), from the stage summaries.
  - *Coverage:* a soft warning when a requirement is `Missing` / `Partial` while a TC mapped to it is `Fully Covered`.
- **Aggregated report** (script-written, no model step): `## Overall` — the latest status of every TC across all phases,
  with phase, stage and worker, recomputed and checked by the renderer (a disagreement is a MISMATCH); `### Workers` — one
  row per worker of every command; `attempts[].worker` / `attempt_id` in the run file. Skills 9 and 13 update the Overall
  row of a TC they change (`report-update.md`, `run-report-manual.md`).
- **Workers start at 4; a capacity reading never stops a run** (replaces "start at 2", the one-worker floor and
  `insufficient capacity → BLOCKED`): `capacity.mjs START_WORKERS = 4` — the Auto ceiling is never below it (a configured
  limit still lowers it), the first 4 workers are never refused, lowered or paused by a memory / CPU / pressure reading, the
  ramp starts at min(4, ceiling) and reads the host only to go above; a small host is a warning. Unchanged: serial without
  the independence proof, −1 on interference / throttling / crash, waiting for a slot ANOTHER live run holds, the lease.
  Skill 1's mirrored constants follow (`CAPACITY_START_WORKERS`, fallback 4).
- **Screenshots: failed TCs only by default** (skill 5; 5c already): `deliveryOf`, `screenshotPolicyOf` / `PW_SCREENSHOTS`,
  the evidence helper. The delivery question stays with that default first; a pipeline run is html + failed; `--screenshots
  all|none` and skill 9's `--screenshot-policy all` still override. A failed attempt keeps and owes its image even when a
  later attempt passes (check 18, per attempt).
- **Fresh start:** `run-data.mjs archive --results-root <dir> [--label] [--write]` and `lite.mjs archive … [--yes]` /
  `init-run --fresh` move a story's run state, report set, screenshots and logs into
  `{automation root}/reports-archive/{story}/{stamp}[-label]/` (dry run by default, refused while a stage looks live);
  `lite init-run` also counts the published report's `## Phase N` headings.
- **Optional playwright-cli investigation (superseded by 3.4.0 / 1.7.0 above — now automatic):** a TC that failed in two commands of a phase is OFFERED once
  (`cli_heal` in the stage payload, 5c `cliHeal`) — only when playwright-cli is already installed; no key → no action,
  never an install, a question or a wait. The procedure is an on-demand reference (skill 5
  `references/cli-investigation.md`, 5c `references/cli-heal.md`): automation defects only, Chrome, one capacity hold,
  the smallest test-code fix, validated by the normal impacted re-run inside the existing heal iterations; Heal Log rows
  accept `investigation: "playwright-cli"`. 5c pre-approves the two `playwright-cli` forms.
- **5c context cost:** always-loaded text 3984 → 3981 tokens; every new rule lives in a script or an on-demand file.
- **Harnesses:** new cases — run-data 16-22, run-stage 42, capacity 9 (floor), lite 40; expectations updated for the new
  defaults (run-stage 33, lite 13c / 19 / 19b, parallel-plan 1). `selftest-parallel-plan.mjs` had a syntax error at HEAD
  (line 435, a doubled quote) — fixed; with it running, its case 15 fails as it did before these changes (not addressed
  here), like `selftest-scratch` 12 / 13 and `selftest-check` 21 on the authoring machine.


### Pilot — mechanical steps of skills 4 and 10 on a cheaper model (same result, measured before it spreads)

- **link-qc-10-white-box-testing:** new 2.0 — the repo-wide search of Phase 2 (2.1 steps 1-3 and 5, the locating half of
  2.2) may go to ONE read-only subagent on `sonnet` that returns a `file:line` table; tracing, the Implementation Map and
  Phases 3-5 stay on the session's model. A term without hits is NOT FOUND only after the skill re-ran the fallback
  searches itself; no Agent tool, a small repository or an unusable return → inline as before. The report notes
  `Code search: delegated | inline`.
- **link-qc-4-publish-test-cases-azure:** new `<delegated_reads>` — the remote read (step 0) and the read-back (step 3c)
  may go to ONE subagent each on `sonnet`, reads only, writing `remote.json` / `readback.read.json` in the contract's §2
  shape. A file is accepted only when its keys are exactly the TC-IDs asked for and the skill's own read of the first and
  last work item equals it; otherwise it is discarded and read inline. The plan, every write, `verify`, the retry and the
  outcome are unchanged and stay on the session's model. The return gains a `Bulk reads:` line.
- Measure with skill 5's `profile-run.mjs --transcript` on the same story before and after (subagent tokens are counted
  apart); nothing else changes until the numbers say so.

### Skills 13 and 14 join the sync set — the manual CLI run renamed from 5b to 13

- **link-qc-13-test-run-manual-cli** (was `link-qc-5b-test-run-manual-cli`): front-matter `name`, INPUT.txt and every
  folder-path reference now say `link-qc-13-test-run-manual-cli` — the run-report mirror lists (`selftest-run-report.mjs`
  `RUN_REPORT_SKILLS` in skills 5 and 13, skill 3 / 3c `selftest.mjs` case 27), the `MIRROR` banners of
  `render-run-report.mjs` and `report-shell.template.html` (skills 3, 3c, 5, 13), the fixture READMEs, the manual-run
  fixture's run file, skill 1's preflight / validate-setup / secrets scripts and references, skills 3, 3c, 5, 9 and 12.
  The short prose label "5b" and the learning heading `### Manual Run Model (skill 5b)` are unchanged. Goldens regenerated
  (banner line + provenance hash only): skill 3 / 3c review pages, skill 5 / 13 run-report pages, the 13 manual-run page.
  5c's vendored engine is a fork and keeps its old comments.
- **link-qc-14-visualplanner** (new in the sync set): INPUT.txt and README name the folder `link-qc-14-visualplanner`.
- **Skill 1:** `SKILLS` gains `link-qc-13-test-run-manual-cli` and `link-qc-14-visualplanner` (17 folders); `SKILL_RENAMES`
  maps `link-qc-5b-test-run-manual-cli` → `link-qc-13-test-run-manual-cli`, so a consumer's old folder is removed on the
  next `/sync-skills`. Sync-set lists read "1-14, 3b, 3c and 5c"; `validation-contract.md` QA Skills 17/17.
- **`/sync-skills`**, **skill 12** (chain + `qa-pipeline.md` rows 13 and 14), **README** and **CLAUDE.md** / **AGENTS.md**
  (seventeen folders, layout, twenty-eight harnesses incl. skill 14's `selftest.mjs`).

### link-qc-5c 1.5.1 — the lightweight automation twin joins the sync set

- **link-qc-5c-test-run-automation-lite** (new in the sync set): folder renamed from `link-qc-5b-test-run-automation-lite` so it
  equals its `name` and every documented call path resolves; `allowed-tools` no longer pre-approves a bare `Bash` or
  `mcp__azure-devops`; the stage-1 approval check reads the anchored `Status:` line; INPUT.txt no longer claims a hard
  dependency on skill 5; rule 13 states it overrides the engine's code-craft §15 (no `storageState`); a hash manifest of the
  vendored engine (`references/maintainers/engine-manifest.json`) with selftest case 30. `selftest-lite.mjs` 39/39.
- **Skill 1:** `SKILLS` in `lib.mjs` gains `link-qc-5c-test-run-automation-lite` (16 folders); SKILL.md, INPUT.txt,
  `run-modes.md`, `skills-sync.md`, `validation-contract.md` (QA Skills 16/16), `project-learning-protocol.md`, the learning
  template header and the `testing-layout.md` chain name 5c. No new learning section — 5c writes tagged lines into skill 5's
  `### Automation Model (skill 5)`. `selftest.mjs` 17/17.
- **`/sync-skills`**, **skill 12** (`SKILL.md` chain + a `qa-pipeline.md` row), **README** (layout, a 5c section, the
  self-test list) and **CLAUDE.md** (sixteen folders, layout, a 5c scripts section, twenty-seven harnesses).

### Skill 5 3.1.0 — fewer model round trips, bounded coordination, a report pipeline that no longer needs repair scripts

**Implemented; not runtime-tested.** No harness, syntax check or consumer run was executed for this change (by request);
the selftest cases below were added or adjusted statically and must be run before a commit. Driven by the failure
observations of a real run: the `hb` crash, burn-in evidence missed by the merge, missing `req_id`, a checkpoint that waited
on the capacity ledger until the outer 300 s timeout, a skill fixture chosen as the shared config, a wrong Playwright
install-location assumption, repeated model-driven process / memory probing and ad hoc `judge.js` / `build-report.js`.
MINOR: new subcommands, flags and a module; every existing subcommand keeps its payload shape.

- **link-qc-5-test-run-automation 3.1.0**
  - Report pipeline (`run-data.mjs`): a freshness-failed command gets an empty heartbeat view (the `hb` crash in `verify`
    fixed); each attempt's evidence is paired by execution identity — command, TC, project, repeat, retry, worker slot,
    then start time / own folder / one-worker order (`pairSpan`), ambiguity → `evidence_issue` + `evidence-ambiguous`,
    never a guess; `req_id` from the run file, the coverage snapshot AND the TC document's `Requirement` field, a
    disagreement → `req_id_conflict`, check 31 `unresolved`; ONE canonical path form (`canonicalPath`, automation-root
    relative; project-relative / absolute accepted and normalised by `merge --write`; `locate` no longer mistakes the
    project root for the automation root). New `judge` (the model's judgements, validated as a whole), `report --write`
    (the draft phase section written by the script, idempotent, earlier phases untouched), `finalize` (drafts → merge →
    judge → freshness → acceptance → report → bug header → draft page → Checkpoint B → `AWAITING_REVIEW`; with `--review`:
    the frozen drafts only → gate → publish → final acceptance; a per-phase lock; exit codes always mapped). `publish`
    takes `expectSnapshotId`. A crash names subcommand, phase and run file.
  - Checkpoints (`check.mjs`): new `checkpoint --checkpoint A|B` — one command per checkpoint, AWAITING_REVIEW (exit 4)
    with an EMPTY review template, `--review` validated as a whole and required to name the frozen snapshot; B requires a
    PASS Checkpoint A covering every final file at its current content and writes the freshness check before the freeze
    (`--member-reviews` for `fresh_by_member_only[]`); mechanical results reused only from a complete run on the same
    snapshot and tools (`mechanical.json` marker), an incomplete set replaced, never doubled. Coordination: ONE
    `--max-wait` budget (default 120 s, cap 240 s) for every lock and reservation, a fresh process table per retry, a
    sweep first, partial reservations released, BLOCKED with `coordination.holders[]` on timeout — no uncoordinated
    fallback, nothing recorded; `--no-ledger` / `QA_LEDGER=off` = an exclusive reservation. tsc / ESLint resolved like Node.
  - `capacity.mjs`: `reserve({ deadline })` (one budget, a busy lock becomes a refusal naming its owner); richer
    `holders[]`; `autoCeiling` flags a host that can never hold one worker (`insufficient`); the force-release hint is
    worded as a user-run last resort.
  - Discovery (new `project-env.mjs`): the project's Playwright CLI / TypeScript / ESLint resolved by Node resolution then
    every `node_modules` upward (never `{cwd}/node_modules` only); project walks exclude dependency / generated folders and
    skill installations (`.claude`, `.agents`, …, any `SKILL.md` folder and its fixtures) — `scan-lib.mjs` walk too (5b
    mirror re-copied); the ONE shared config by explicit → manifest → automation root → package script → project root,
    `ambiguous[]` instead of a pick. `config-inventory.mjs` uses it (and the manifest's automation root by default).
  - Migration (`config-inventory.mjs reconcile`): the effective config follows imported config modules; a setting is
    edited in the file that holds it; a missing timeout only into the TOP-LEVEL `use`; an expression / unreadable config
    package → `unresolved` (nothing inserted, `tool:protections` unresolved, never PASS); helper templates carry
    `// @link-qc-5-template {name} {version}` and are installed with a `sha256=` stamp; an outdated helper is replaced only
    when that hash proves it untouched, a customised / unknown-version one is kept and reported; `refresh[]`.
  - Parallel readiness: destructive resets and server-clock changes are barriers — HTTP calls by URL path (`/dev/reset`,
    `/clock`, …), data-receiver resets, reset functions, SQL `TRUNCATE`, in the test, hooks, fixtures, global setup and
    helper / page-object functions reached through the import closure; browser clocks and run-owned data excluded; an
    unplaceable reset in setup runs alone; `readiness.conflicts_brief[]`; the fingerprint covers helper CONTENTS.
  - Runner (`run-stage.mjs`): `preflight` (one compact readiness answer, one bounded GET, launches nothing); the CLI
    resolved upward; `PW_SCREENSHOTS_ROOT` and the stage message's evidence folder from the canonical screenshots root;
    insufficient capacity → BLOCKED before side effects; exclusive mode admits on host memory too; concise live log (▶ / ✓
    / ✗ / ⏸ lines from heartbeats) + `artifacts/diagnostics/…/playwright-output.log` with the full output; status.json
    per-worker TC + start, done counts, waits; every output credential-filtered.
  - Templates: markers on the always-installed helpers; `progress-reporter` records `repeat`.
  - References: new `schemas/paths-and-evidence.md` (the one home of path forms, discovery, roots, repeats, evidence
    pairing, live output); `script-payloads.md` gains *Inputs* and the orchestration outputs; SKILL.md / intake (approval
    metadata only; the document read once) / execution (`<environment_gate>` = preflight) / compliance-checkpoints (§1
    orchestration + coordination) / final-run (`judge`, `report --write`, `finalize`) / run-plan-and-config / results-and-
    evidence / run-report / code-craft / structured-returns updated; rule-registry R47-R49; INPUT.txt.
  - Delivery question (user decision, 2026-10-28): at the start of every run ONE message asks the report format — HTML
    page + markdown, or markdown only — and the screenshots — every TC, failed TCs only, or none (`intake.md` item 4;
    `--report html|md` / `--screenshots all|failed|none` answer it; pipeline → html + all; never persisted). Recorded in
    `{run_file}.delivery`; `run-stage.mjs` passes `PW_SCREENSHOTS` to every command (`--screenshot-policy` overrides it
    for one call); the project's evidence helper honours it (spec code unchanged under every choice). `run-data.mjs`
    `deliveryOf` / `imageOwed`: verify 16b / 18 require only the images the choice owes (records of API / DB tests
    always), the page only under `html`; under `md` finalize and publish still run the renderer's gate but write no page
    (`page: null`, `reportFormat`, `stalePage`); a `- **Delivery:**` Run bullet; no `**Screenshots:**` line under
    `none`. A run file without `delivery` behaves exactly as before.
  - Selftests updated statically: run-data 12-15, check 17 / 21 / 22 (and cases 11 / 14 inject local slots and an
    explicit missing tsc), config-inventory 9, parallel-plan 15, run-stage 1 / 11 (the full output now lives in the
    diagnostics file) / 41 (`screenshotPolicyOf`).
- **link-qc-5b-test-run-manual-cli**: `scripts/scan-lib.mjs` re-copied (mirror of skill 5's — the walk skips skill
  installations).
- **link-qc-5-test-run-automation — type-check fixes** (verified: `npm run typecheck` 0 errors, `selftest-redact.mjs` PASS):
  `redact.mjs` (+ the byte-identical core of `assets/redact.template.ts`) declares the optional `stats` parameter as
  `stats = null` — before, a consumer's `tsc --noEmit` (Checkpoint A) failed with TS2554 on `helpers/api-record.ts` /
  `helpers/db-record.ts`, which call the redaction functions without it (behaviour unchanged: `stats` is only tested
  for truthiness). `scripts/fixtures/api-db/fake-db.ts` types its adapter parameters. `code-generation.md`: "Cannot find
  name 'process'" from the helpers means `@types/node` / `typescript` are missing — ask once to install, never a shim.
- **link-qc-1-generate-update-testing-structure**: new row `Automation types` (WARN at worst) + preflight
  `automationTypes` (`scanAutomationTypes`, `AUTOMATION_DEV_PACKAGES`): the automation project must declare and have
  installed `@types/node` and `typescript`; Mode B/C/new installs the missing ones in the automation root
  (`npm install --save-dev …`, step 6, `toolchain.md` "Type definitions", `validation-contract.md`, INPUT.txt). Selftest
  case 16 (17/17 PASS).
- **Repository (authoring only, never synced):** root `package.json` (devDependencies `@types/node`, `@playwright/test`,
  `typescript`; `npm run typecheck`), `tsconfig.json` (maps the consumer layout onto `assets/*.template.ts` for the editor),
  `.gitignore` (`node_modules/`).
- **link-qc-9-retesting**: the automation retest passes `--screenshot-policy all` (its images are the close / reopen
  evidence whatever phase N chose); the re-render writes the page only when phase N's `delivery.report` is `html`
  (or absent).

### Skill 5 3.0.0 — API and DB test cases

**Implemented, not runtime-tested in a consumer project.** Every harness below ran in this repository (results in the
last bullet); a real API / DB end-to-end run in a consumer project stays `NOT_RUN` until it is performed, and harness
success is not runtime validation. MAJOR: a new human gate (data changes), stricter evidence semantics (a backend test
owes a valid record) and a new Playwright project. User decisions 2026-10-26 / 2026-10-27: pure + hybrid shapes; DB
reads and writes; the project's DB client, else ONE question to add the driver; manual runners report backend steps
out of tool; skill 3 asks before designing API / DB TCs (layer gate); a per-TC data-changes gate; both answerable by
flag, never persisted.

- **link-qc-3-generate-manual-test-cases** (mirrored renderer in 3b / 3c)
  - Layer gate: ONE question when the source describes API behaviour or persistence rules (`--layers ui,api,db,hybrid`;
    pipeline → UI only, candidates as open questions); `Test layers:` header line (a record, never an input).
  - `[API]` / `[DB]` step markers in Steps / Expected Result (`tc-design.md` § "API and DB test cases": call grammar,
    `→ capture … as $name`, status / body / type / count / schema / header assertions, DB checks and structured writes,
    cross-layer captures); invariant 10 narrowed (paths only in `[API]` lines, tables only in `[DB]` lines, hosts stay
    `[E{n}]`, no credential / connection string); no invention — a path / table only when the approved source names it.
  - TEST-DATA Environment kinds `API base`, `Database` (logical identity), `Environment class`; self-review check 20.
  - Renderer: `layerOf` (step-for-step copy of `tcLayer`), `unknown` layer BLOCKs, `capture-unresolved` /
    `layer-not-confirmed` / `layer-gate-unrecorded` warnings, layer badges / counts / tile in EN and AR, numbered
    Expected lists, widened secret shapes (Bearer, JWT, `scheme://user:pass@`); case 32; goldens unchanged.
- **link-qc-3b / 3c** — `[API]` / `[DB]` lines are out of tool: at best `draft — not app-validated (api/db step —
  automation only)` (new draft reason in the mirrored `validation-states.md`); the UI part is validated as usual.
- **link-qc-4-publish-test-cases-azure** — `tc-hash.mjs` `tcLayer` + `--layers` (hash and `HASH_VERSION` unchanged; copied
  to skill 5); `ado-sync-plan.mjs` facts `apiSteps` / `dbSteps` / `layer` and owned tags `api-step` / `db-step` only when
  present; `[API]` / `[DB]` lines exempt from the verb remap, pure backend TCs exempt from login-first; case 23.
- **link-qc-5-test-run-automation** `3.0.0`
  - New reference `api-db.md` (`<backend_layers>`, `<data_changes_gate>`, `<backend_results>`), code-craft §16-19 (API
    clients, DB query objects + driver, the record and redaction, the ownership ledger), checklist items 51-54, registry
    rows R39-R46, validator / run-report / payload documentation, `--allow-data-changes`.
  - Layers: `ui` · `api` · `db` · `api+db` · `hybrid` · `unknown` from `tcLayer`; api / db / api+db in a browserless
    `backend` project (`*.api.spec.ts` / `*.db.spec.ts`; the browser project ignores them); `layer-mismatch`
    (non-exemptible) and `layer-unresolved` (scanner gate BLOCKED); run-data 25b checks the project per layer.
  - Mapping from a verified contract only, the effect (`read` · `mutation` · `auth` · `unknown`) decided by the contract,
    never by the HTTP method; `api-effect-undeclared` / `api-effect-mismatch` (non-exemptible); a conflict with the TC's
    `Data effect` parks the TC.
  - Data-changes gate (per TC list, in the test-data message) enforced at runtime: `PW_DATA_CHANGES_TCS` only for a
    `test` / `staging` target; DB identity verified on connect; structured writes by full primary key on ledger-owned
    records only; full cascade closure at every level, triggers readable and INSERT-only or refused whatever the consent,
    one transaction with before / after counts / checksums and the row-count guard, read-back; fsynced write-ahead ledger
    with pre-allocated insert identity and in-doubt recovery by read-only lookup; API `maxRedirects: 0` with every 3xx
    target validated before sending (a mutation re-sent only on 307 / 308 to a permitted host); ids for PUT / PATCH /
    DELETE only from the ledger.
  - Evidence: `skill5-record/1` records (`attempt-{a}[-failed].record.json`) — deny-by-default redaction
    (`scripts/redact.mjs`, byte-identical core in `assets/redact.template.ts`), known-secret scan in raw / URL-encoded /
    base64 form (a hit → no record → `evidence_invalid (redaction)`); post-command record validation in `run-stage.mjs`;
    run-data 18 / 37 / 38 / 54 layer-aware, 53 from the ledgers (FAIL outranks doubt), 46b never vacuous; acceptance
    counts unresolved mappings, refused consented TCs and in-doubt writes.
  - `check.mjs`: checks 51-54 with their predicates; `no-browser-tests` (script-decided, `naAtB`) on 14, 15, 16a, 19,
    46a, 46b, 49 — a model N/A is rejected; `expected-differences.md` ED-18 / ED-19.
  - `run-stage.mjs`: comma-list `--project`, the backend environment per command (`BACKEND_ENV_KEYS`), helper error
    prefixes mapped fail-closed (§B6 of the plan), per-command ledger, `data_ledger` summary; `capacity.mjs`
    `BOOTSTRAP_DEMAND.backend`; `parallel-plan.mjs --inventory` (mutation claims from the mapping, `serial-mutation`
    lane); `impact.mjs` data extensions sql / graphql / yaml; `scratch.mjs` refuses `captureRecord` and data changes.
  - `run-data.mjs report` returns `retainedTable` / `inDoubtTable`; the run report renders "View record" links (never
    an image; a leaking record BLOCKs) and the `### Retained test records` / `### In-doubt test records` tables; the
    report header shows an object `environment`'s name.
  - Templates: `record`, `redact`, `data-ledger`, `api-record`, `db-record` (always installed, inert without backend
    tests), `db` (pg / mssql / mysql2 adapters), `data-ledger.cleanup.spec`; `network-guard` exports
    `recordApiResponse`; `timeouts` `api.request` / `db.query`; the config template's `backend` project.
  - New harnesses `selftest-redact.mjs` (9) and `selftest-api-db.mjs` (5, real Playwright); new cases: validator 27-31,
    check 20, run-data 11, run-report 37, run-stage 41, capacity 27, impact 45, parallel-plan 14, tc-hash 16.
  - Deviation from the plan: the post-run clean-up is a setup group (`--stage setup --groups data-cleanup`), not a new
    `--stage cleanup`; in-doubt writes are resolved by `db-record` on its next attach, not by a run-stage orphan scan.
- **link-qc-5b-test-run-manual-cli** — `PARTIAL — api/db step pending` with `out of tool: api/db step {n}`; NOT_RUN
  `not started: api/db only — run skill 5`; the run-report renderer / template / harness mirror re-copied.
- **link-qc-8 / 7 / 9** — `qc-contract.md` §6b record-file identity check (three mirrors); skill 9 retests a bug with a
  backend step through the automation only.
- **link-qc-1** — `testing-layout.md` (`api/`, `db/`, `tests/_cleanup/`, record files), `toolchain.md` (the DB driver is
  skill 5's question, no setup row), learning-template Automation Model hint.
- **link-qc-10** — profile section `API and data layer` (API entry points, DB engine / ORM, migrations).
- **Repo** — README (skill 3 and skill 5 sections, harness list), CLAUDE.md (layout, scripts, hard rule, TC contract,
  redact mirror, twenty-six harnesses).
- Harnesses (run one after another on 2026-10-27, Playwright 1.63.0 from the local npx cache): 25 of 26 pass — skill 1
  (16), skill 4 ado-sync (23), skill 3 / 3b / 3c (34 each, mirror case 0 included), skill 5 validator (31), run-report
  (37), watchdog (15), config-inventory (8), tc-hash (16), run-stage (41, both the default and the
  `QA_LEDGER_SELFTEST=on` variant), impact (45), references (4), profile-run (7), check (20), run-data (11), coverage
  (6), capacity (27), parallel-plan (14), dispatch (14), admission (5), redact (9), api-db (5, none NOT_RUN — the
  hybrid case ran in headless Chromium), 5b run-report (37) and manual-run (5). **`selftest-scratch.mjs` FAILS case 13**
  ("a full ceiling must refuse the probe") — it fails identically on an unmodified `HEAD` copy on this machine, so
  it predates this change; not fixed here. Mirror hashes: `qc-contract.md` ×3, report shell ×5 (unchanged),
  `azure-mcp-troubleshooting.md` ×9 (unchanged), `tc-hash.mjs` ×2, the 5 ↔ 5b run-report set — all identical.

### Skill 5 2.0.0 — Auto workers, dispatch by default, active stall protection, run-protection reconcile

**Implemented, not runtime-tested.** No harness, script, syntax check, Playwright run, browser or benchmark was executed
for this entry; harness expectations the new defaults change were updated statically. No consumer project, installation,
hook or permission rule was touched.

- **link-qc-5-test-run-automation** (still `2.0.0` — unreleased)
  - **Auto worker ceiling** — `capacity.mjs` `autoCeiling` / `resolveCeiling`: min((total memory − reserve) ÷ 1536 MB,
    (cores − reserve) ÷ 1.5) for headed workers, within [1, upper]; `upper` = `config.json machineMaxWorkers` (now an
    upper bound, `"auto"` accepted) else `AUTO_MAX` 8; unusable readings → `AUTO_FALLBACK` 2 with the reason. One shared
    value recorded in the ledger (`ceiling`): a run may lower it, never raise it while anything runs. Session holds and
    probes use it unchanged. `QA_MAX_WORKERS` / manifest / `--workers` still only lower.
  - **Scheduler `auto` (default)** — `run-stage.mjs` dispatches on an OK readiness payload whose new dependency
    fingerprint (`parallel-plan.mjs readinessFingerprint`: code via impact.mjs, TC hashes, TEST-DATA, learning file, run
    plan, environment) matches, re-plans in-process when it does not, and otherwise runs SERIALLY (workers 1,
    `scheduler.fallback`). Explicit `groups` (legacy) and `dispatch` (strict) unchanged. `parallel-plan.mjs --out` writes
    BLOCKED payloads too; `--env-id` added.
  - **Pool batches + adaptive ramp** — the conflict-free pool runs as successive batches (max(4 × workers, 8) TCs, never
    a split unit, reserved / released per batch); `dispatch.mjs createRamp` measures windows by summed monotonic batch
    wall time, accumulates short batches, restarts on another worker count, decreases on environment-wide throttling
    (scoped throttling only blocks an increase), can trial straight to a remembered validated count (`ramp.json`,
    performance history only) and exposes `validated()`. Run-alone / barrier units are marked `global` in the timeline;
    `run-data.mjs verify` 25b now checks they overlapped nothing, checks isolation / burn-in workers under dispatch too,
    and expects workers 1 under the serial fallback.
  - **Active stall protection** — `watchdog.mjs`: fixed deadlines from the step start, open steps as a stack, meaningful
    progress only (helper flag or a rising n/m counter), bounded `admission-wait` / new `rate-wait` budgets
    (`rule: wait-budget`), `--silence-mode` default `active`. `run-stage.mjs`: `--timeouts-mode` default `active`,
    silence default 55 s, `--grace` from `watchdog_grace`. Templates: `timeouts.ts` `stall.silence` 55 s, `diagnostics`
    30 s, `operations` entries may be `{ deadline, silence, reason }`, sanity checks (≤ 60 s single operations, silence +
    grace ≤ 115 s); `steps.ts` `report(note, { done, total } | { milestone })` with `meaningful`, quiet clock on meaningful
    progress / nested steps only, bounded diagnostics, `{ operation }` step option; `rate-limit.ts` `rate-wait`
    heartbeats; `admission.ts` `budget_ms`.
  - **Run-protection reconcile** — `config-inventory.mjs reconcile [--apply]`: effective settings with precise statuses,
    targeted idempotent fixes with a backup in `artifacts/reconcile/{stamp}/`, conflicts never overwritten; `check.mjs`
    item 43 gains `tool:protections` (ED-17 in the register; required units A 64 / B 78).
  - **Visible workers** — headed by default; CI / no desktop → headless, reported (`display`); `status.json` + one log
    line whenever the active worker → TC map changes; a workers line in every stage message.
  - **Telemetry opt-in** (`--telemetry`), reusing the ledger sampler; summaries carry `host` minima / peaks, read by
    `run-data.mjs` concurrency.
  - **Leaner instructions** — SKILL.md rewritten (≈ 150 lines; no harness column, workers never asked, the fresh-session
    line names `run-data.mjs handoff`), INPUT.txt (`VERSION 2.0.0`, harness list removed), references updated at each
    rule's home (`run-plan-and-config.md`, `execution.md`, `code-craft.md` §8-9, `final-run.md`,
    `compliance-checkpoints.md`, `structured-returns.md`, `run-report.md` §3, `rule-registry.md` R13 / R15 / R26 + R38,
    `schemas/script-payloads.md`, `intake.md`).
  - Harnesses updated statically: run-stage (legacy cases pinned to `--scheduler groups`, cases 23 / 31 / 32 / 35, new
    40), watchdog (case 3 inverted, new 13-15), dispatch (new 14), capacity (case 2 rewritten, 19 / 21 bounded at 2),
    check (unit counts, item 43 units), config-inventory (new 8). Golden files unchanged.
- **link-qc-1-generate-update-testing-structure** — `scanExecutionLimits` mirrors the Auto formula (`CAPACITY_AUTO_MAX`,
  `CAPACITY_FALLBACK_CEILING`, `CAPACITY_WORKER_DEMAND`, `capacityAutoCeiling`), reports a `QA_LEDGER` saved at user
  level; the `Execution limits` row WARNs for exclusive / saved-ledger-off / fallback; selftest case 15 updated;
  `toolchain.md`, `validation-contract.md`, `testing-layout.md`.
- **link-qc-9-retesting** — `automation-rerun.md`: the retest call (no readiness payload) runs serially under skill 5's
  default scheduler; ceilings for one worker.
- **Repo** — `CLAUDE.md`, `README.md`.

### Skill 5 2.0.0 — step efficiency (batched checkpoint records, opt-in readiness shadow, concise return, no forced model) and the remaining worker-capacity gaps

All 23 self-test harnesses pass (exit 0) and so does run-stage's ledger-enabled variant (`QA_LEDGER_SELFTEST=on`, 38/38),
run one after another on an otherwise idle machine on 2026-10-26. No consumer project, live benchmark or real Playwright run was executed; no
installation was synced. Nothing below raises a limit, changes a hook or a permission rule, or activates a deferred
experiment.

- **link-qc-5-test-run-automation** (still `2.0.0` — unreleased)
  - **Batched checkpoint records** — `check.mjs record --batch <results.json>` records every semantic result of a
    checkpoint in ONE call. The whole batch is validated first (the single-record rules per entry, no stale snapshot id,
    no second (check, unit) inside the batch or against a recorded result — duplicate or contradictory —, the snapshot
    still re-hashes to itself); any failure rejects the batch and nothing is written; otherwise one atomic replace of
    `results.jsonl`. Single-record mode is unchanged. `compliance-checkpoints.md` step 6 (A) and step 1 (B) use it.
    `selftest-check.mjs` case 19: the gate is identical for one-by-one and batched records; every rejection writes
    nothing. Calls per checkpoint pass on the harness fixture: A 40 → 4 (37 semantic results), B 38 → 5 (34).
  - **The parallel readiness shadow is opt-in** — `parallel-plan.mjs` emits `mode: readiness` by default (claims,
    units, conflicts, pool, readiness — what dispatch needs); `--compare` (mode `shadow`) adds the candidate plan and its
    comparison with the hand plan. A default `groups` run no longer runs the check, records `parallel_readiness` or
    reports it; `--scheduler dispatch` still requires it on every stage, and `run-stage.mjs` now refuses a `--units`
    payload of another schema, one with `outcome: BLOCKED` or without a conflict list. A deliberate shadow experiment is
    `--parallel-shadow` (argument hint, INPUT.txt).
  - **Concise final return** — `structured-returns.md`: the `AUTOMATION COMPLETE` return is a summary (outcome,
    acceptance and gate verdicts, results of record, the three coverage figures, a `Timeouts:` line) plus `Needs
    attention` (failures, every TC that did not pass with its reason, deviations, open quality issues), `Links` (report,
    bug report, evidence, run file, gate records) and `Your decision / action`; the run plan, timeout table, coverage
    tables, Heal Log and compliance tables are linked, not repeated. `BLOCKED` names each open gate item and what would
    close it. Activity names unchanged (skill 12's labels). The timeout record lives in `{run_file}.timeouts`; pointers in
    code-craft, execution, run-plan-and-config, run-report and INPUT.txt updated; the Placement Manifest is shown in the
    Writing Automation Code message.
  - **No forced model** — `model: claude-opus-5` removed from the front matter: skill 5 runs on the model selected for
    the session. CLAUDE.md now says never to set it on skill 5. The other skills' `model:` lines are unchanged.
  - **Reservations are held until every owned process has stopped (fallback included)** — in BOTH modes a command runs
    under `ledger-exec.mjs` and its reservation is released only on a FRESH process table that shows nothing it owns
    alive (`capacity.mjs releaseConfirmed`). Ownership: recorded processes (pid + start), the token on a command line or
    in the environment (`QA_LEDGER_TOKEN`, read from `/proc` on Linux), browser profile markers, children of a recorded
    process that has ENDED (a Windows orphan keeps its dead parent's pid; a parent pid reused by another process fathers
    only children born before the reuse) and their trees. A survivor the table shows with its recorded identity is
    stopped; a child that cannot be birth-ordered holds the slots but is never stopped. No table → the slots stay held
    (`confirmed: none`) and the next command waits with "could not be confirmed stopped"; a waiting reserve confirms it
    as soon as a table can be read; `capacity.mjs release --token <t> --force` is the user-run escape. Exclusive
    commands, probes (`scratch.mjs`) and named session holds are never freed by a PID check. In ledger mode, tracking and
    release no longer use a cached table. `selftest-capacity.mjs` 20 (deterministic tables) and 22 (real processes:
    cancellation, orphaned, reclaimed — only the run's own; a look-alike survives); `selftest-run-stage.mjs` 38 (a
    browser that outlives its command, a failed listing).
  - **Ledger-enabled verification** — `QA_LEDGER_SELFTEST=on` failed 11 of 37 cases because worker counts followed this
    machine's free memory. Fixed: harness seam `QA_CAPACITY_HOST_FIXTURE` (fixed memory / CPU readings for the ledger's
    decisions) and a fixed process table for cases 1-32; cases 33-38 keep the real listing; case 33 now proves the
    scarce-memory lowering deterministically; case 35 proves the 2-worker pool consumes ONE reservation and the reserved
    slots never exceed the ceiling; case 35's ledger-off check sets `QA_LEDGER=off` itself; an explicit telemetry fixture
    wins over the ledger's table. The watchdog timing cases (3, 4, 26, 31) assume an idle machine — they flaked only while
    other harnesses ran beside them.
  - **Adversarial review fixes (three coordination gaps).**
    - *Overlapping environments* — `environmentIdentity` also returns the group's identity `tokens` (every name and
      resolved address); `acquireLease` refuses a request whose tokens meet another run's lease, whatever the ids (a story
      listing `app` and one listing `app` + `api` on the same address used to get two independent leases and two rate-limit
      books). A reclaimable overlapping lease is taken over with `cleanup_incomplete`; a lease written before tokens is
      compared by its member names. `selftest-capacity.mjs` 23.
    - *A refused worker ran its setup* — `workerAdmission` (`assets/admission.template.ts`) now THROWS
      `AdmissionRefusedError` on a timeout / stop instead of handing itself over, so no dependent worker fixture or
      `beforeAll` (seeding, shared login) runs; the next worker under the same published state is refused at once
      (`{PW_ADMISSION_FILE}.refused`, cleared at every call). `run-stage.mjs` maps the error — and a serial follower of it —
      to `NOT_RUN — not started: admission timeout (…)`, never FAIL. `selftest-run-stage.mjs` 27.
    - *Dispatch bypassed the isolation check* — a command now counts as "beside others" when it had workers > 1 OR its run
      overlapped another command of the call (dispatch's single-worker unit children), and the false-PASS guard re-checks
      overlapping passes in every command running at the time, each under its own command's group. `groups` runs are
      unchanged (their commands never overlap). `selftest-run-stage.mjs` 39 (two single-worker units with interference),
      35 (a restricted unit run beside another is now isolated).
  - **Release verification round (root causes of the intermittent harness failures, found with evidence).**
    - *Lock release left an ownerless lock (root cause of the stalls and `FRESHNESS_FAILED`).* Measured with the new
      opt-in `QA_CAPACITY_TRACE={file}` (JSONL of every lock / command-start / ceiling-stop / freshness event): the
      recursive delete of `ledger.lock` failed with **EPERM** while a contender had `owner.json` open (Windows keeps the
      file "delete pending" and refuses the folder); the error was swallowed, the folder stayed without an owner, every
      contender waited it out as "a creator still writing" (30 s), `ledger-exec.mjs` could not register, Playwright never
      started and the command's 20 s ceiling stopped it — every failing case in 6 traced attempts had this chain. Fix: a
      release renames the folder away (retried) and, when Windows refuses, renames `owner.json` to `released-*.json`; a
      marked folder is broken at once; tombstones swept by age; the owner file also carries `nonce`.
      `assets/rate-limit.template.ts` uses the same convention for the book lock. Stress (6 processes × 150 cycles):
      giveups 42 / 36 → 1 / 0, wall time 68 / 39 s → 18 s, no lost update before or after. `selftest-capacity.mjs` 26.
    - *Three CLIs did nothing on an 8.3 / symlinked path.* `watchdog.mjs`, `config-inventory.mjs` and
      `validate-automation.mjs` compared a `file://` string built from `argv[1]` with `import.meta.url`; started through
      `C:\Users\NAME~1\…` they exited 0 with no output (run-stage case 4 under an isolated TEMP). They now compare
      `realpathSync.native` like run-stage / capacity / check.
    - *Lease takeover needs more than a dead owner.* `decideLease` also keeps the lease while any process the dead owner
      started AFTER taking it lives (a shell, a playwright-cli daemon and its browser — none in the ledger), birth-ordered
      and PID-reuse guarded; a child older than the lease (an MCP server) is not the run's. `selftest-capacity.mjs` 24.
    - *Overlapping identities share one rate-limit book.* The ledger's `books` registry maps identity tokens to a book; a
      lease's `bookId` is the oldest book its tokens meet; a request bridging two books merges them (latest `notBefore`,
      every slot, the highest refusal count, the stricter advertisement, the later recovery — never a shorter deadline);
      `validateLease` returns the `bookId` and `run-stage.mjs` points `PW_RATE_LIMIT_STATE` at it. `selftest-capacity.mjs`
      25, `selftest-run-stage.mjs` 37.
    - *Real-Playwright admission test* — new `selftest-admission.mjs` (5 cases) + `fixtures/admission/`: throw-away
      projects from the real templates on a LOCAL Playwright runner (`QA_PLAYWRIGHT_DIR`, a resolvable install or the npm
      npx cache — never installed; NOT_RUN, exit 3, without one). Worker refused by timeout or cancellation: no seeding,
      shared login, per-test login, `beforeAll` or body; every test `NOT_RUN — not started: admission timeout (…)` through
      run-stage's own parser (`classifyTest`, newly exported). A unit refusal skips only its own login and body.
  - Harness counts: run-stage 39, capacity 26, check 19, admission 5 (new; parallel-plan 13 and scratch 14 unchanged).
    No golden file changed.
- **link-qc-3c-validate-manual-test-cases-cli** / **link-qc-5b-test-run-manual-cli** — every playwright-cli session takes
  one hold under the machine's Playwright worker ceiling BEFORE its `open` (skill 5's `capacity.mjs hold acquire
  --session {-s= name}`, called by path; `hold track` after the open; `hold release --wait` after the close, released only
  when a process table shows the session's daemon and browser ended). At the ceiling after 10 min: 3c BLOCKED, 5b the
  account's remaining TCs `NOT_RUN — not started: admission timeout (machine at its worker ceiling)`. Skill 5 not installed
  → BLOCKED. `allowed-tools` gains `Bash(node *capacity.mjs*)`; INPUT.txt lists skill 5 as a prerequisite.
- **link-qc-9-retesting** — the same session holds (`--session`, `hold track`, confirmed `hold release`) in
  `references/coordination.md`; the lease is unchanged.
- **Session holds** (`capacity.mjs`) — one per session name: acquiring it again reuses it (never counted twice), a hold
  whose owner is gone is adopted, another live owner's session is refused; an abandoned hold stays held while its session
  runs; a hold whose owner lives but whose session closed without a release is freed after 2 min (15 min when never seen —
  the acquire → open window). Holds without `--session` keep the old behaviour. `selftest-capacity.mjs` 21.
- **Repo** — `CLAUDE.md` (scripts, conventions, hard rules, pre-commit list incl. the ledger-enabled variant), `README.md`.

### Skill 5 2.0.0 — cross-skill completion: skill 9 coordination, skill 1 execution limits, skill 3 data semantics, the rollback hard cap, the parity register

All 23 self-test harnesses were run and pass (the fixes they forced are listed below); no consumer project, live
benchmark or real Playwright run was executed — Phase 0b and the live acceptance stay with the user. Nothing below
activates a deferred experiment or the pending permission allow rules (B17).

- **link-qc-5-test-run-automation** (still `2.0.0` — unreleased)
  - **Rollback hard cap** — `QA_LEDGER=off` / `--no-ledger` and a failed process listing no longer launch
    uncoordinated: every command takes an EXCLUSIVE, PID-judged reservation in the same ledger file (one Playwright
    command at a time on the machine, workers ≤ the ceiling; no pressure admission, tree tracking or dispatch); an
    unwritable coordination directory or unreadable ledger → `BLOCKED` "no safe coordination", TCs `not started: no
    safe coordination (…)` (counted by run acceptance). Rolling back only the dispatcher is `--scheduler groups`.
    `scratch.mjs` probes now hold one slot under the ceiling (`--max-wait`, `--capacity-dir`; refused `capacity` /
    `no-coordination`). `capacity.mjs`: exclusive reservations, PID-judged entries (pruned in every reserve and by a
    tableless sweep), session holds (`hold acquire | release`) and lease validation by run file.
  - **B18 / B22 expected-difference register** — new `references/expected-differences.md`: every one of the 54
    checks marked `identical` (20) or `differs: ED-n` (34) against the 1.2.0 checklist, 16 EDs (3 protocol-wide), all
    stricter or equal, status PROPOSED — awaiting review; `selftest-check.mjs` case 18 ties it to `CHECKS`.
  - **Defects the harnesses found and fixed** — the dispatcher dropped a unit whose reservation was refused and then
    waited 10 min (`dispatch.mjs` `requeue`, case 13); `run-stage.mjs` passed no ledger to its commands under
    `--scheduler dispatch` / the ledger (`ctx.ledger`); a DNS lookup that never settles hung the identity resolver
    (un-`unref`'d timeout); `parallel-plan.mjs` read "the" in "Check the total" as a collection and claimed an edit of
    a token-named record only on its collection (now also `rec:D{n}` — a reader of `[D3]` is kept apart from the TC
    that edits `[D3]`); `run-data.mjs` acceptance now counts `no safe coordination`.
  - Harness counts: run-stage 37 (36 rollback hard cap, 37 skill 9's call shapes beside skill 5), run-report 36
    (skill 9's in-place update of a 1.x and a 2.0 run file), capacity 19, check 18, scratch 14, parallel-plan 13,
    dispatch 13. No golden file changed.
- **link-qc-5b-test-run-manual-cli** — `selftest-run-report.mjs` mirror (case 36); renderer and goldens unchanged.
- **link-qc-9-retesting** — takes its OWN environment lease before anything touches the environment
  (`capacity.mjs lease acquire --run-id skill9-… --run-file {phase-N}`; held by a skill 5 run or another retest →
  BLOCKED naming it), passes `--env-id` to every `run-stage.mjs` call, holds one capacity slot per open playwright-cli
  browser, releases both at the end; skill 5 absent → BLOCKED (was: fall back to playwright-cli). New
  `references/coordination.md`; `allowed-tools` gains `Bash(node *capacity.mjs*)`; `report-update.md` covers 2.0 run
  files (gate records never edited, the amended page rendered without `--gate`). Older call shapes without
  `--env-id` still run (with run-stage's warning).
- **link-qc-1-generate-update-testing-structure** — rows `Execution limits` (machine ceiling, its source, lower-only
  overrides, `QA_LEDGER=off` = exclusive) and `Coordination directory` (writable, ledger readable — FAIL otherwise:
  skills 5 / 9 would refuse to launch); `scanExecutionLimits` in `lib.mjs` (read-only; never writes `config.json`,
  never raises a limit); `preflight.executionLimits`; setup guidance in `references/toolchain.md`, the optional
  manifest key `execution.maxWorkers` in `testing-layout.md`; selftest case 15. Separate from B17.
- **link-qc-3-generate-manual-test-cases** — `Data effect` (one value, the strongest; `creates` = only its own
  records) and `Shared data` (state shared, the same words in each TC, `(depends on TC-x)`) redefined to match the
  parallel planner, with a worked table (`tc-design.md` "Data effect and Shared data"), `deliverables.md` and
  self-review check 14. Vocabulary unchanged: no renderer, golden or TC-hash change; existing approved documents are
  not rewritten (both fields are in the TC hash — editing them later is a design change). 3b / 3c / 5b only use
  "`Data effect` ≠ read-only = data-changing" — unchanged.
- **link-qc-12-adhd-output-style** — verified, unchanged: the eight activity names and run-stage's labels are
  byte-identical to 1.2.0.
- **Repo** — `CLAUDE.md`, `README.md`.

### Skill 5 2.0.0: performance optimisation — Phases 1-3 of the plan (Revision 3.1)

Written before the cross-skill completion above; its harnesses have since been run (see there). Experiments that need separate approval (reduced isolation / burn-in, session reuse, parallel reviewer
subagents, model routing, subagent delegation, `context: fork`, repair batching, locator preflight) are NOT
implemented; persistent permission allow rules are an open decision; the dispatcher, the ramp, the silence rule
and incremental Checkpoint B ship opt-in / in shadow.

- **link-qc-5-test-run-automation** — `metadata.version: "2.0.0"` (MAJOR: stricter gate semantics — gate-record
  files decide both checkpoints, missing / stale / contradictory / duplicate results block; a run must be ACCEPTED;
  a smoke stage with no PASS / FAIL is NO VERDICT and blocks the first run's positive / negative; the report set is
  published only after Checkpoint B; `rate_limited` narrowed to the failing step's own throttled request).
  - **Capacity and coordination (B21)** — new `scripts/capacity.mjs` + `scripts/ledger-exec.mjs`: the machine
    ceiling (`{QA_CAPACITY_DIR | ~/.link-ai-pro/capacity}/config.json`, default 2, lower-only overrides), the atomic
    capacity ledger (owner-file lock, two-phase spawn with self-registration, descendant / browser-profile tracking,
    release only when the tree is gone, sweep, user-run `reclaim`), committed-demand admission, the pressure monitor,
    and the environment lease (canonical host identity with alias / CNAME / shared-address grouping; acquired at
    intake, released at close-out). `run-stage.mjs` runs every command inside it (default on; `--no-ledger` /
    `QA_LEDGER=off` — exclusive execution, see the completion entry above), lowers a group to the ceiling and to what free memory / CPU admit, holds new commands and —
    through the new admission file — new tests back under host pressure, refuses to start without the lease
    (`--env-id`) and shares the rate-limit book per environment. Harness `selftest-capacity.mjs` (17).
  - **Compliance (A4, A14, A15, B18, B22, B7 shadow, B20)** — new `scripts/check.mjs`: `snapshot`, `run` (type
    check + validator + config inventory + optional typed lint in ONE call within the compliance limit, compact
    output, the timeouts report), `record`, `gate` (the result protocol, N/A predicates, the never-N/A list, re-hash
    voiding, gate records `.runs/phase-N.checkpoint-{A|B}.json`), `carry` (incremental B — shadow only), `harness`
    (a harness pass reused per exact key). The checklist splits items 16, 25, 46 and 48 into code (a) and runtime
    (b) halves. Harness `selftest-check.mjs` (17).
  - **Deterministic report data and publication (A6, A7, B22, run-level acceptance)** — new `scripts/run-data.mjs`
    (`merge`, `report` / `readiness` fragments, `handoff`, `verify` — the runtime checks —, `acceptance`,
    `draft-init`, `publish`) and `scripts/coverage.mjs`; drafts → freeze → Checkpoint B → publish byte for byte
    (`<publication>`), run acceptance (`<run_acceptance>`). Harnesses `selftest-run-data.mjs` (10),
    `selftest-coverage.mjs` (6).
  - **Parallel readiness and dispatch (B1 shadow, B2, B3, B5)** — new `scripts/parallel-plan.mjs` (claims, units
    U1-U4, conflicts, classes, a candidate plan compared with the hand plan — shadow) and `scripts/dispatch.mjs`
    (scheduler + ramp); `run-stage.mjs --scheduler dispatch --units …` (opt-in, refused without the ledger; smoke is
    the W0 preflight). `impact.mjs reverse` + `closureOf()`. Harnesses `selftest-parallel-plan.mjs` (12),
    `selftest-dispatch.mjs` (12), `selftest-impact.mjs` 40 → 44.
  - **Rate limits (B4) and failure preservation (B23)** — server deadlines never shortened or capped, a deadline
    beyond `--max-wait` defers the TC (`not started: deferred until …`), a mid-step wait budget below the deadline is
    `interrupted: wait budget exhausted (…)`, 503 + `Retry-After` without rate-limit headers is temporary
    unavailability, refusals cool down only their scope (workers drop only for environment-wide refusals);
    interference keeps the first failure and gets a cause from evidence. `selftest-run-stage.mjs` 23 → 35 (case 16
    now asserts scoped cool-downs; cases 24-35 the new paths).
  - **Smart timeouts (A15, B9 behind a switch), A10, B16a / B16b** — `watchdog.mjs` reads the helpers'
    informational heartbeats and adds the silence rule (shadow by default, `--silence-mode active`); `run-stage.mjs`
    records `timeouts_shadow`, computes `--ceilings auto --timeouts timeouts.ts` and proposes
    `run_plan_adjustments[]`; the smoke gate counts PASS + FAIL only; smoke retries count toward the 2 heal
    iterations.
  - **Validator (A3, A9, B8)** — `--summary` / `--out`, `--page-scan`, six staged review rules
    (`constant-redeclared`, `empty-catch`, `timeout-literal`, `console-guard-missing`, `network-guard-missing`,
    `admission-contract`), `RULE_CHECKS`; `selftest.mjs` 18 → 26.
  - **Templates** — new `assets/admission.template.ts` (always installed); `rate-limit`, `network-guard`, `steps`
    (stall detector), `console-guard` (`teardown` / `console-report` heartbeats), `test-data` (`PW_LANE`,
    `currentAccount()`), `timeouts` (`stall.silence`, `admission.max_wait`, finite action / navigation),
    `progress-reporter` (annotations), `playwright.config` (new environment variables).
  - **Instructions (A1, A2, A5, A8)** — the fresh-session line, plain script command shapes, the first-draft card,
    `references/rule-registry.md` (one home per rule, checked by `selftest-references.mjs` case 4) and
    `references/schemas/script-payloads.md`; new blocks `<capacity_and_lease>`, `<parallel_readiness>`,
    `<publication>`, `<run_acceptance>`; SKILL.md workflow, rules, scripts table and `allowed-tools`; INPUT.txt.
  - Renderer (`render-run-report.mjs`, mirrored in 5b): `--base` (drafts), `--gate` (gate hash in the provenance),
    `NO VERDICT` smoke word — backward compatible, no golden regenerated; `selftest-run-report.mjs` 32 → 35.
- **link-qc-5b-test-run-manual-cli** — the byte-identical renderer and harness mirror updated with skill 5's.
- **Repo** — CLAUDE.md (scripts, harness count 17 → 23, checklists), README (skill 5 section, harness list).

### Skill 5 1.2.0: performance baseline instrumentation (Phase 0 of the optimisation plan)

Measurement only — nothing a run does, decides or reports changes.

- **link-qc-5-test-run-automation** — `metadata.version: "1.2.0"` (MINOR: new script, new summary field, new flags).
  - New `scripts/profile-run.mjs`: measures a finished run for a performance baseline. From a Claude Code transcript
    (optional labelled `--windows`, e.g. skill-5 work vs side work): API calls, cache reads / writes, uncached input,
    output, context per call and its segments (start size, growth per call), full-prefix cache writes, tool calls by
    category, approval paths with p50 / p90, and the model / tool / background-wait / user-wait time split (active time
    = wall span − waits for the user). From a story's `artifacts/progress`: Playwright time, executions per TC, workers
    and average concurrency, hung and login steps, telemetry peaks. Read-only; aggregates only — no transcript text,
    command, path, step title or note is ever printed. Harness `selftest-profile-run.mjs` (7 cases, hand-computed
    fixture values, a no-leak check).
  - `run-stage.mjs`: every stage summary carries `telemetry` (`skill5-telemetry/1`) — host memory / CPU and event-loop
    lag every `--telemetry-interval` (2 s), the running command's process tree (count, working set) every
    `--tree-interval` (30 s), per command. **Observe only**: no decision, gate, command or report reads it;
    `--no-telemetry` switches it off. `selftest-run-stage.mjs` case 23 proves identical statuses, counts and
    Playwright command lines with and without it, and checks the cycle-safe process-tree walk.
  - Docs: SKILL.md Scripts table, execution.md (`<live_progress>` payload / summary), run-report.md §3.
- **Repo** — CLAUDE.md (script list, run-stage telemetry, the profiler, seventeen harnesses), README (script / reference
  counts, harness list).

### Skill 5 1.1.0, skill 1: five defects found in the skill 5 review fixed at the root

Each fix has a regression test that fails on the old code and passes on the new.

- **link-qc-5-test-run-automation** — `metadata.version: "1.1.0"` (MINOR: new payload fields, new harness).
  - `run-stage.mjs`: Playwright wipes its outputDir before every command, and every command shared
    `artifacts/test-output/` — the next group, the isolation check or the next stage deleted the traces and failure
    screenshots the heal still needed (and `failures[].screenshot` pointed at deleted files). Every command now gets
    its own `artifacts/test-output/phase-{N}/{stage}-{group}[-attempt{n}]/` (payload `groups[].outputDir`; the
    attempt number also counts these folders, so none is reused); `pruneOutput` removes earlier phases' folders and the
    old flat layout at each call and keeps the phase's newest 100 (`output_pruned[]`, a warning when this phase is
    trimmed); `--extra last-failed` gets the previous command's `.last-run.json` seeded (Playwright reads it before
    wiping). `selftest-run-stage.mjs` case 22; the fake Playwright now wipes its outputDir and writes per-test
    failure files and `.last-run.json` like the real one. Docs: run-report.md §3, results-and-evidence.md, INPUT.txt,
    the config template's `PW_OUTPUT_DIR` comment.
  - Heal Log: execution.md's timeout calibration said "column 7 = the evidence path", but column 7 is the
    Approved-requirement reference (automation-rules.md §5). It now names the columns: Reason = the evidence path,
    Approved-requirement reference `n/a — no expected value changed`. Every other Heal Log reference checked
    (run-report.md, structured-returns.md, the fixture report and run file, the timeouts template) — consistent.
  - Smoke-gate STOP: it needs `<bug_report_format>` and the report contract, which loaded only at Workflow rows 7-8,
    after the stop. Workflow row 5 now loads `final-run.md` + row 8's references only at a smoke-gate stop, and the STOP (and
    the honest stop after two smoke retries) says to load them; final-run.md's header notes that step 1 does not
    apply there. Normal runs load nothing earlier.
  - `scripts/selftest-references.mjs` (new, 3 cases): Heal Log columns cited by name and matching §5, the smoke-gate
    STOP's needs loaded by the stopping activity, the block index against the blocks.
  - Token cost: the wording added for these fixes is offset by trims in the passages it touched (duplicated label,
    slicing and "read my comments" wording, a shorter SKILL.md intro): SKILL.md 13.7 → 13.6 KB; a full run's
    mandatory loads 265,195 → 265,194 B (net ≈ −3 tokens).
- **link-qc-1-generate-update-testing-structure** — `sync-qa-skills.mjs`: a repeated `--only` kept only the last
  skill (`parseArgs` keeps the last value; its shape is mirrored in skill 5's scan-lib, so it stays) — `only` now
  comes from `lib.mjs` `argValues()` (every repeated value, a comma list too; a single `--only` unchanged); the
  `summary` keyed `MISSING-IN-SOURCE` as `missing_in-source` (only the first dash replaced) — now `syncSummary()`
  (`missing_in_source`). `selftest.mjs` case 14; `references/skills-sync.md` (repeat `--only`, the summary keys).
- **Docs**: CLAUDE.md (run-stage outputDir, the references harness, sixteen harnesses, skill 1 case 14), README
  (version, harness list), skill 5 `INPUT.txt`.

### Skill 5 1.0.0: scratch investigation runner, skill versions in /sync-skills, lighter references

Skill 5 had no way to look at the live application during a heal without running a whole stage, no
version a consumer project could see, and references that re-explained standard Playwright and restated
the same rule in several files. It now has a probe runner that reuses the project's own Playwright, a
semantic version that `/sync-skills` reports, and about 18 % less instruction text over a full run with
every gate kept.

- **link-qc-5-test-run-automation** — `metadata.version: "1.0.0"` (first versioned release).
  - `scripts/scratch.mjs` (new): `run` executes ONE probe from `{automation_root}/test-results/qa-scratch/`
    with the consumer's own `@playwright/test` through a generated overlay `scratch.config.ts` over the shared
    config (1 worker, no retries, list + json reporter, trace + screenshot on, no globalSetup, one project);
    run-stage variables removed; refuses a probe outside the folder or one with `captureEvidence`, its own
    screenshot, `storageState`, file writes, `process.env`, a printed credential or a TC id, and refuses while
    a stage's progress file is fresh; credential filtering, a write outside `test-results/` → `violation`;
    payload `kind: investigation`, `officialResult: false`. `clean` removes the folder. Checked by hand against
    a real `@playwright/test` 1.63 (overlay loads, project globalSetup / reporter skipped, a browser probe runs).
  - `scripts/selftest-scratch.mjs` + `fixtures/scratch/` (new, 13 cases) — refusals, overlay, environment,
    secrets, payload, timeout kill, write guard, clean, and the probe being invisible to
    `validate-automation.mjs`, `impact.mjs` and `config-inventory.mjs`.
  - `references/scratch-investigation.md` (new, `<scratch_investigation>`): when (source + trace cannot
    decide), how, and the limits; loaded only at an AMBIGUOUS selector or an unexplained failure. Wired into
    `<selector_resolution>`, `<first_run>` step 3, the run-stage rule of SKILL.md, `allowed-tools`, and
    Checkpoint B / `<quality_checklist>` through new compliance item 50 (no probe left or cited).
  - Token optimization (no gate removed; every `<tag>`, § and step number kept): generic Playwright
    explanations removed; one home per rule with pointers elsewhere — compliance-checkpoints old §3 / §4
    became pointers to §3a / §4a, `<quality_checklist>` one line per check naming its home, validator.md no
    longer mirrors `RULES` / `LIMITS` (the payload carries them), execution.md no longer narrates
    `run-stage.mjs` internals, final-run.md field lists instead of JSON examples, run-report.md renderer
    internals shortened. SKILL.md 15.3 → 13.7 KB; SKILL.md + mandatory references over a full run 322 → 265 KB
    (≈ 79.7k → 65.7k tokens, chars ÷ 4). Pointer fixes: final-run "§6" → §7 (run-file schema), "§4" → §4a,
    intake's broken troubleshooting link and the no-op legacy-heading note (`(skill 6)` → `(skill 5)`),
    execution's "readiness gate second" → third.
- **link-qc-1-generate-update-testing-structure** — skill versions: `lib.mjs` `skillVersion` (front-matter
  `metadata.version`), `compareSemver`, `versionStatus`, `scanSuite().versions`; `sync-qa-skills.mjs` reports
  `versions[]` (installed / source / status; `installedAfter` on `--apply`, `installedBefore` across a self
  re-run); `validate-setup.mjs` lists installed versions in `QA Skills` and WARNs `Skills current` when one is
  behind; `selftest.mjs` case 13; `references/skills-sync.md`, `validation-contract.md`, `output-format.md`.
- **commands/sync-skills.md** — the report table gains the version column and the outdated-skills line.
- **Docs**: CLAUDE.md (layout, skill versions and bump rule, scratch runner, validator wording, fifteen
  harnesses), README (skill 5: references, scratch investigation, version; Keeping projects up to date:
  versions; Contributing: bump rule; harness list), skill 5 `INPUT.txt`.

### Skill 9: retest through the automation or playwright-cli, update the run report in place, attach evidence after the close

A retest replayed a bug's steps through the Playwright MCP and was not allowed to touch the run report, so a
fixed bug never changed a TC's status or the story's pass rate (user decisions, 2026-10-19: an automated TC is
re-run from skill 5's automation code; every other bug is retested through playwright-cli; the Playwright MCP
is no longer used by skill 9; the LATEST run-report phase is updated in place; the evidence is uploaded to the
Azure bug after it is closed or reopened).

- **link-qc-9-retesting**
  - `SKILL.md` / `INPUT.txt` rewritten: one route per bug (automation re-run · playwright-cli), the probe and
    the ONE combined ask cover only what the chosen routes need, the Azure order is state transition → read
    back → evidence upload → read back, the summary gains the route, the TC row before → after, the pass rate
    before → after and the page gate. `allowed-tools`: skill 5's `run-stage.mjs` / `impact.mjs` /
    `render-run-report.mjs`, the two `playwright-cli` forms, `mcp__azure-devops` and the two attachment tools;
    `mcp__playwright` removed.
  - New `references/automation-rerun.md`: route decision (`impact.mjs fingerprint` + the latest phase's run
    plan), runner readiness, one background `run-stage.mjs --run rerun` call per stage against
    `.runs/phase-N.json`, the verdict table (a test-code / environment / rate-limit failure is no verdict and
    goes to skill 5; skill 9 never edits automation code), evidence.
  - New `references/browser-cli.md`: the playwright-cli route adapted from 5b (full TC when it has a row in the
    latest phase, else the bug's own steps; sessions `qa9-…`, attended / secret-name login, step → command map,
    evidence under `retest-cli--{lang}--r1`, hygiene).
  - New `references/report-update.md`: the in-place update of the latest phase (Results rows, a
    `{Stage} (retest — skill 9)` row, Total, Outcome, Bugs table, Retest bullet, Deviations, header, run-history
    row), the matching `.runs/phase-N.json` edits (`retests[]` append-only), the bug report, and the render
    (dry run to gate PASS with no mismatch, then `--write`). Verified on skill 5's run-report fixture: gate PASS,
    no mismatches, pass count 2 → 3 of 5.
- **link-qc-7 / 8 / 9** — `references/qc-contract.md` (mirror, three identical hashes): §6 retest evidence name
  `BUG-{n}-{TC-ID}-phase-{N}-retest-{variant}-{file}` and the state-then-upload order; §7 rewritten (routes, no
  Playwright MCP, the in-place latest-phase rule replaces "no run JSON or historical phase edits").
- **link-qc-5-test-run-automation** — `references/run-report.md` §3 / §4 / §5 / §7, `results-and-evidence.md`
  and the `SKILL.md` history rule document the one exception: skill 9 updates the LATEST phase in place. No
  script, template or golden changed.
- **link-qc-5b-test-run-manual-cli** — `SKILL.md`, `references/run-report-manual.md` and `execution-rules.md`
  name the same exception.
- **link-qc-1-generate-update-testing-structure** — playwright-cli and the browser secrets file now serve skills
  3c, 5b and 9 (`preflight.mjs` warns when skill 9 is installed without the CLI; row texts in
  `validate-setup.mjs`, hints in `sync-qa-skills.mjs`, comments in `lib.mjs` and the secrets scripts,
  `SKILL.md`, `INPUT.txt`, `toolchain.md`, `mcp-setup.md`, `validation-contract.md`, `skills-sync.md`,
  `output-format.md`, `run-modes.md`, `testing-layout.md`).
- **link-qc-12-adhd-output-style** — the skill 9 row, grouping, timing and status example.
- **Docs**: README (layout line, pipeline box, `### 9 — retesting`, MCP table, playwright-cli scope, Azure loop
  line), CLAUDE.md (layout, secrets / `--tools` scope, skill 9 `allowed-tools` convention, a hard rule, the Azure
  loop MCP rule and the producer-documents exception).

### Skill 5: targeted re-run instead of the clean full re-run; parallelism that never changes a status

The final run re-ran every TC, so a 30-TC story ran at least twice, and side-by-side tests could turn a
correct TC red when the application rate-limits a service (user decisions, 2026-10-19: re-run only what a
fix touched; app-bug failures keep their first-run result; no storageState — every test keeps logging in
through the UI and login is paced instead; rate limits are detected and learned, never asked; the second
pass is called "re-run").

- **link-qc-5-test-run-automation**
  - New `scripts/impact.mjs` + `selftest-impact.mjs` + `fixtures/impact/` (a mini POM project): a per-TC
    code fingerprint (test call, hooks, spec / describe remainders, page-object members reached —
    class-aware, by-name fallback across the import closure, never a name guess —, closure-module
    remainders, re-exports, tsconfig `paths`, `timeouts.ts` per key, config / Playwright version / data
    files / setup journeys; `@run:` tags, comments, whitespace and a describe's `mode` never count;
    anything dynamic = always stale) and `select` (stale / fresh / no verdict / never run / shared-test
    closure / outside scope). Read-only and fail-safe.
  - `<second_run>` (`references/final-run.md`) is now the **re-run**: after the heal, only the stale TCs
    and the TCs without a verdict run again (`run-stage.mjs --run rerun`, healed TCs with `--burn-in`),
    their attempts merge into the same phase (latest attempt by start time wins), everything else keeps
    its first-run result, "Re-run not needed" when nothing changed; Checkpoint B gains the per-TC
    results-freshness check (`stale: []`) instead of "any result older than the last change → BLOCKED".
    Activity 7 is "Re-running Fixed & Impacted Tests"; stage labels "(first run)" / "(re-run)".
  - `run-stage.mjs`: `--run first|rerun` (`final` refused with a hint); attempt numbers per command;
    `--burn-in` (workers 1, `--repeat-each=3`, ceiling × 3, any failing repeat = FAIL); the automatic
    **isolation check** (a FAIL beside other tests, or with a refused request inside its failing step, is
    re-run alone after a `Retry-After` cool-down — `--cooldown` / `--cooldown-max`; pass alone = parallel
    interference and the overlapping tests are re-checked alone; refused again = INCOMPLETE `rate_limited`;
    mass-failure breaker); refusals slow the rest of the stage (cool-down, half the workers, scaled
    ceiling); `run_plan_adjustments[]` applied; serial-chain followers NOT_RUN "depends on"; phase-wide
    cumulative counts and smoke gate (by start time, fail % over TCs with a verdict); per-call code
    fingerprints in every summary; `PW_RATE_LIMIT_FILE` / `PW_RATE_LIMIT_STATE` / `PW_RATE_LIMITS`.
    `selftest-run-stage.mjs` 13 → 21 cases; the fake Playwright nests describes, repeats, runs side by
    side and writes 429 records.
  - New assets `network-guard.template.ts` (records 429 / 503 + Retry-After and policy headers for the
    application's own origins; reserves start-of-test slots before any step opens) and
    `rate-limit.template.ts` (cross-worker sliding window from `PW_RATE_LIMITS`; `rateLimitSlot` for a
    mid-test call); `timeouts.template.ts` gains `rate_limit {max_start_wait, in_step_wait, cooldown,
    cooldown_max}`; the config template documents the new env vars and chain-only serial describes.
  - Run plan (`references/run-plan-and-config.md`): the guarantee "parallelism never changes a status";
    own-data TCs may run parallel; lockout TCs in an `account:{A-ID}` lane; `rate_limits[]`; serial
    describe only for a true chain. Prose in sync: SKILL.md, INPUT.txt, references `execution`,
    `code-generation`, `code-craft`, `compliance-checkpoints`, `structured-returns`, `run-report`,
    `automation-rules`, `azure-devops`, `intake`, `results-and-evidence`, `test-data-readiness`.
  - Renderer: `rate_limited` in the classification catalogue and the sort order; INCOMPLETE rows accept
    `rate_limited` / `interrupted: …` / `cleanup_incomplete` and the documented `interrupted:` /
    `not started:` reasons no longer warn; `selftest-run-report.mjs` case 32; goldens regenerated (sort
    order only).
- **link-qc-5b-test-run-manual-cli**: byte-identical copies of the renderer, its harness, the template and
  the run-report goldens; the manual-run golden regenerated (sort order only). No behaviour change.
- **link-qc-12-adhd-output-style**: re-run label and example, isolation-check line, "results of record".
- **Docs**: README (skill 5 parallelism and targeted re-run, harness list); CLAUDE.md (layout, scripts,
  impact.mjs, hard rules, keep-in-step list, fourteen harnesses).

### Skill 5: lighter instructions, stage-based progress, activity names

Skill 5 carried a 2,848-line `SKILL.md` (~56k tokens) on every turn and polled its test runs from
the model. It now loads ~14 KB up front, reads each activity's reference once, runs every stage as
one monitored script call, and reports once per finished stage with activity names (user decision,
2026-10-16). No rule, gate or checkpoint changed; the `## Phase N` run counter of the report is
unchanged.

- **link-qc-5-test-run-automation**
  - `SKILL.md` is now a ~180-line orchestrator: the role, the rules that hold in every activity,
    the workflow (activity · internal step · what · which reference to load), a block index, the
    scripts, modes and returns. Every block moved byte for byte into one reference per activity
    and kept its `<tag>`, so every pointer still resolves: `intake.md`, `results-and-evidence.md`,
    `azure-devops.md` (loaded only when `ADO-MAP.md` exists), `code-generation.md`,
    `run-plan-and-config.md`, `open-questions.md` (only when a TC was parked), `coverage.md`,
    `test-data-readiness.md` + `test-data-preparation.md` (the twelve principles, byte-identical
    with 3b / 3c / 5b — only when an item is missing), `execution.md`, `final-run.md`,
    `structured-returns.md` (end only). `<checkpoint_a>` / `<checkpoint_b>` moved verbatim into
    `compliance-checkpoints.md` §3a / §4a (one self-reference re-pointed). `run-report.md` now loads
    only at the final report. Each reference is loaded once.
  - Duplicates removed: `<source_of_truth>`, `<test_modifiers>`, `<wait_policy>` and the coverage
    "three numbers" section are short forms pointing to `automation-rules.md` §1-§4 / §6; the few
    sentences that existed only in SKILL.md moved there first.
  - Description cut from ~6,300 to ~800 characters, trigger phrases first (two added: "write
    Playwright automation for the user story", "execute the automated tests"); the old one was
    truncated in the skill listing before its triggers.
  - New `scripts/run-stage.mjs`: runs ONE stage (every run-plan group in plan order, one command per
    group from the project's `cli.js`, no shell), sets the `PW_*` environment and the next free
    `-attempt{n}`, builds ONE lookahead `--grep` with tag-end guards (the "do repeated `--grep` flags
    AND?" check is gone), refuses `--reporter` / `--config` / `--retries`, runs `watchdog.mjs` every
    few seconds on a stage-filtered group file, kills the process tree only on `FROZEN` — or past
    `PW_GLOBAL_TIMEOUT` + margin as a new outer-ceiling stop —, applies the freshness gate, writes a
    tailable progress log (line output, 30 s status lines, credential-looking lines withheld) and
    returns one compact payload + a stage summary with the ready, cumulative stage message.
    `selftest-run-stage.mjs` + `fixtures/run-stage/` (a fake Playwright that misbehaves on purpose):
    13 cases.
  - `<live_progress>` rewritten: one message at run start, one per finished stage (Smoke; Positive
    and Negative cumulative), immediate messages for a stop or blocker; nothing on a timer, per
    poll or per activity change; labels are activity names (Reviewing Requirements & Test Cases …
    Preparing Final Report, "first run" / "final run"), never "Phase N". `<staged_execution>`,
    `<first_run>` steps 0 / 1 / 4 and `<second_run>` step 1 run through the script; `artifacts/progress/`
    is emptied with `artifacts/stages/` at phase start. Structured returns: "Final run — Results",
    "Run number", "Activities completed"; two checklist items follow the new execution.
  - `watchdog.mjs`: a test covering several TCs that is in flight at a freeze is now reported
    interrupted for each TC (was "not started"); `--stop-reason` names a non-freeze stop in the
    reasons (the outer-ceiling kill). `selftest-watchdog.mjs` cases 11-12; golden unchanged.
  - `references/run-report.md` §3 (`*.plan.json`, `*.summary.json`, the watchdog file on a ceiling
    stop, the attempt rule), §4 (ceiling-stop reasons), §7 (`watchdog_events[].action`);
    `automation-rules.md`, `code-craft.md` §9, `INPUT.txt` (progress you see, artifacts, harness counts).
- **link-qc-12-adhd-output-style**: skill 5's progress is per stage with activity names (§E,
  `qa-pipeline.md` §2 opener, §4, examples).
- **link-qc-5b-test-run-manual-cli**: `run-plan.md` §3 no longer calls its per-TC line "skill 5's shape".
- **Docs**: README (skill 5 layout and progress, the runner, self-test list); CLAUDE.md (layout,
  scripts, the runner exception, keep-in-step locations, twelve-principles location, thirteen
  harnesses, the hard rule).

### Test runners (5, 5b) and live validators (3b, 3c) prepare missing test data instead of skipping

Shared, word for word in the four skills: the **twelve preparation principles** and the **consent
by way** table (discover before skipping in the order learning file → automation helpers → the
application's source code → UI journey → DB helper → manual; the skill prepares the item itself; a
UI journey needs no question, an existing helper runs under the run's data-changes "yes", an
endpoint read from the source code and a database write each need an explicit "yes" asked once
after discovery; temporary seed in the scratch folder, never new code in the repository;
dedicated, right-sized fixtures; verified on the oracle before use; system-stamped values read
back and routed to skill 3; the real rule checked, not just the screen; `NOT CREATABLE` with
evidence instead of "data missing"; a permission refusal stops the step; no secrets anywhere;
keep or clean up asked once after the run, default keep).

- **link-qc-5b-test-run-manual-cli**
  - Invariant 10 and workflow steps 6 / 6b / 11: missing data is prepared, not skipped; skips only
    as `data_missing` (no way found), `not creatable` (evidence) or `QC declined`.
  - New `references/test-data-preparation.md` (principles, inventory of record, the five statuses
    incl. `NOT CREATABLE`, the nine preparation steps, the two questions, readiness decisions,
    learning-file lines, worked example with four MISSING items and no "data missing" outcome).
  - `intake.md` §3 (consent and keep / clean-up rows), `execution-rules.md` §3-§5 and §7,
    `run-report-manual.md` (`Data preparation` Run bullet, the nine-column readiness table, the
    stamped-value Deviation shape, `data_readiness` now written to the run file), `run-plan.md`,
    `learning-file.md` (prepared fixtures, not-creatable evidence, consent answers),
    `ai-response-rules.md`, `INPUT.txt`.
  - `self-review.md`: fourteen checks (no `data_missing` where a way existed; every prepared item
    verified before its dependents; no seed left in the repository; no credential in any output);
    hard-check failures now consistently `app_bug`.
  - Harness: the manual-run fixture gains a `prepared (api)` item with a stamped value, a
    `skip — not creatable` TC and a stamped-value Deviation; golden regenerated;
    `selftest-manual-run.mjs` asserts the readiness counts.
- **link-qc-5-test-run-automation**
  - PHASE 2.6 rewritten: helpers found through the manifest paths and a generic search; the
    application's source code searched for create endpoints (skill 10's profile first); the QC
    asked only for an endpoint from the source / a DB write and for gaps with no way; UI journeys
    and existing helpers prepared without asking; non-interactive default prepares the automatic
    ways; temporary seed (kept as a fixture only on request); dedicated right-sized fixtures;
    seed-once kept; verify before use; stamped values propagated through the test-data layer;
    rule-level verification; `NOT CREATABLE` distinct from `IMPOSSIBLE`; refusals stop and ask;
    keep by default, clean-up asked once after the run; `data_readiness` keys aligned with the
    fixture (`gaps` / `predicted_skips`) plus `identifiers` / `stamped_values` / `verified_on`.
  - `references/run-report.md` §4 readiness row (nine columns, decision vocabulary, counted by the
    renderer) and §7 run-file shape; checklist items, the `data_missing` failure-table row, the
    learning-file line, the final-message block and summary row; `INPUT.txt`.
  - `scripts/render-run-report.mjs`: the readiness table's `Decision` column is parsed into
    per-phase counts (`document.phases[].readiness`), shown as a `Decisions:` line, legacy bare
    words still accepted, `unknown-readiness-decision` warning; a bare `all ready` body renders
    as the verdict. Fixture and golden updated; harness case 29. Mirrored to 5b.
- **link-qc-3c-validate-manual-test-cases-cli**
  - Invariant 18 rewritten to the consent model; workflow step 4b (consent ask), steps 8 / 9 / 11;
    READ-ONLY / COMPARISON lines; Permissions (temporary seed through the normal permission flow).
  - `references/test-data-resolution.md` rewritten: principles + consent table (`SHARED-3B-3C`
    blocks), `api` available through an existing helper or an endpoint in the source (pending the
    user's yes), the nine-step preparation run for every way, delivered statuses (kept → `READY`,
    removed → `MISSING` with a recreate note, `NOT CREATABLE` with evidence), one post-walk ask
    (keep / clean-up + undecided items), return lines, worked example with TEST-DATA rows and TC
    stamps.
  - `walk-rules.md` §3a / §6 / §6a, `discovery-plan.md`, `intake.md` §3, `patch-rules.md` §3 / §6
    / §7 / §8, `self-review.md` check 12, `cli-vs-mcp-comparison.md` (both runs switched off),
    `tc-format-contract.md` (stamp key `data`), `INPUT.txt`.
- **link-qc-3b-validate-manual-test-cases**
  - Full data-changes model (user decision, 2026-10-13): new invariants 16 (data changes) and 17
    (test data), `mcp-pass.md` §3a, the data-changes question in `intake.md` §3.
  - New `references/test-data-resolution.md` — 3c's file with the Playwright MCP wording in the
    tool sections and the `SHARED-3B-3C` blocks byte-identical; preparation only for items whose
    dependents are inside the chosen scope (`scope-gate.md` §1 item 8, §4); workflow steps 7c
    (consent ask), 8b (preparation), 9, 11; `patch-rules.md` §3 / §6 / §7 / §8 (`Data changes`
    and extended `Test data` return lines, `Data plan` audit line); `self-review.md` check 11;
    `tc-format-contract.md`; `INPUT.txt`.
- **Mirrored across 3 / 3b / 3c** (`validation-states.md`, `learning-file.md`, `html-page.md`):
  draft reasons `data missing — D{n}` / `data not creatable — D{n}`, the `data:` stamp key, the
  prepared-fixture and not-creatable learning lines, the fifth test-data status.
- **link-qc-3-generate-manual-test-cases** (shared renderer and TEST-DATA contract)
  - `scripts/render-tc-review.mjs`: `NOT CREATABLE` accepted as the fifth TEST-DATA status,
    counted (`counts.testData.notCreatable`), badged `d-not-creatable`; the data header note shows
    five counts (EN + AR); sample fixture gains a `NOT CREATABLE` item and a Problems row; goldens
    regenerated; harness case 29 (31 cases incl. 0 and 27). `assets/report-shell.template.html`
    gains the badge rule (mirrored five ways: 3, 3b, 3c, 5, 5b).
  - `references/deliverables.md` / `tc-design.md`: five status words, `NOT CREATABLE` never written
    by skill 3, "3b / 3c" as live checkers.
- **link-qc-12-adhd-output-style** overlay rows for 3b, 3c and 5b.
- **Docs**: README sections for 3b, 3c, 5 and 5b; CLAUDE.md (the principles as a hard rule, the
  3b/3c shared-block rule, reference and harness counts, the changelog convention in *Git*).
