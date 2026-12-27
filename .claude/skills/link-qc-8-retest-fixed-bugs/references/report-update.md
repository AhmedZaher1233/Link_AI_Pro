# Report update — the latest phase, in place (steps 1, 3, 5)

Loaded by SKILL.md step 1 (§0) and used again in step 5. Contract §7. **User decision (2026-10-19):** a retest
updates the LATEST phase N of the story's run report in place, so the TC status and the pass rate follow the
fix. This is the one exception to "finalized phases and run files are immutable", and it belongs to
skill 8 alone. The shapes are the run report contract's
(`../link-qc-13-run-manual-tests-with-playwright-cli/references/run-report.md` §4, §5, §7) — read that file
once before the first edit; this page says only what a retest changes.

## 0. Roots, the latest phase, the renderer — step 1, before anything executes

1. **Roots** — `Testing/qa-manifest.json` first, then the folder contract (`run-report.md` §3):
   `automation_root` (the manifest's `paths.automation`, fallback `Testing/Automation/`), `results_root` =
   `{automation_root}/reports/[SPEC-*/]{US-leaf}/`, `screenshots_root` =
   `{automation_root}/screenshots/[SPEC-*/]{US-leaf}/`. Never guessed: an unresolved root → the story's
   bugs are `Skipped (results root not found)`.
2. **Latest phase** — N = the highest `## Phase N` of `TEST-RUN-REPORT-{feature}.md`; run file
   `{results_root}/.runs/phase-{N}.json`. Its `status` must be final (`complete`, `stopped-smoke-gate`,
   `environment-blocked`, `blocked`); `planning` / `ready` / `running` → **BLOCKED** "a run of this story
   is in progress — retest after it finishes".
3. **No `## Phase N` at all** (a lite automation report — `## Run {n}` sections, no run file — or no
   report): N is never invented and that report is never edited. The bug is retested by its own steps and
   its result is recorded like a UI bug's — ledger only (§3), evidence per browser-cli.md §6; the summary
   says "run report not updated — no phase".
4. **TCs of the bug** — its `TC-ID` field plus any TC the latest phase's `### Bugs` table lists for the
   same bug id.
5. **Renderer** — `.claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/render-run-report.mjs`
   must exist. Absent → **BLOCKED** for every bug of a report with phases ("run report renderer
   unavailable — install link-qc-13-run-manual-tests-with-playwright-cli with /sync-skills"): an update
   that cannot be checked is never written. UI bugs and reports without a phase are not affected.

**Scope of an edit.** Phase N only — an earlier `## Phase`, its run file, its screenshots and its
progress logs never change. Only the rows of TCs that were re-run IN FULL with a product verdict
(browser-cli.md §1) change; an unobserved TC keeps its row. A row is never added or removed, so the
phase's Total never changes. No new `###` sub-section, no new file in the story folder (the contract's
whitelist).

**Phases written by the retired automation skill (skill 5).** The steps below are the same for them. A 2.0
phase also has gate records `.runs/phase-{N}.checkpoint-A.json` / `-B.json`, an `acceptance` object in the run
file, a `- **Acceptance:**` bullet and drafts under `artifacts/drafts/phase-{N}/`: they are the record of the
phase as it was checked and published — never edited, deleted or re-created here, and never hashed into the
amended page (render WITHOUT `--gate`, §4). The retest is recorded as an amendment (`retests[]`, the `Retest`
bullet, `### Deviations`), not as a new checkpoint or a new acceptance decision.

**This skill was number 9 until 2026-12-25.** A `{Stage} (retest — skill 9)` row, a `skill 9` line or a `retests[]` record
of `link-qc-9-retest-fixed-bugs` in an older report is this skill's own earlier retest: count and continue it as such,
never reword it.

## 1. `TEST-RUN-REPORT-{feature}.md` — the `## Phase N` section

| Part | Change |
|---|---|
| `### Results` row of each changed TC | `Status` (PASS · FAIL · INCOMPLETE · PARTIAL — human step pending); `Duration` of the retest attempt; `Classification` (`—` for PASS, the catalogue word otherwise — never a free reason, `unknown-classification` must not appear); `Evidence` = the new images first, the earlier links kept after them: `[attempt-1.png](../../screenshots/…/phase-N/TC-007/retest-cli--en--r1/attempt-1.png) · [attempt-1.png](…)`. `REQ`, `Name`, `Group` unchanged |
| `### Stages` | one new row `{Stage} (retest — skill 8)` per stage that had retest TCs, counting only the retest subset (same columns), inserted above **Total**; the **Total** row recomputed = the results of record (one per TC — never the sum of the rows). Add the `Partial` column if a row now needs it |
| `## Overall` (only when the report holds it) | the row of each changed TC (`Status`; `Phase` = N) and the `**Overall results:**` line recounted from the Overall rows — the renderer compares both with the Results tables |
| `### Run` | `**Outcome:**` recomputed with the renderer's rule (smoke gate FAILED-STOPPED → `SMOKE GATE FAILED`; any FAIL → `FAILURES`; any INCOMPLETE or PARTIAL → `INCOMPLETE`; else `GREEN`); one bullet `- **Retest:** {date} — skill 8 · {m} playwright-cli · {p} passed · {f} failed · {u} unobserved · {BUG-…} resolved · {BUG-…} still open` on ONE line (a later retest of the same phase appends `; {date} — …` to that bullet, whatever its earlier text). No other bullet changes |
| `### Bugs` | the bug's `Status` cell; one row per incidental bug (`BUG-{n} · TC · Severity · open`) |
| `### Unverified assumptions` | the `Result` cell of a changed TC |
| `### Skips and residual failures` | a changed TC's row: removed when it is now PASS (the table becomes `none` when empty), its Status / Reason updated otherwise |
| `### Deviations` | `- none` replaced, or one line appended per changed row: `- {TC} {old} → {new} — skill 8 retest {date} (playwright-cli, {BUG-n}); phase {N} updated in place`, plus a line per environment / login-method deviation |

The stage of a TC = the `stage` of its latest attempt in the run file (`results[].variants[].attempts[]`),
else the TC document's marking (`Smoke: YES` → smoke, a negative TC → negative, otherwise positive).

Header block (before the first `##`): `**Status:**` = phase N's Outcome; `**Latest results:** {p}
passed · {f} failed · {i} incomplete · {s} skipped · {n} not run[ · {x} partial] of {t} TCs`
recomputed from the Results table (` · {x} partial` exactly when a PARTIAL row exists). Every other
header line stays. `## Run history`: phase N's row — `Outcome` and the counts recomputed (`Partial`
column added for every row when it becomes needed), `Bugs` gains the incidental ids; `Date` and
`Duration` unchanged.

