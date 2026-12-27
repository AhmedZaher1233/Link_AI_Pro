# The run report — `TEST-RUN-REPORT-{feature}.md` + `BUG-REPORT-{feature}.md` → one RENDERED page

The contract of the run report set. **This skill owns it**, with the renderer, its harness, the body
template and the fixtures. Loaded with `run-report-manual.md` (steps 7 and 12, "read my comments"),
which says what a manual phase fills in; `link-qc-8-retest-fixed-bugs` reads it for its in-place retest
update (§3). Everything marked **legacy** was written by the retired automation skill (skill 5): it is
still parsed and rendered, never written by a skill any more, and never edited.

**Never hand-write the HTML. Run the script.** `scripts/render-run-report.mjs` turns the story's
`TEST-RUN-REPORT-{feature}.md` (test-case status, one section per phase) and
`BUG-REPORT-{feature}.md` (the defects) plus the machine data in `.runs/phase-N.json` and the
reviewer's `REVIEW-COMMENTS-{feature}.md` into `TEST-RUN-REPORT-{feature}.html`, from
`assets/run-report.template.html` (the body partial) inside `assets/report-shell.template.html`,
the one general report page. It recomputes every
number from the tables, refuses to invent one, marks what it cannot supply with `—`, links every
screenshot by relative path with a "View screenshot" viewer (never base64), and stamps the page
with a provenance comment (report / bugs / runs / comments sha256 + a self-hash) so a hand-edited page is
detected. Same inputs → same bytes, so a render is always safe to repeat.

## 1. Commands

```bash
# dry run — parse, compute, validate; prints the JSON payload, writes nothing
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/render-run-report.mjs --report {run_report_md}
# render the page next to the markdown (TEST-RUN-REPORT-{feature}.html)
node … --report {run_report_md} --write [--out {path}]
# after a deliberate re-render over a page a human edited (the payload said refused.reason: hand-edited)
node … --report {run_report_md} --write --force
# the harness — before delivering any page the script rendered
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/selftest-run-report.mjs --pretty
```

`--bugs`, `--runs` and `--comments` override the defaults (`BUG-REPORT-{feature}.md` next to the
report, `.runs/` in the same folder and `REVIEW-COMMENTS-{feature}.md` next to the report). `--tracker`
overrides where the tracker is looked for and `--ado-url {org-or-collection URL}/{project}` sets the
Azure DevOps project its bug IDs link to (§5b). `--strict` maps the gate to an exit code for CI (PASS 0 · MISMATCH 1
· BLOCKED 2 · NOT_RUN 3); without it the script always exits 0 and the result is the payload.
Legacy flags, still accepted: `--base {story folder}` (evidence links, the legacy listing, the comments and the
tracker resolved against that folder — a report rendered from another folder) and `--gate {gate record}` (its hash
in the provenance, its verdict on the meta line). A manual phase has no gate record; a page amended by skill 8's
retest is rendered without `--gate`.

Read the payload, never the HTML: `gate`, `gateReason`, `counts`, `mismatches[]`, `warnings[]`,
`errors[]`, `writes[]`, `document.phases[]`, `document.bugs`, `document.legacyFiles[]`, `comments`, `tracker`.

## 2. Gate — what each verdict means for the skill

| Gate | Cause | What you do |
|---|---|---|
| `PASS` | both documents consistent, vocabulary valid, every phase and bug cross-reference resolves | deliver the page (after `selftest-run-report.mjs` passes) |
| `MISMATCH` | a written value disagrees with the tables (header line, run-history row, Stages Total, declared Outcome, run-file total, bug count or a bug cross-reference — `mismatches[].source` says which) | the page IS written with a warning strip and the computed values. **Fix the markdown line named in `mismatches[]`** and re-render. Never edit the HTML |
| `BLOCKED` | something would make the page wrong — a missing required line or section, an out-of-vocabulary value, a broken row, a duplicate or descending phase, an unreadable run file, a `data:` image, a password-shaped literal, a leftover placeholder, a hand-edited page without `--force` | nothing is written. Fix the markdown (`errors[]` names the line) and re-render. Never bypass by writing HTML yourself |
| `NOT_RUN` | no `--report`, or the file does not exist | fix the path |

