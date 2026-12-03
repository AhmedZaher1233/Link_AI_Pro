# Retry logic, reporting, and final deliverables

## Contents
1. Retry logic (what `run-playwright-ci.mjs` does)
2. Output locations
3. Repository changes to propose
4. Final deliverables template
5. Acceptance checklist

## 1. Retry logic

0. **Stages** – a config whose `setup` / tests / `cleanup` projects have **no Playwright `dependencies`** must not be run in one command (the cleanup could run first). Model it with `"stages": [{ "name": "setup", "projects": ["setup"] }, { "name": "chromium", "projects": ["chromium"] }, { "name": "cleanup", "projects": ["cleanup"], "afterRetries": true }]`. Stages run in order as separate units; `afterRetries` stages run once after the retry phase (so reruns still find their fixture data), are never retried, are not part of the failure rate, but their result is in the final results. Configs that chain setup via `dependencies` stay one unit. Before relying on a stage, check that its `testMatch` matches a real file (`--list` per project) – a cleanup that matches nothing silently leaves data behind; exclude such a module and report it.
   **Units** – the selected `TestModule` resolves to one or more units (config + filters). A module with its own `config` is one unit; `All` with `all.modules` is one unit per listed module, run one after another (never in parallel – suites that share one login session must not overlap). Failure rate and retry decision are computed over the whole selection; reruns happen per unit with that unit's config, so setup/cleanup projects run again as dependencies (they are ignored in the consolidation).
1. **Initial run** – a temporary wrapper config imports the existing config unchanged, keeps its reporters, forces `retries: 0` (top level and every project), sends the existing html reporter to a per-run folder (adds one if the config has none), and appends `json` + `junit` reporters. `--retries=0` is also passed on the CLI. Playwright's own `retries` setting is deliberately not used for retrying, because it retries before any threshold decision could be made.
2. **Failure rate** – from the JSON report (never console output): `failed / (passed + failed) × 100`. Skipped tests are excluded. `test.fail()` tests that fail as expected count as passed. Timed-out/interrupted count as failed. Zero completed tests → rate 0%, nothing to retry.
3. **Decision** – retries allowed when `failed × 100 ≤ threshold × completed` (exact comparison, so 10% with threshold 10 retries; 10.1% does not). Also no retries when there are no failures or `RetryCount = 0`.
4. **Retries** – up to `RetryCount` rounds. Each round reruns only tests still failing:
   - Playwright ≥ 1.44: `--last-failed` seeded with the previous round's `.last-run.json` (exact test ids).
   - Otherwise / fallback: `file:line` + `--project` + escaped title `--grep` per project, which isolates even parameterized tests on the same line. Any non-target result is ignored.
   - The selected module filters are applied in every round.
5. **Consolidation** – one record per (project, file, title path). Passed in any retry → final passed (flagged flaky, history kept). Failed in every attempt → final failed with the last error. Never-passed tests that get skipped on a retry stay failed. Passed and skipped tests are never rerun.
6. **Exit code** – `1` if any final failure, `0` otherwise, `2` for configuration/infrastructure errors (invalid inputs, missing variables, no JSON results, load errors). The threshold never affects it.
7. **Logs** – the run step prints environment, module and filter, retry count, threshold, initial counts, the rate formula with numbers, the decision sentence, each retried test, and final counts. `PW_INITIAL_FAILURE_RATE` and `PW_RETRY_DECISION` are set as pipeline variables and a markdown summary is attached to the build (Extensions/summary tab).

## 2. Output locations (on the agent)

| What | Path |
|---|---|
| Final JUnit for the Tests tab | `$(Common.TestResultsDirectory)/playwright/final/junit-final.xml` |
| Final summary | `.../playwright/final/summary.json`, `summary.md` |
| Initial run raw results | `.../playwright/initial/results.json`, `junit.xml` |
| Retry round N raw results | `.../playwright/retry-N/` |
| HTML reports | `$(Build.ArtifactStagingDirectory)/playwright-report/index.html` (summary + links), `initial/`, `retry-1/`, … (one sub-folder per module when `All` runs several modules) |
| Artifacts | `Playwright-Report` (HTML), `Playwright-Results` (raw), `Production-Audit` (Production only) |

Results folders are deleted at the start of every run and "Clean: all build directories" is set on the repository, so stale results are never published. Each JUnit `<testcase>` carries `initialStatus`, `retryAttempts`, `finalStatus` properties and the execution history in `system-out`.

To view a downloaded HTML report: extract the artifact and run `npx playwright show-report <folder>/initial` (traces need it served over HTTP) or open `index.html` for the summary.

## 3. Repository changes to propose

