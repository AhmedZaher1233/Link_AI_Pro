# Automatic playwright-cli healing of a TC that failed in two consecutive commands

<cli_investigation>
Loaded by no activity up front. Load it **only** when a `run-stage.mjs` payload (or its summary) carries
`cli_heal { required, tcs, failures, tool, reference, rule }` — then act on it **now: after that stage call returned and
before the next stage starts, without a question to the user**. No `cli_heal` key ⇒ nothing to do: never install,
configure or ask for the tool, never let it block or delay a stage or the report.

**The script decides the trigger** (`scripts/cli-heal.mjs`, book `artifacts/progress/cli-heal.json`): the TC FAILED in two
CONSECUTIVE commands of the active story run — any phase or stage, one failure per stage call (the alone re-check of the
isolation step and burn-in repeats belong to their call, so the normal fix has already failed once). A PASS in between
ends the count; a failure under an older definition of the TC (tc-hash), a superseded attempt, an archived run and a
non-verdict (`INCOMPLETE` / `NOT_RUN` / `SKIP`) never count. One healing cycle per TC per story run. playwright-cli not
installed ⇒ no key; the script records `Healing skipped` and the normal flow continues.

Per TC in `cli_heal.tcs`, one after another — never two at once, never while a stage call runs:

1. `node .claude/skills/link-qc-5-test-run-automation/scripts/cli-heal.mjs start --results-root {results_root} --cwd {automation_root} --tc {TC}`
   → `GO`. `SKIP` (a stage in flight, another heal on this code base, the cycle already used) ⇒ leave this TC.
2. **Classify from the evidence** of its two failures (the stage payloads, `artifacts/diagnostics/phase-N/…`, the failure
   screenshots). Only an automation defect is healed: a locator, wait, step order, data-setup, page-object or
   evidence-call problem. Two failures alone prove nothing — an application defect, an environment failure or an unclear
   cause ⇒ `cli-heal.mjs record … --result skipped --reason application-defect|environment|inconclusive`: the failure
   stands (`app_bug` and the bug entry as usual), the test stays as written, no browser is opened.
3. **Look — Chrome only** (`{tool}` = the key's `tool`; session `qa5-heal-{TC}`):
   - One capacity slot BEFORE `open`: `node .claude/skills/link-qc-5-test-run-automation/scripts/capacity.mjs hold acquire --run-id {run id} --session qa5-heal-{TC}
     --label "playwright-cli heal {TC}" --wait 10000 --strict` → keep the `token`. Exit 1 / 2 ⇒ `--result skipped --reason
     no-capacity` — never a browser outside the ceiling, never a wait.
   - `{tool} -s=qa5-heal-{TC} open {the TC's start URL} --browser=chrome`, then `capacity.mjs hold track --token {token}`.
     Sign in only by secret **name** from the user-run secrets file (`PLAYWRIGHT_MCP_SECRETS_FILE`); not set up ⇒ close,
     release, `--reason sign-in-unavailable`. A password is never typed, printed, logged or passed on a command line;
     never `--persistent`, `--profile`, `state-save` / `state-load`.
   - Walk THIS TC only, to the step that failed: `snapshot` before each action, then act by the snapshot's refs.
     Read-only: no create / modify / delete unless this TC already holds the run's data-changes consent.
   - Compare what the page shows with what the test does at that step and name the root cause in one sentence.
     None found ⇒ `--reason no-root-cause`; nothing changes.
   - `{tool} -s=qa5-heal-{TC} close`, then `capacity.mjs hold release --token {token} --wait 30000 --strict` (exit 1 ⇒ close
     again, release again) — also before every skip above.
4. **Fix.** The smallest change in **test code only**, in the project's existing automation structure (the page object or
   the spec that owns the step — no restructuring, no new framework). Never product code, an assertion removed or
   weakened, an expected result changed, a wait raised to hide a broken step, a skip or `test.fail()` added — nothing that
   turns a real failure into PASS. Then `cli-heal.mjs record --results-root {results_root} --cwd {automation_root} --tc {TC}
   --result fixed --root-cause "<one sentence>" --files <changed files>` (a file outside the automation root is refused).
5. **Validate at once — the normal path, nothing shorter.** Checkpoint A refresh on the changed files, `impact.mjs select`,
   then `run-stage.mjs --run rerun` for EVERY stale TC of a stage that already ran — the fix may touch more TCs than this
   one (`--burn-in` for a timing / flaky / race cause). Then continue with the next stage.

**Result — decided by the script, never claimed.** The TC's next verdict from a stage call settles the book: PASS ⇒
`Automation healed`; FAIL ⇒ `Healing failed`, reported as it is, no second cycle. Every earlier attempt, error and
screenshot stays on record and the TC's status is always its latest attempt — so Overall, the phase tables, `XFAIL`,
Checkpoint B and acceptance are computed as for any re-run. The cycle is one of the phase's heal iterations (`<first_run>`
step 4 — maximum 2, unchanged); none left ⇒ `--reason no-heal-iteration`. What the browser showed is a finding for the
fix — never a result, evidence, a re-run, a burn-in or a freshness proof (`<scratch_investigation>`'s standing).

**Record.** The Heal Log row of a fixed TC (the nine columns of `automation-rules.md` §5) carries the optional field
`investigation: "playwright-cli"` in the judgements (`run-data.mjs judge` accepts only that value). The report's
`- **Automation healing:**` bullet (`### Run`) is written by `run-data.mjs report` from the book: `Automation healed` ·
`Healing failed` · `Healing skipped — {reason}` per TC — diagnostics, never a TC status.
</cli_investigation>
