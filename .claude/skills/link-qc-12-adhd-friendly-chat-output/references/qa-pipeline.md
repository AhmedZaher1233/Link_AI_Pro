# QA pipeline overlay — detail and worked examples

Companion to `../SKILL.md` section "QA pipeline overlay (the Link QC skills)". Read when
`/link-qc-12-adhd-friendly-chat-output` is active and one of the QA skills is running. Nothing here changes a skill; it
changes only how the CHAT around the skill reads.

## 1. The pipeline and where humans stop it

| Order | Skill | Writes (never reshaped) | Human gate (becomes the first line) |
|---|---|---|---|
| 0 | `link-qc-0-setup-qa-project-foundation` | `Testing/` layout, `project-learning.md` | none — report only |
| 1 | `link-qc-1-create-risk-based-test-strategy` (optional, once per project, updated when the specification or the timeline changes) | `Testing/Test-Strategy/test-strategy.md`, `detailed-testing-plan.md` (priority per requirement in section 5.1, the run sheet in section 8.1), `questions-and-assumptions.md`, `capability-assessment.md` | none — not a gate: skills 2, 3L, 5.1, 5.2, 13 and 8 read the plan for priorities when it exists and work as before when it does not. One question on the first run (product or not), then one table of everything missing; the status stays Draft until the user reports the QC Lead's approval |
| 2 | `link-qc-2-review-requirements-for-testability` | `Testing/Requirements/[SPEC-*/]US-{id}-{name}/REQ-*.md`, Full Review Template | Intake gate: one open question at a time, after `project-learning.md` was consulted |
| 3L | `link-qc-3L-design-manual-test-cases-lite` (one pass, one file of rules) | `Testing/Manual_Test/TestCases/[SPEC-*/]US-*/TEST-CASES*.md` (every TC `draft — not app-validated`; URLs / accounts / shared data as `[E1]` / `[A1]` / `[D2]` tokens; `[HUMAN]` steps where no test interface exists), `TEST-DATA*.md` (§0 Environment, §1 Accounts, data items); NO HTML review page (no skill renders one — the Link QC Workbench app shows the test cases as pages) | Reviewer reads the .md, answers the open questions, then sets `Status: APPROVED`. One batch of at most 4 questions before designing |
| 4 | `link-qc-4-plan-and-run-all-tests-for-a-spec` (above the chain, optional — runs 13, 5.1 and 5.2 as workers on one spec) | `RUN-PLAN-{feature}.md`, then the story's merged `TEST-RUN-REPORT-{feature}.md` + page, `BUG-REPORT-{feature}.md` and `EXECUTION-SUMMARY-{feature}.md` | ONE stop: the run plan — Approve and run · Change something · Save the plan only. After the approval it asks nothing; the line `You can leave now` says when the tester may go |
| 5.1 | `link-qc-5.1-validate-test-cases-live-in-app-lite` (optional, before or after approval, through playwright-cli — no MCP) | the two documents patched in place (validation states, corrected steps, Potential Bugs, test-data statuses), plus `evidence/` screenshots for potential bugs | none — not a gate, and NO scope gate: every TC is walked on every run. An APPROVED document is read-only until the reviewer authorizes the revision, and goes back to `PENDING HUMAN REVIEW` only if something changed. Its only asks: one batch at the start (base URL, login method per account, data changes yes / no), attended login (one "done" per account) and the revision authorization on an APPROVED document. Not installed CLI → BLOCKED with `/sync-skills --tools` |
| 5.2 | `link-qc-5.2-automate-and-run-playwright-tests-lite` (the automation run — one `SKILL.md`; runs on this PC, or on the team's Azure pipeline when skill 16 is installed) | into the story folder `Testing/Automation/reports/[SPEC-*/]{story}/` — Playwright specs + POM, `TEST-RUN-REPORT-*.md`, `BUG-REPORT-*.md`; failure-only screenshots | Every question in ONE opening round, then none (`--pipeline`: none at all, defaults) · approval: `APPROVED` proceeds, otherwise approve now / run without approval / stop (no answer → BLOCKED) · data changes allowed on QC / test, per TC on staging, never on production · on Azure: the push to the tester's own branch · Checkpoint A and B (never a stop — a failed check costs only its TCs and is listed under Problems) · 30% smoke gate (heal ≤ 2; application-error majority stops, never asks) · `[HUMAN]` TCs listed `MANUAL` · verdict AUTOMATION COMPLETE / COMPLETED WITH PROBLEMS / ENVIRONMENT_BLOCKED / BLOCKED |
| 13 (5b) | `link-qc-13-run-manual-tests-with-playwright-cli` (optional, the manual run through playwright-cli — no MCP, never installs, never a password) | the run report set into the story folder `Testing/Automation/reports/[SPEC-*/]{story}/` — `TEST-RUN-REPORT-*.md` + rendered `.html`, `BUG-REPORT-*.md`, `.runs/phase-N.json` (one phase counter and one `BUG-{n}` sequence per story) — plus assertion-point screenshots and, for every AI chatbot TC (`AI Oracle` field), `reply.md` beside the screenshot; never the TC document except its `Status:` line on "approve now" (a design problem → a re-run of skill 3L) | Entry: `APPROVED` proceeds, otherwise approve now / run without approval / stop (independent of 4 and 5.2; 5b gates nothing) · attended login (one "done" per role) or secret names · the data-changes yes/no · 30% smoke gate — application-error majority stops the run, NO heal · `PARTIAL — human step pending` for `[HUMAN]` TCs · `ai_rubric_failure` when a reply misses its rubric |
| 6 | `link-qc-6-audit-ui-against-design` (beside the chain, per screen, any time) | `Testing/UI-Testing/Reports/UI-Visual-QA-<page>.md` + evidence crops, `Learning-UI.md`, `Coverage-Index.md` | none — not a gate. One combined ask before the browser opens (languages, role, credentials, environment); Open Questions answered by the product owner become bugs or rules |
| 8 | `link-qc-8-retest-fixed-bugs` (optional) | every bug re-executed through playwright-cli — never the Playwright MCP, never automation code; the LATEST run-report phase updated in place (TC rows, totals, pass rate, run file, page re-rendered by skill 13's renderer), BUG-REPORT Status/History (+ incidental entries), retest evidence, the ledger `ADO-BUG-MAP.md`; Azure close / reopen, THEN the evidence upload. A bug that is not in Azure yet is skipped (upload it with the Link QC Workbench app first) | Pre-flight ask before anything executes (environment, data changes, URL, login method per role, language switch); `resolved` only after a positive observation; page delivered at gate PASS |
| 9 | `link-qc-9-check-spelling-and-grammar-arabic-english` (beside the chain, any time, optional) | `SPELLING-REPORT-{scope}.md` + its CSV copy in `Testing/Spell-Check/{scope}-{date}/` | none — not a gate. One opening question round, the language first (Arabic / English / Both); nothing to approve |
| 10 | `link-qc-10-audit-implementation-vs-requirement` | project profile, Implementation Analysis report | none — report only |
| 11 | `link-qc-11-find-undocumented-business-rules` | export doc `PENDING PO APPROVAL` in the story folder | PO fills the decision block -> re-run `--apply-approved` |
| 14 | `link-qc-14-visualize-plan-as-html` (beside the chain, any time) | one HTML breakdown of a plan / spec document (answers optionally saved to the feature's `clarification_register.md` or the plan itself) | none — not a gate. One question before building: where Save writes the answers |
| 15 | `link-qc-15-setup-azure-devops-self-hosted-agent` (beside the chain, optional — before 16 when the pipeline runs on your own machine) | the Azure Pipelines agent on THIS Windows machine (a Windows service, registered in a pool); a setup report outside the project | none — not a gate. One confirmation before every change to the machine or to Azure DevOps (create a pool, the install plan, replace / remove an agent) |
| 16 | `link-qc-16-create-azure-classic-playwright-pipeline` (beside the chain, optional — once the automation is on a branch) | Classic build definition(s) in Azure DevOps; `{automation root}/ci/` in the repository | none — not a gate. One message for branch / pool / environment / module / retry options; a confirmation before the commit, each definition and each queued run; Production confirmed per run. 5.2 runs one story on it (`--run-on azure`) after its own opening questions |

Rule: the gate is the message's first line, with the path. The skill's own report follows,
complete.

### 1a. Three facts that stay short in chat (SKILL.md section C2)

- **Reference tokens** — say `[A1]`, `[E1]`, `[D2]`, never the value behind them. Missing row →
  one gate line: `Add row E2 (mail sandbox) to TEST-DATA-{feature}.md, then re-run skill 3L.`
- **`[HUMAN]` steps** — one count per message: `2 TCs stop at a [HUMAN] step — needs a human run.`
  Never "skipped", never "N/A". Skill 5.1: `draft (human step pending)`. Skill 5.2: `MANUAL`, 5b: `PARTIAL — human step pending` — never PASS.
- **English default** — the review / report is English unless this run passed `--lang ar`. No
  language question, no "saved preference".

## 2. Turn opener — one line, always

```
Skill {n} · {Phase x of y} ({phase name}) · {US-id story name}[ · story a of b] · {one progress fact}
```

Skills 3L, 5.1 and 5.2 have no numbered phases: the slot is the activity (`TC design`, `Live walk`, `Smoke`, `Positive`, `Negative`, `Heal`, `Report`).

Examples:

- `Skill 1 · Risk analysis · Leave portal · 24 of 31 requirements rated · 4 blocking questions`
- `Skill 2 · Dependency check · US-4410 Leave balance · 2 of 3 dependency REQs resolved`
- `Skill 3L · TC design · US-1234 Yearly leave · story 2 of 4 · 18 TCs drafted`
- `Skill 5.1 · Live walk · US-1234 Yearly leave · all 18 TCs · tool cli · 11/18 observed`
- `Skill 5.2 · Positive · US-1234 Yearly leave · smoke 9/9 passed, positive 12/14 passed`
- `Skill 5b · Phase 3 of 4 (smoke) · US-1234 Yearly leave · 4/9 run · 0 failed · tool cli`
- `link-qc-6-audit-ui-against-design · Step 2C Pass 2 of 6 (computed styles) · Dashboard EN · Tier 1 · 1,847 elements measured`
- `link-qc-6-audit-ui-against-design · Step 2D (states) · Dashboard AR · no design → heuristic · 7/11 states driven`

## 3. Gate messages — before / after

### Skill 3L document ready

Before:
> I have finished designing the test cases for the yearly leave story. There are 27 test cases
> covering smoke, positive and negative paths in both English and Arabic. None of them has been
> checked against the application yet, and there are two questions I could not settle from the
> requirement. Let me know if you would like me to proceed.

After:
```
Review Testing/Manual_Test/TestCases/SPEC-leave/US-1234-yearly-leave/TEST-CASES-yearly-leave.md,
answer Q-1 and Q-2 (recommended answers inside), then set "Status: APPROVED" in it.

Skill 3L · done · US-1234 Yearly leave · 27 TCs (9 smoke / 11 positive / 7 negative), coverage 91.7% (design), all draft — not app-validated, 3 pending implementation.
The 3 pending ones: TC-ORD-021, -022, -026 (carry-over rules not deployed yet — tester's answer).

Optional before approval: /link-qc-5.1-validate-test-cases-live-in-app-lite on that document (about 1 min per flow + 1 per TC walked).
Next after approval: /link-qc-5.2-automate-and-run-playwright-tests-lite (publishing to Azure DevOps is optional and done outside the skills).
```

### Skill 5.1 done — approved document changed

```
Re-review Testing/Manual_Test/TestCases/SPEC-leave/US-1234-yearly-leave/TEST-CASES-yearly-leave.md and set "Status: APPROVED" again in it (it was changed with your authorization, so it is PENDING HUMAN REVIEW now). ADO-MAP.md exists → also publish the test cases again.

Skill 5.1 · done · US-1234 Yearly leave · all TCs · tool cli · 20 validated / 2 enhanced / 1 discrepancy / 3 not-implemented / 1 draft · progress 23/27
Potential bugs: PB-1 open (TC-ORD-014, balance rounds to whole days). Test data: unknown 3 → 0, missing 0 → 1 (D4 — see Problems).
Needs a human run: TC-ORD-030 (OTP from the test phone [A2] — no SMS test provider on UAT).
```

### Skill 5.1 — CLI missing / attended login / plan line (no scope gate)

```
Run /sync-skills --tools (installs playwright-cli and its browser), then re-run /link-qc-5.1-validate-test-cases-live-in-app-lite.

Skill 5.1 · BLOCKED · US-1234 Yearly leave · playwright-cli not installed
```

```
Log in as hr-manager in the browser window that just opened, then reply "done".

Skill 5.1 · Login · US-1234 Yearly leave · account 2 of 2 · attended login
```

```
Nothing to answer — the walk starts now.

Skill 5.1 · plan · US-1234 Yearly leave · walking all 18 TCs · 3 common flows once · tool cli
```

### Skill 5.2 finished with problems (it never stops to ask)

```
Fix the 2 problems below, then re-run /link-qc-5.2-automate-and-run-playwright-tests-lite — 25 of 27 TCs have a result.

## COMPLETED WITH PROBLEMS
Skill 5.2 · Report · US-1234 Yearly leave · 21 PASS · 4 FAIL · 2 NOT_RUN · smoke gate 11% — open
Checkpoint A: FAIL — 1 problem, TC-ORD-014, TC-ORD-019 not run (selector not confirmed). Checkpoint B: PASS.
Bugs: BUG-1 (High, leave balance 500 after submit), BUG-2 (Medium). Report: reports/SPEC-leave/US-1234-yearly-leave/TEST-RUN-REPORT-yearly-leave.md
```
(Test-code defects are repaired by the skill, never handed back as a to-do list; only what it could not
repair reaches the Problems lines. A missing or stale `ADO-MAP.md` is **not** a blocker — never tell the user to publish first.)

### Skill 5.2 smoke gate — stopped

```
Smoke stopped: 4 of 9 failed (44% > 30%), all application errors on the leave-balance endpoint (500 after submit) — positive and negative NOT_RUN. Fix the application, then re-run.

Skill 5.2 · Smoke · US-1234 Yearly leave · 9/9 run, 4 failed
Failed: TC-ORD-001, -003, -005, -008 (same endpoint). Report and bug file: reports/SPEC-leave/US-1234-yearly-leave/
```

### Skill 5b smoke gate — stopped, no heal

```
Smoke stopped: 4 of 9 failed, application-error majority — no heal in 5b; fix the leave-balance endpoint (500 after submit), then re-run /link-qc-13-run-manual-tests-with-playwright-cli.

Skill 5b · Phase 3 smoke gate · US-1234 Yearly leave · 9/9 run, 4 failed, 44% > 30% · tool cli
Failed: TC-ORD-001, -003, -005, -008 (same endpoint). Report: reports/SPEC-leave/US-1234-yearly-leave/TEST-RUN-REPORT-yearly-leave.html (phase 4)
```

### Skill 5b — an AI Oracle rubric the reply text cannot settle

```
Answer Q-3 (rubric-ambiguous): TC-BOT-004 "Must contain: the remaining balance" — the assistant answered "18 days left" in 3 of 3 repeats; the rubric does not say whether a number without the word "balance" counts. Recommended: count it (intent met). Reply yes / no.

Skill 5b · Phase 3 of 4 (positive) · US-2210 Leave assistant · 12/16 run · 1 ai_rubric_failure (TC-BOT-002, language) · 1 rubric question · tool cli
Replies stored verbatim: screenshots/SPEC-leave/LeaveAssistant/phase-4/TC-BOT-004/manual-cli--none--r1..r3/reply.md
```

### Skill 11 export ready

```
Open Testing/Requirements/SPEC-leave/US-1234-yearly-leave/BUSINESS-RULES-US-1234.md, fill the
decision block (Approve / Reject / Defer per rule), then re-run /link-qc-11-find-undocumented-business-rules --apply-approved.

Skill 11 · Phase 6 report · US-1234 Yearly leave · 31 rules found: 19 in spec, 4 partial, 7 not in spec, 1 contradicts
Act on first — the contradiction: BR-017 code allows 45 days carry-over, REQ-1234-R7 says 30 (src/leave/rules.ts:88).
Not in spec (top 3 of 7): BR-021 max 3 pending requests · BR-024 name unique per department · BR-029 soft delete only. All 7 are in the export.
```

### link-qc-6-audit-ui-against-design — pre-flight ask, then report ready

The one ask, before the browser opens (everything in one message, nothing asked later):

```
Reply with: languages to test (EN / AR / both) · which the Figma frame covers · role to audit as · environment (QA / staging) — credentials only if the repo has no test-credential mechanism (none found).

link-qc-6-audit-ui-against-design · Step 1 pre-flight · Dashboard · design: Figma (MCP attached) · implementation: live URL
```

Before:
> I have completed the visual audit of the dashboard in both languages. I found quite a few
> discrepancies, mostly around colours and spacing, and I also noticed the Arabic version has
> some RTL issues. The report is written and includes annotated screenshots for every bug...

After:
```
Open Testing/UI-Testing/Reports/UI-Visual-QA-dashboard.md; answer Q01–Q03 (measured values inside) so they become bugs or confirmed rules.

link-qc-6-audit-ui-against-design · done · Dashboard EN + AR · EN Tier 1 match 78 % 🔧 Needs Fixes · AR heuristic ⚠️ Pass with Minor Fixes
Bugs: Severity 2 → 1 (AR chevrons not mirrored) · Severity 3 → 6 · Severity 4 → 4 (all 11 in the report, evidence/dashboard_en, dashboard_ar)
Coverage: 12/12 regions · 9/11 states (error, session-timeout not reachable) · 5 widths · rows 10 of 45 scanned.

Optional: a second round measures how complete this one was (about 10 min).
```

## 4. Progress lines (skill 5.2 stage messages, skill 5b manual CLI run, skill 5.1 live validation, skill 10/11 discovery, link-qc-6-audit-ui-against-design measurement)

Skill 5.2 posts nothing per refresh: one message per finished stage, in the skill's own shape
(`Stage · PASS|FAIL · passed/failed/skipped · workers · failing TC-IDs · next`):

```
Smoke · FAIL · 12/2/0 · workers 4 · TC-ORD-003, TC-ORD-009 · next: positive (gate 14.3% ≤ 30%)
```

The others print one line per refresh, fixed field order, no prose between refreshes.

Skill 5b (manual CLI run) — one line per TC, `· tool cli` appended, never "self-healed":

```
Smoke 4/9 · TC-ORD-012 running · 03:10 elapsed · ETA 04:00 · 0 failed · tool cli
```

Live validation (skill 5.1) and discovery (skills 10/11):

```
Validated 7/18 · flows 2/3 · 2 pending implementation · 1 stale · 0 blocked
Traced 5/8 entry points · 3 validators, 2 migrations read
Regions 8/12 · states 6/11 · widths 3/5 · bugs so far 7 (S2 1 · S3 4 · S4 2)
```

The per-run progress log file keeps the skill's full format; the chat shows the line.

## 5. Lists — grouping keys per skill

| Skill | Group by | Show | Always state |
|---|---|---|---|
| 1 | Critical / High / Medium / Low | Critical and High areas with their main evidence, then blocking questions | status (Draft / Approved), version, open blocking questions, effort reductions with their residual risk, both file paths |
| 2 | Missing / Ambiguous / Untestable / Conflict / Risk | top item per group | total per group, all in REQ review |
| 3L | smoke / positive / negative (then locale) | pending-implementation TCs and open questions first | total TCs, coverage %, path to the .md, "skill 5.1 optional" |
| 5.1 | validated / enhanced / discrepancy / not-implemented / draft | potential bugs and discrepancies first, then what stayed unvalidated, then data changes left behind | five counts, progress x/N, PB ids, Status outcome, tool cli, data changes made / undone / left behind, items created this run, sessions closed |
| 5.2 | application / automation / environment | application failures first, then `NOT_RUN` / `SKIP` / `MANUAL` TCs with their reasons | PASS / FAIL / SKIP / NOT_RUN / MANUAL counts, checkpoints A and B, smoke gate %, report and bug file paths |
| 5b | application / assistant-rubric / environment / human step | application failures first, then `ai_rubric_failure`, then `PARTIAL` TCs, then test data (prepared items with stamped values, not-creatable skips with evidence, records kept / cleaned up) | PASS / FAIL / INCOMPLETE / SKIP / NOT_RUN / PARTIAL counts, repeats per AI TC, readiness decisions (ready / prepared api·ui·db / skipped data_missing·not creatable·QC declined), run of record path |
| 11 | Contradicts / Not in spec / Partial / In spec | contradictions first | totals, export path |
| link-qc-6-audit-ui-against-design | Severity 2 / 3 / 4 (then language, then mode: design comparison / heuristic) | Severity 2 first, then Open Questions | bug count per severity, match score or quality verdict, QA verdict, report path, tier used |

## 6. What is NOT allowed under this overlay

- Shortening, reordering or dropping any section of a file a skill writes.
- Removing rows from `ADO-MAP.md`, TC tables, EARS catalogues or bug reports because of "cap to 5".
- Setting `Status: APPROVED`, filling a PO decision block, or answering an intake-gate question on
  the reader's behalf (skills 5.2 / 5b set `APPROVED` only after the reader answered *approve now*).
- Skipping the skill's mandatory learning-file update because it looks like a "recap".
- Presenting an environment failure (VPN, DNS, expired login) as a product bug.
- Replacing a gate line with "Shall I continue?".

## 7. Time estimates that work here

Point them at what the reader waits for, in minutes:

- Skill 1: 15–30 min for a specification of about 30 requirements; an update after a change, 5–10 min.
- Skill 2 single story: 5–10 min; spec with 4 stories: 20–30 min.
- Skill 3L: ~1 min per TC designed (no environment needed).
- Skill 5.1: ~1 min per common flow + ~1 min per TC tail walked, plus ~1 min per attended login.
- Skill 5.2 generation: ~2 min per TC; runs: read the elapsed time from the last stage message, do not guess.
- Skill 5b: ~1 min per TC + ~1 min per attended login + repeats × AI TCs (each repeat waits for one more reply); then read the ETA from the progress line.
- link-qc-6-audit-ui-against-design: ~10 min per screen and language at Tier 1–3 (live URL), plus ~5 min for the state and width sweep; screenshot-only inputs ~15 min; the second round ~10 min.

Adjust from the actual elapsed time as soon as one is available; the reader trusts the number.

## Retest progress and grouping
Status line: link-qc-8 · retest · 2/5 observed · 1 pass, 1 fail · pass rate 46/50 → 47/50.
Group link-qc-8 as observed retesting through playwright-cli (report the pass rate before → after). Preserve the complete per-item result table and separate conflicts, failed writes and NOT_RUN.
Timing: estimate link-qc-8 from reproduction steps × language passes and observed MCP latency for the Azure writes. Unknown timings stay unknown; never invent durations.