`readOnly: true` in the payload means nothing was written (dry run, or a refused write). A missing
bug file, a missing run file, a missing screenshot file or a legacy artifact in the folder is a
**warning**, never a block — the page renders and says so. The same holds for every tracker warning
(§5b); only a password-shaped literal in it BLOCKs.

## 3. Folder contract

```text
{automation_root}/reports/[SPEC-{spec-name}/]{user_story_name}/      ← results_root, same leaf as the TC folder
  TEST-RUN-REPORT-{feature}.md      test-case status: header block + ## Run history + one ## Phase N section per run (appended)
  BUG-REPORT-{feature}.md           bugs: header block + one ### BUG-n entry per defect; History appended, never replaced
  TEST-RUN-REPORT-{feature}.html    rendered from BOTH markdown files after every run — never hand-written
  REVIEW-COMMENTS-{feature}.md      optional — the reviewer's comments, saved from the page (§9b); a skill only updates Status / Response
  .runs/phase-{N}.json              ALL machine data of phase N (schema skill6-run/1); immutable once its status is final (skill 8's retest of the latest phase excepted, below)
  legacy, read-only (never created, moved, rewritten or deleted): automation-inventory.md · coverage/ · artifacts/ ·
                                    .runs/phase-{N}.checkpoint-A.json · .runs/phase-{N}.checkpoint-B.json (gate records — never edited)
{automation_root}/automation-logs/[SPEC-{spec-name}/]{user_story_name}/run-progress-{stamp}.log
{automation_root}/screenshots/[SPEC-{spec-name}/]{user_story_name}/phase-{N}/{TC-ID}/{variant_slug}/attempt-{a}.png
```

- `{feature}` = the stem of `TEST-CASES-{feature}.md`; `{user_story_name}` = the exact leaf of the
  TC folder (`US-{id}-{name}`); `{spec_level}` = its `SPEC-*` parent when it has one.
- **Top-level whitelist.** A skill creates in the story folder only `TEST-RUN-REPORT-{feature}.md`,
  `BUG-REPORT-{feature}.md`, `TEST-RUN-REPORT-{feature}.html` and `.runs/phase-{N}.json`; the reviewer creates the
  optional `REVIEW-COMMENTS-{feature}.md` (no skill does). Nothing else — not a fixture cache, a status file, a
  backup folder, a retest folder or an extra results JSON. Machine data of a run goes into `.runs/phase-{N}.json`.
- **A manual phase** is recognisable by its `Run command` bullet (`manual run — playwright-cli …
  (skill 5b)`), `Compliance: — (manual run)` and the run file's `framework: "manual-cli"`; its variants
  are `manual-cli--none--r{repeat}` and an AI TC's verbatim reply lives beside the screenshot as
  `reply.md` in that variant folder. A legacy automation phase is an ordinary earlier phase: it counts for
  `N`, is named by `Previous phase`, is never rewritten. `BUG-{n}` numbering continues across every phase; a
  passing retest by this skill or by skill 8 may set `resolved (phase N)`. `ai_rubric_failure` is written only by 5b.
- **A file in another shape is never rewritten.** Skill 5.2 writes its own `TEST-RUN-REPORT-{feature}.md` /
  `BUG-REPORT-{feature}.md` into the same folder in ITS shape (`## Run {n}` sections, no `**Latest phase:**` line, no
  `## Run history`, no `## Phase N`). That is not this contract: the renderer BLOCKs on it, no phase is appended to
  it, and neither this skill nor skill 8 edits it (`intake.md` §1).
