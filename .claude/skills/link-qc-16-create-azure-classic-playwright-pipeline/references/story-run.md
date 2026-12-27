# A story run on the team pipeline

How the lite automation skill runs ONE user story's specs on the Azure DevOps pipeline instead of the tester's PC. This page is
for `link-qc-5.2-automate-and-run-playwright-tests-lite` (`--run-on azure`). Everything goes through `scripts/pipeline-run.mjs`,
which prints one compact JSON object. Exit codes: 0 answered · 1 failed · 2 refused / wrong input · 4 authentication.

## Contents
1. The rules
2. `status` – before the opening questions
3. `push` → `queue` → `wait`
4. Outcomes and what they mean
5. What a story run does not do

## 1. The rules

- **One pipeline per environment, shared by the team.** It is looked up, never created here: the learning-file line (a
  pointer) → Azure DevOps by the name `{project}-Playwright-{env}`. Azure DevOps is the truth – a colleague's branch may
  not hold the line yet. No exact match → the candidates are listed and the tester chooses (`--definition {id}`).
- **Where to run is each tester's own choice**, saved on their PC (`~/.link-ai-pro/run-on.json`) – never in the repository.
- **Every tester runs their own branch.** The build runs that branch at the pushed commit, whatever the pipeline's default
  branch is. The `ci/` scripts are copied to it once, from the pipeline's branch, by `push`.
- **One build at a time per pipeline**, so two testers never work on one environment together. This covers pipeline
  runs only: a run on somebody's PC against the same environment is not seen.
- **Never Production.** A free choice of specs would pass by the safety assessment, which judges modules.

Command prefix: `node .claude/skills/link-qc-16-create-azure-classic-playwright-pipeline/scripts/pipeline-run.mjs`, run from
the project root. `--env` is the environment's name as the team uses it (TEST-DATA `## 0. Environment`). Paths in `--specs`
are relative to the pipeline's `automationDir`; use `/`.

## 2. `status` – before the opening questions

`status --env {env} [--on azure] [--vars {names the tests read}]` – read-only.

| Answer | Meaning |
|---|---|
| `runOn: "local"` | this PC's saved choice; nothing else was checked (`--on azure` checks anyway) |
| `choice: null` | not chosen yet → ask, then `choice --env {env} --set local\|azure` |
| `azure.available: false` | no access to Azure DevOps, with the reason → run on this PC; no question |
| `azure.pipeline: null` | no team pipeline; `candidates` = pipelines that may be it |
| `storyRuns` not `yes` | the reason; `outdated` → skill 16 adds the story variables (with approval) |
| `agent.state` | `hosted` · `online` · `offline` (nobody would pick the build up) · `unknown` (not readable – say so, continue) |
| `branch.pushable: false` | a shared branch (main, develop, release …) or a detached checkout → the tester changes to their own branch |
| `branch.unpushedCommits` | earlier commits that a push also publishes – name the number in the push question |
| `variables` | `missing` / `unmappedSecrets`: names the pipeline does not deliver → those TCs are `SKIP (credential variable missing: {NAME})` unless added first |

## 3. `push` → `queue` → `wait`

1. `push --env {env} --branch {branch} --files {every spec, page object, fixture or config this run created or changed} --label "{story}"`
   Only after the tester said yes in the opening round (it covers later fixes). Commits only the named files; refuses files
   outside the automation folder, `.env*`, `.auth/`, a shared branch; never forces.
2. `queue --env {env} --branch {branch} --specs {story specs} [--tcs {TC-IDs}] [--workers {n}]`
   `state: busy` → the same command again; still busy after 2 hours → stop waiting: the TCs are `NOT_RUN (pipeline busy)`.
   `--tcs` = a re-run of healed TCs; it has no smoke gate.
3. `wait --build {id} --out {report folder}/artifacts/pipeline` – at most 9 minutes per call, with a 600000 ms tool timeout.
   Not `finished` → the same command again. Never poll another way.

One build runs smoke → smoke gate (30 %) → positive → negative with `retries: 0`, 1 worker unless `--workers`, and at most
35 minutes per stage. A test that did not start before the limit is `notRun` → queue it again with `--tcs`.

## 4. Outcomes and what they mean

| `outcome` | Do |
|---|---|
| `completed` | classify `failed[]`; `notRun[]` is queued again or reported with its reason |
| `smoke_gate_closed` | positive and negative did not start – the calling skill's smoke-gate rule |
| `environment_unreachable` | the agent got no answer from the application: `ENVIRONMENT_BLOCKED`; VPN application → the machine-wide VPN of the agent machine |
| `error` / `no_results` | the build broke before or while testing: `reason`, `failedTasks[]`, `problems[]`. Never a test result, never a bug |

`problems[]` also names a failed sign-in (setup test); the tests behind it are `notRun`, never `SKIP`. Results and the
failing tests' screenshots are in `{out}/{build id}/`; the full Playwright report stays in the build (`Playwright-Report`).

## 5. What a story run does not do

- Data-changing `[API]` / `[DB]` tests through the suite's API / DB helpers: refused as in every pipeline (`suite-automation.md` §4)
  → `SKIP (run on this PC)`.
- Write into the TC document, a Test Plan or a bug: the calling skill writes its own report.