Copy `<skill>/assets/ci/` into `<automationDir>/ci/` – README, the three scripts and `lib/common.mjs`; the `*.example.json` and `*.empty.json` files are templates and are NOT copied – then write:
- `ci/modules.json` – from the real layout (folders, configs, Playwright projects or tags you found; `inspect-repo.mjs` → `moduleCandidates`; for the suite's automation the shape in `suite-automation.md` §2). Verify each candidate with `npx playwright test --list -c <config>` before adding it. Include every module the user might select; names are case-insensitive at runtime. Leave out (and report) configs that list no tests, configs/specs that read the env file directly, and one-off retest folders unless the user wants them. Ask the user which modules `All` should mean.
- `ci/env-map.json` – see environments-and-variables.md.
- `ci/production-safety-approvals.json` – `{ "approvals": [] }`.

No existing test, config or package file changes. If the config has no html reporter, the orchestrator adds one only inside the temporary wrapper. Run the orchestrator and scanner locally against Testing if possible before committing.

Show the user the file list and ask before committing/pushing to their branch (via their local git, or the Git pushes API with Code: Write). If they prefer to commit themselves, hand over the files and wait.

## 4. Final deliverables template

Produce these sections at the end (only state as done what was actually verified):

**A. Pipeline configuration summary** – definition name(s) + id(s) + URL(s); project; repository + branch; agent pool (OS); task list in order; environment(s); variable groups linked (name + id).

**B. Execution configuration** – available `TestModule` values with what each selects; `RetryCount` default; `FailureRateThreshold` default; table of pipeline variables (name, default, settable at queue time) and of required environment variables (name, source group, secret yes/no).

**C. Retry logic** – the formula, allowed vs skipped (with a worked example at the configured threshold), max reruns per test, how final status is decided.

**D. Production safety summary** (when Production is involved) – outcome, files/tests inspected, risks, blocked tests, confirmation asked/answered, whether execution was authorized and triggered.

**E. Reporting** – Tests tab publishing settings, result file paths, HTML report path, artifact names.

**F. Validation results** – the checklist below with ✅ verified / ⏳ needs a run / 🔧 manual step / ❌ failed, each with the evidence (API response, run id, log line).

**G. Execution instructions** – how to open the definition, choose environment (which definition, or the variable in single mode), module, retry count, threshold, branch at queue time ("Branch/tag" field), queue, find the Tests tab, download `Playwright-Report`, and the Production confirmation phrase/process.

## 5. Acceptance checklist

| # | Criterion | How to verify |
|---|---|---|
| 1 | Classic definition in the right project | GET definition: `process.type == 1`, project id |
| 2 | User's branch | `repository.defaultBranch`, run's `sourceBranch` |
| 3 | Selected agent pool | `queue.id`; run's agent name |
| 4 | Node/npm/Playwright/browsers/OS deps | run timeline: steps 1–3 succeeded |
| 5 | All `.env` names configured | variable matrix complete; orchestrator found no missing names |
| 6 | Values from Azure DevOps, not `.env` | run log: ".env disabled" + "Loaded N mapped variable name(s)" |
| 7 | Testing/Staging/Production selectable | definitions per environment (or Environment variable in single mode) |
| 8 | All tests runnable | run with `TestModule=All` |
| 9 | Single module runnable | run with a module; log shows filter; Tests tab count matches |
| 10 | Initial run without retries | log shows `--retries=0`; wrapper forces 0 |
| 11 | Failure rate correct | log formula line vs. initial counts |
| 12 | Retries when rate ≤ threshold | run (or local dry run) with failures under threshold |
| 13 | No retries when rate > threshold | run/dry run above threshold: "Retries skipped" |
| 14 | RetryCount applied | number of retry rounds in log |
| 15 | Passed/skipped not rerun | retry rounds list only failed tests |
| 16 | Final results correct | junit-final: flaky tests passed with history |
| 17 | Threshold doesn't fail the build | build result follows final failures only |
| 18 | Tests tab populated | test runs API: total = number of tests, no duplicates |
| 19 | HTML report generated | `Playwright-Report` contains `index.html` + `initial/index.html` (or `initial/<module>/index.html`) |
| 20 | Report downloadable | artifacts API |
| 21 | Publishing despite failures | run with failing tests still has results + artifacts |
| 22 | No secrets in logs | secrets mapped/masked; skim run log |
| 23 | Production triggers assessment | gate step present; conversation assessment done |
| 24 | Destructive/customer-data tests identified | scan findings reviewed |
| 25 | Unsafe/unverified blocked | gate exit 3 for such modules |
| 26 | Confirmation before every Production run | conversation record + gate confirmation outcome |
| 27 | Declining prevents execution | no run queued after "no"; gate blocks missing phrase |
| 28 | Reassessment on branch/module change | assessment tied to branch + commit + module |

Local dry runs (Testing values, the user's machine) can evidence 10–17 before the first pipeline run; say which evidence came from where.