- **Updated in place by the retest skill.** `link-qc-8-retest-fixed-bugs` retests every bug through
  playwright-cli and then updates the LATEST phase in place — the changed Results rows, a
  `{Stage} (retest — skill 8)` Stages row and the Total, the Outcome, the `### Bugs` table, one bullet
  `- **Retest:** {date} — skill 8 · {m} playwright-cli · {p} passed · {f} failed · {u} unobserved · {BUG-…} resolved · {BUG-…} still open`
  under `### Run`, `### Deviations` lines, the header and the phase's run-history row, and the run file to
  match (`results[]`, `totals`, `stages`, `bugs[]`, appended attempts with the stage text `{stage} ·
  retest (skill 8)`, an append-only `retests[]` — way `playwright-cli`, `summary: null`). Its evidence uses the
  variant `retest-cli--{lang}--r1`. Its bug resolution is `resolved (phase N)` for that latest phase. User
  decision 2026-10-19; the procedure is skill 8's `references/report-update.md`. Earlier phases stay
  immutable for every skill.
- **A merged phase — written by the run-control skill.** `link-qc-4-plan-and-run-all-tests-for-a-spec` runs skills 13, 5.1 and 5.2
  as workers on slices of one TC document, each into its own group folder, and its script `run-control.mjs merge`
  appends ONE ordinary `## Phase N` to this folder: `Run command: merged run — skill 4, run {n} (group …)`, the run
  file's `framework: "merged — skill 4"` (plus `result_entries`, `recheck`, `run_control` — extra keys the renderer
  ignores). The evidence of a PASS is the screenshot for a row a skill 13 group ran, and for an automated row the
  test's passed entry in a Playwright result file named in the phase's Deviations — such a row has no image. A row
  the run did not select is `NOT_RUN` with its reason in the Skips table. Bug ids continue this folder's sequence
  and a returning bug keeps its id. It never writes beside a report in another shape (the bullet above), and the
  page is rendered by this renderer with `--strict` like any other phase.
- **Legacy = read-only history.** `reports/US-{id}/`, `reports/{spec_level}US-{id}/`, and any
  `phase-N.json` / `phase-N.html`, `merged-results.json`, `run-plan.json`, `open-questions.json`,
  `data-readiness.json`, `stages/`, `coverage/coverage-dashboard.html`, `coverage-previous.json`
  found at the top of `{results_root}` come from runs before this layout. No skill and no script moves,
  renames, deletes or rewrites them. They count for phase numbering, they are
  named on the header's `Earlier phases` line, and the renderer lists them (`document.legacyFiles[]`,
  a `legacy-phase-files-unlisted` warning when the header does not name them) — it never reads them
  as run data.

## 4. `TEST-RUN-REPORT-{feature}.md` — parsed by heading and field name, never by position

Header: `# Test Run Report — {feature}` then `**Key:** value` lines before the first `##`.

| Line | Required | Compared with |
|---|---|---|
| `**User Story:** US-{id} — {title}` | yes | — |
| `**Latest phase:** {N}` | yes | the highest `## Phase N` section |
| `**Status:** GREEN \| FAILURES \| INCOMPLETE \| SMOKE GATE FAILED \| ENVIRONMENT_BLOCKED \| BLOCKED` | yes | the latest phase's computed outcome |
| `**Latest results:** {p} passed · {f} failed · {i} incomplete · {s} skipped · {n} not run[ · {x} partial] of {t} TCs` (read by label, not by position; ` · {x} partial` required exactly when the phase holds a `PARTIAL` row; or `—` when the latest phase has no Results table) | yes | the latest phase's Results table |
| `Feature`, `Spec`, `Source document`, `Source revision`, `Environment`, `Latest run`, `Compliance` (`— (manual run)`; legacy `Checkpoint A … · Checkpoint B …`), `Azure DevOps`, `Bug report`, `Run file`, `Screenshots`, `Progress log`, `Earlier phases` | optional (`—` when empty) | rendered as written |