## 2. `.runs/phase-{N}.json` — the same change, so the renderer finds no mismatch

- `results[]` entry of each changed TC: `status`, `classification` (`N/A` for PASS),
  `duration_ms`, `evidence_screenshot` / `failure_screenshot` (POSIX, relative to
  `automation_root`), `attempts` (+ the retest attempts), and per variant `final_status`, `duration_ms`
  and an appended `attempts[]` record `{ attempt, stage: "{stage} · retest (skill 8)", status,
  evidence_screenshot, failure_screenshot, run: "retest", started_at }` — the retest adds the variant
  `retest-cli--{lang}--r1` with `project: "playwright-cli"`; plus `retest { at, bug, before, after,
  way: "playwright-cli" }`. `missing_variants` stays as the producer wrote it.
- `merged.tcs[]` of the TC (status, `variant_slugs`) only when the run file has a `merged` object (a
  phase of the retired skill 5); `merged.stages[]` / `merged.executions[]` are left as they are.
- `totals` and the affected `stages.{stage}` counts recomputed from `results[]`; `variant_totals`
  when present.
- `bugs[]`: the bug's `status`; incidental bugs appended. `deviations[]`: the same lines as §1.
- Top-level array `retests[]` (append-only; created when absent): `{ at, skill: "link-qc-8-retest-fixed-bugs",
  bug, source, tc, way: "playwright-cli", environment, build, before, after, evidence[], summary: null }`.
  Earlier entries (also `way: "automation"` ones of older retests) are never changed.
- `status`, `started_at`, `finished_at`, `total_duration_ms`, `compliance`, `run_plan`,
  `run_plan_adjustments` and every other key stay as they are.

Edit the JSON as data (read → change the keys above → write the whole file, 2-space indent);
re-read it to confirm it parses.

## 3. `BUG-REPORT-{feature}.md`

- `Status`: `resolved (phase {N})` only after an actual pass; `open` after a FAIL (also when it was
  resolved — a reopen); unobserved → unchanged.
- `History`: one line appended to the sub-list — `- phase {N} — {PASS | FAIL | not run}: retest by
  skill 8 on {date} (playwright-cli) on {environment}, build {build} — [{file}]({relative link})`;
  unobserved → `not run: retest by skill 8 on {date} — {reason}`. Nothing above it is rewritten.
- `**Bugs:** {open} open · {resolved} resolved · {n} not checked this run of {total}` recomputed
  from the entries. No other field of an existing entry changes (no new Build, Screenshot or
  Evidence on an old bug).
- Incidental bugs: a new `### BUG-{n}` (next free number — shared with every producer of the story's
  bug report) in the producer format with `Found in phase: {N}`, `Status: open`, its evidence and a
  first History line.

UI bugs (skill 6 report) and bug reports whose run report has no phase (§0.3) change nothing here: their
result lives in the ledger (contract §§4–5 — `Local status`, `verified_retest=` in the Note). An
incidental defect found while retesting one of them is reported in the summary and created in Azure
(SKILL.md step 7) with its ledger row; its producer document is not edited.

## 4. Render — the only way the page changes

```text
node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/render-run-report.mjs --report {results_root}/TEST-RUN-REPORT-{feature}.md --pretty
```

(no `--gate`: the amended page must not carry the checkpoint record of the page the phase's producer
published). Dry run first: `gate` must be `PASS` with `mismatches: []` and no warning this edit
caused (`unknown-classification`, `evidence-file-missing`, `evidence-path-not-relative`) — a
mismatch names the markdown line to fix; fix it and dry-run again. Then the same command with
`--write` — only when phase N's run file chose the page (`delivery.report` absent or `html`); under `delivery.report:
md` the dry run is the whole step (the markdown is the deliverable, no page is written). `refused.reason: hand-edited` → tell the user what will be lost and re-render with
`--force` only after they agree. Never write or patch the HTML. The tracker
(`TC-STATUS-TRACKER-{feature}.md`) is read-only here.

**Pass rate for the final message:** `{p} passed of {t} TCs ({p ÷ t, one decimal}%)` before → after,
from the Results table of phase N (a PARTIAL row is never passed).