**`## Overall` (optional; legacy)** — before `## Run history`: `**Overall results:** {the Latest-results form} — the latest status of every TC across {n} phase(s)` and a table `TC-ID · Status · Phase · Stage · Worker`, one row per TC = its row in the LATEST phase that lists it. The renderer recomputes it from the phases' Results tables: a row or the totals line that disagrees is a `mismatches[]` entry (`source: overall`); with the section present the page's count tiles show the overall numbers. No skill creates the section now, but whoever changes a Results row of a report that holds it (a manual run appending a phase, skill 8's in-place retest) updates that TC's Overall row and the totals line too.

Frozen `##` anchors, in order: `## Run history` (one table, one row per phase, oldest first:
`Phase · Date · Outcome · Passed · Failed · Incomplete · Skipped · Not run · [Partial ·] Total · Duration · Bugs`
— the `Partial` column is found by name and is required only once any phase holds a `PARTIAL` row;
a table without it while a phase has one is a mismatch, written `—`)
then `## Phase N — YYYY-MM-DD` sections, ascending. Sub-sections per phase (`###`):

| Sub-section | Shape | Required |
|---|---|---|
| `Run` | bullets `- **Field:** value`: **Outcome** (mandatory, Status vocabulary, optional ` — reason`), Environment, Build, Run command, Headed / workers, Started, Duration, Run file, Progress log, Screenshots, Compliance, Azure DevOps, Previous phase, the manual bullets of `run-report-manual.md` §4, skill 8's `Retest` bullet (§3). Legacy bullets, rendered as written: `Timeouts`, `Re-run`, `Isolation checks`, `Rate limits`, `Acceptance` (`ACCEPTED \| ACCEPTED pending Checkpoint B — see gate record \| NOT ACCEPTED — {reasons}`), `Automation healing` (diagnostics only — never a status, a count or a gate input), `Run on` (`Azure pipeline {name} — build {id} ({link})`). **Sub-bullets are not rendered** — every value stays on its one line | yes |
| `Stages` | table `Stage · Total · Passed · Failed · Incomplete · Skipped · Not run[ · Partial]` (Smoke / Positive / Negative, legacy `{Stage} (re-run)` rows, skill 8's `{Stage} (retest — skill 8)` row, then **Total** = the results of record — one per TC, the latest attempt over the phase, **never the sum of the rows**; the `Partial` column required exactly when the phase holds a `PARTIAL` row) + `**Smoke gate:** passed \| healed-then-passed ({n} cycles) \| FAILED-STOPPED \| NO VERDICT — fail% {x}% — {action}` (fail% over the PASS + FAIL smoke TCs; `healed-then-passed` and `NO VERDICT` are legacy words — `NO VERDICT` = no smoke TC had a verdict, the phase is `INCOMPLETE`, never GREEN). Legacy sub-section `Workers` (after `Stages`): `Stage · Command · Worker · TCs · Passed · Failed · Other · Duration` | when Outcome is executed (GREEN / FAILURES / INCOMPLETE / SMOKE GATE FAILED) |
| `Run plan` | legacy — table `Group · Mode · Workers · TCs · Reason` + `**Decisions:** {n} field · {n} inferred · {n} fail-safe` | optional |
| `Coverage` | legacy — table `Stage · Total TCs · Fully · Partially · Not · Weighted %` (+ **Total**) + `**Target:** {t}% ({L3 \| default}, {mechanism}) — **{PASS \| user override \| report-only \| BLOCKED}** · **Δ vs phase {N-1}:** {…}` + optional table `Requirement · Outcome · Asserted by` (Full / Partial / Missing / Assumed) | optional |
| `Results` | table `TC-ID · REQ · Name · Status · Group · Duration · Classification · Evidence`, one row per TC. Status ∈ `PASS \| FAIL \| INCOMPLETE \| SKIP \| NOT_RUN \| XFAIL \| PARTIAL — human step pending`. **`XFAIL`** (legacy) = an expected failure that failed as expected — its own bucket (run file `totals.expected_failures`, an optional `Expected failure` column in Stages / Run history and ` · {n} expected failure` in the results lines, written only when the count is not zero), never counted as passed. **`PARTIAL — human step pending`** carries a reason (the frozen wording; a bare `PARTIAL` or another reason warns, a reason on any other status BLOCKs): the run passed up to the TC's first `[HUMAN]` step, and its Classification names the pending step as `human step: {n}`; it counts in its own `partial` bucket — **never as passed** — and a phase holding one is `INCOMPLETE` at best. The second PARTIAL reason is `PARTIAL — api/db step pending` (with `out of tool: api/db step {n}`) — a manual run that met an `[API]` / `[DB]` line. Classification otherwise from the renderer's catalogue (`CLASSIFICATIONS` — `run-report-manual.md` §4 lists what a manual phase writes) or `—`. Accepted without a warning, legacy: INCOMPLETE reasons `incomplete: {missing slugs}`, `rate_limited`, `interrupted: …`, `cleanup_incomplete`, `data_write_refused (…)`, `data_write_failed`, `read_back_mismatch`, `redirect_refused`, `auth_failure`, `data_in_doubt`, `evidence_invalid (…)`; NOT_RUN reasons `not started: …`; FAIL classifications `api_contract_failure` / `db_assertion_failure`. Each row is the TC's result of record; its attempt sub-rows (the run file) name the pass in their stage text. Evidence = ` · `-separated markdown links **relative to this folder** (`[attempt-2.png](../../screenshots/…/attempt-2.png) · [failed](…/attempt-1-failed.png)`) or `—`; a PARTIAL row links the image of its last executed step | same rule as Stages |
| `Unverified assumptions` | legacy — table `TC-ID · Ambiguity · Interpretation encoded · Evidence · Result`, or `none` | optional |
| `Bugs` | cross-reference table `Bug · TC-ID · Severity · Status` — one row per bug this phase found or retested, ids from `BUG-REPORT-{feature}.md`; or `none`. **Details never live here** | optional |
| `Heal log` | legacy — the nine-column heal table, or `First run fully green` | optional |
| `Skips and residual failures` | table `TC-ID · Status · Reason`, or `none` | optional |
| `Open questions` | table `# · Source · Ambiguity · TCs · Decision · By`, or `none` | optional |
| `Test-data readiness` | `**Verdict:** …` + table `Gap · TCs · Decision · Source · Provisioning · Identifiers / names · Effective stamped values · Verified on · Cleanup`, or `all ready` (rendered as the verdict). `Decision` ∈ `READY` · `prepared (api\|ui\|db)` · `skip — data_missing` · `skip — not creatable` · `skip — QC declined` (the legacy bare `skip` / `api` / `ui` / `db` / `manual` still parse); the renderer counts them per phase (`document.phases[].readiness`, a `Decisions:` line under the verdict) and warns `unknown-readiness-decision` for any other word | optional |
| `Deviations` | bullets, or `- none` | optional |
| `Retained test records` · `In-doubt test records` | legacy — table `Resource · Key · TC · Reason` (in doubt: `Resource · Target identity · TC · Since`); resource and key only (a credential-shaped cell BLOCKs) | optional |

**Never introduce any other `###` sub-section** — the renderer ignores unknown ones.

Empty optional value = `—`. **Earlier phase sections are immutable**: each run appends one section
and updates only the header block and one run-history row. The one exception is skill 8's retest,
which updates the LATEST phase in place (§3 "Updated in place by the retest skill") — never an
earlier one. An invocation that stops before
execution (ENVIRONMENT_BLOCKED / BLOCKED) still appends a short section — `### Run` with the
Outcome and its reason, no Stages / Results — and a run-history row of `—`.

## 5. `BUG-REPORT-{feature}.md` — parsed by heading and field name

Header: `# Bug Report — {feature}` then `**User Story:**` (required), `Feature`, `Spec`, `Source
document`, `**Latest phase:**` (compared with the run report), `**Bugs:** {open} open · {resolved}
resolved · {n} not checked this run of {total}` (compared with the entries), `Run report`.

One frozen anchor `## Bugs`, then one `### BUG-{n} — {title}` per defect (`n` never reused; the
title in the user's voice, "The system doesn't … when …"), each with one
`- **Field:** value` bullet per field:

| Field | Value | Required |
|---|---|---|
| `TC-ID` | the TC that found it | yes |
| `Requirement` | REQ id | |
| `Severity` | `Critical \| High \| Medium \| Low` | |
| `Environment`, `Browser`, `Language`, `Build` | where it was seen | |
| `Found in phase` | the phase number (must be a `## Phase` of the run report) | |
| `Status` | `open` · `resolved (phase {M})` · `not-checked-this-run` | yes |
| `Root cause` | plain English | |
| `Steps to reproduce` | ordered sub-list | yes |
| `Expected`, `Actual` | plain English | yes |
| `Screenshot` | one relative link into `{screenshots_root}` (the failure image), or `none captured` | |
| `Evidence` | the observed / assertion text | |
| `History` | sub-list `- phase {N} — {FAIL \| PASS \| not run}: {note}` — appended every phase that touches the bug, never replaced | |
| `Reviewer comment` | written by the reviewer only; shown in the bug's comment box, never a status source (§9b). A phase's `### Run` may carry the same bullet; it is shown in that phase's box, never as a fact | |

Rules (the same ones skill 5.1 applies to potential bugs): a bug is `resolved` **only after an actual
successful retest** in a later phase, or in skill 8's retest of the latest phase (Status names that
phase, History gets the line); a bug whose
TC did not run this phase becomes `not-checked-this-run`; an existing entry is never rewritten —
only Status and History change; a bug seen again stays one entry. No bugs yet → the file still
exists with `## Bugs` and `none`. The renderer BLOCKs on a missing required field or an unknown
Status / Severity, and reports `bug-ref-missing` / `bug-phase-unknown` / `bug-count` mismatches
when the two files disagree.

## 5a. The Azure bug ledger — `ADO-BUG-MAP.md` (read, never written)

`ADO-BUG-MAP.md` in the story's TestCases folder (beside `ADO-MAP.md`) is the Azure bug ledger, written by
the Link QC Workbench app (Upload bugs) and by skill 8. A run compares it with the bug file and reports the
difference; it never writes it and never files, closes or reopens an Azure bug: `run-report-manual.md` §5a.

## 5b. The tracker — `TC-STATUS-TRACKER-{feature}.md` (read-only data source)

The tracker lives beside `ADO-BUG-MAP.md` in the story's **TestCases** folder, never in the reports
folder (the §3 whitelist is unchanged). The renderer finds it (`--tracker`, else beside the header's
`Source document`, else the TestCases folder mirroring the report's leaf), only reads it, and adds its
columns, a "Not automated / not run" list, a Tracker section and a Bug index to the page; work items
link through `--ado-url`, the tracker header or the project's `.mcp.json` — never a built-in host. Every tracker
problem is a warning (`tracker-*`); no tracker → the page renders without its markup.

No skill of this suite writes the tracker. Its values are shown on the page and never copied into another
file. It is parsed by heading and column name, never by position:

| Element | Shape the renderer expects |
|---|---|
| Header lines (before the first `##`) | `**Last updated:** {date}` (any key containing "updated", else `As of` / `Date` / `Generated`; a plain `Last updated: …` line also counts) → "Tracker last updated: {date}" on the page; `**Azure DevOps:** {https URL of the project}` (a key naming Azure / ADO / DevOps / work items) → the work-item link base |
| `## Summary` | one table, rendered as written ("Tracker" section) |
| `## Test cases` | one table, one row per TC-ID. Columns by name: `TC-ID` (or `ID`), `Covered`, `Reason not covered`, `State` (`Pass` · `Fail` · `Skipped` · `Not tested`; another word renders neutral), `Related bug(s)`, `Bug Azure state`, `Next action`, an optional `Title`; other columns are ignored. A missing column renders `—` (`tracker-column-missing`) |
| `## Bug index` | one table, rendered as written ("Bug index" section) |

**Work-item links.** IDs (`#123`, `AB#123`, or a bare number of five or more digits) in `Related bug(s)`,
`Bug Azure state` and the Bug index's ID / bug columns become links to `{base}/_workitems/edit/{id}`. The base
comes, in this order, from `--ado-url`, the tracker's `Azure DevOps:` header line, or the project's `.mcp.json`
(`azure-devops` / `azure-devops-attachments` entry: `AZURE_DEVOPS_ORG_URL` or the cloud org argument, plus
`AZURE_DEVOPS_DEFAULT_PROJECT`; the project root is the parent of the nearest `Testing` folder; no token is ever
read). A URL carrying credentials or an unfilled placeholder is refused; without a base the IDs stay plain text
(`tracker-ado-url-missing`). No tracker → one `tracker-missing` warning; TC-IDs on one side only →
`tracker-tc-mismatch` naming them. Neither changes the gate.

## 6. Derived numbers — the page shows these, never the written ones

The renderer recomputes every number from the tables (counts per phase from `### Results`, one row per
TC-ID; bug counts from the entries, never the header; variants / attempts from the run file, `—` when
absent) and reports a written value that disagrees as a mismatch. The one rule you apply when writing
`**Status:**` / `Outcome`: `SMOKE GATE FAILED` when the smoke-gate line says `FAILED-STOPPED`, else
`FAILURES` if any FAIL, else `INCOMPLETE` if any INCOMPLETE **or any PARTIAL** or the smoke gate says `NO VERDICT`, else `GREEN`; a declared
`ENVIRONMENT_BLOCKED` / `BLOCKED` with no Results table is accepted as declared.

## 7. `.runs/phase-N.json` — schema `skill6-run/1` and its lifecycle

One file per phase, POSIX paths relative to `{automation_root}` (the renderer converts them to
report-relative links with `path.posix.relative(results_root, p)`). The shape a manual phase writes —
the generic keys — is `run-report-manual.md` §6. What the renderer reads from it: `schema`, `phase`,
`totals` (incl. `partial`, `expected_failures`), `variant_totals`, and per `results[]` row `tc_id`, `status`,
`missing_variants`, `variants[] { variant_slug, attempts[] { attempt, stage, status, evidence_screenshot,
failure_screenshot, evidence_record, failure_record, error_message } }` (a `.record.json` path is linked as a
record, §8). Everything else is carried for readers and ignored by the renderer.

Skill 8's retest appends attempts and one `retests[]` entry to the LATEST phase's file (§3). A legacy
automation phase's file carries more keys (`compliance`, `run_plan`, `open_questions`, `coverage_snapshot`,
`merged`, `heal_log`, `unverified_assumptions`, `parallel_checks`, `rate_limit`, `impact`,
`run_plan_adjustments`, `timeouts`, `watchdog_events`, `delivery`, `acceptance`, `concurrency`,
`environment_lease`, `data_changes`, `environment` as an object — the report shows its `name`): never
written now, never edited, ignored by the renderer.

**Lifecycle.** `N` is assigned once at intake: 1 + the highest phase found across
`.runs/phase-*.json`, the `## Phase N` headings, legacy `phase-*.json|html` at the top of `{results_root}`, and
every legacy root. The file is created with `status: planning`, updated after each stage and final at delivery
(`complete | stopped-smoke-gate | environment-blocked | blocked`). Once its status is final the file is
immutable — except that skill 8's retest updates the LATEST phase's file in place (§3), never an
earlier one; a run in progress (`planning`, `ready`, `running`) blocks that retest. An invocation that stops early
leaves its final status and the short phase section of §4; the next invocation takes N+1.

## 8. Evidence links and the viewer

Evidence and Screenshot cells hold markdown links RELATIVE to the report folder; the page shows each as a
thumbnail with its own viewer. A missing file warns (`evidence-file-missing`), an absolute path warns, a
`data:` URI **blocks** — and nothing under `screenshots/` is ever moved, or the links break. A legacy `.record.json` link
is shown as "View record" with its channel (`API`, `DB`, `DB + API`), never as an image; an unreadable record warns
(`record-unreadable`) and a record that still carries a credential-shaped value
**blocks** the page (`secret-literal`).

## 9. Provenance and hand edits

Line 2 of every page is a provenance comment (the sha256 of each input and a self-hash of the page; a legacy
page rendered with `--gate` also carries ` · gate={sha256}` of its gate record — pages without it
verify too). On
`--write` a self-hash mismatch means a human edited the HTML: the write is refused (`refused.reason:
hand-edited`) until `--force` — tell the user what will be lost first. Typing a comment in the page never
changes the page file.

## 9b. Reviewer comments — `REVIEW-COMMENTS-{feature}.md`

Every bug card and phase card has a comment box, and the page has one general box. The reviewer
types, clicks **Save comments** (saved beside the page) or **Copy for chat**, then says "read my
comments". Entry ids are `General`, `BUG-{n}` and `phase-{N}`. Drafts are kept in the reviewer's
browser, keyed by page, feature, source revision and comments-file revision, so they never leak between
stories; a browser without a save dialog downloads the file instead. The file shape, the handling rules
and the renderer's behaviour:

- the header lines `Page`, `Source`, `Source revision`, `Reviewer`, `Saved`, `Comments`, then one
  `## {id}` section per comment (`## {id} (2)` for a later one on the same item) holding the
  reviewer's text and `- **Status:** open`;
- a skill handles an entry by changing only its Status to `applied {date}`, `answered {date}` or
  `declined {date}`, adding `- **Response:** {one plain sentence}`, and recomputing the header —
  never editing, reordering or dropping the reviewer's text, never adding a comment of its own; an
  unclear comment becomes an open question (`open-questions.md`) and stays `open`; comment text pasted
  in chat follows the same rules; only a confirmed answer reaches the learning file;
- the renderer reads the file beside the report (or `--comments`), never translates comment text,
  pre-fills open entries, shows handled ones as history, lists ids not on the page,
  and warns `comment-unknown-id`, `comments-stale-revision`, `comments-page-mismatch`,
  `comment-status-unknown`, `comments-header-count` and `comments-file-missing`; a password-shaped
  literal in a comment BLOCKs.

A comment is reviewer input, never a status source: "not a bug" on `BUG-2` does not close it. The
skill answers it (`answered` / `declined` + Response); the Status of a bug changes only through the rules
of §5 (an actual successful retest), and skill 8 applies the same rule.

## 9c. Navigation, sorting and filtering — built in the browser, display only

The shell's script builds them from the rendered page, so the page needs no external file and works
offline, at phone width and in light and dark mode:

- **Contents.** Every section carries a stable id (`sec-…`). The contents panel lists every `h2` and every
  `h3` / `[data-toc-label]` element that has an id, highlights the section in view and opens a closed card it
  jumps into. At 1100 px and wider it is a sticky side panel; narrower, a sticky "Contents" button that opens
  and closes the list. A "Back to top" link appears after scrolling.
- **Sorting.** A header gets a sort button (↕ unsorted · ▲ ascending · ▼ descending · back to the original
  order) that sets `aria-sort` and works from the keyboard. The template names the type on the `th` with
  `data-sort`: `natural` (TC-IDs, REQ-IDs — `TC-PO16-2` before `TC-PO16-10`), `number`, `duration`, `date`,
  `rank` with `data-sort-order` (groups best-first, synonyms comma-separated), `text` or `none`. Without
  `data-sort` the type is inferred from the column; images, link lists and long free text get no button. A
  cell's `data-sort` value overrides its text. Empty cells sort last in both directions; a Total row stays last.
- **Filter.** A table with more than 15 rows gets a filter box with an "{n} of {m} rows" count.

Sorting and filtering change the display order only — never a value, the markdown, the page file or its
self-hash.

## 10. Templates — the body partial and the report shell

Maintainers only. Two passes: `assets/run-report.template.html` (the body partial) inside
`assets/report-shell.template.html` — the one general page, a single copy owned here together with the
renderer's "report-shell kit" block (`scan-lib.mjs` is byte-identical with skill 5.2's, harness case 28). A placeholder left unfilled BLOCKs the render.
After any template or renderer change run `node scripts/selftest-run-report.mjs --pretty` and
`node scripts/selftest-manual-run.mjs --pretty` and regenerate the goldens only for a deliberate change
(`scripts/fixtures/run-report/README.md`).

## 11. Migration — projects set up before this layout

Legacy folders and files stay where they are as read-only history (§3). The
first run under this layout says so once in the chat (where the earlier phases are, which number the new
one takes), creates the two markdown files, lists the legacy locations on `Earlier phases` and renders.
Nothing is migrated, merged or deleted.
