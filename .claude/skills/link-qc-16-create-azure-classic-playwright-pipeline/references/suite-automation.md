# The Link QC automation in a pipeline

Read this in Phase 4 when `inspection.json` says `linkQcSuite.detected` – the repository holds `Testing/qa-manifest.json`
or the suite's runner helpers (`helpers/progress-reporter.ts`, `steps.ts`, `admission.ts`, `rate-limit.ts` – an
automation project written with the suite's full automation skill before it was retired). It says how that automation (or
the automation of `link-qc-5.2-automate-and-run-playwright-tests-lite`, §7) behaves when a pipeline starts it with plain `playwright test`, and what `modules.json` / `env-map.json` must therefore
contain. Everything here is still **verified on the user's branch** (`--list`, the config, the env layer) before it is
used – a project may have changed any of it.

## Contents
1. What is different in a pipeline
2. `modules.json` for one shared config
3. `env-map.json`: variables and constants
4. What never runs in a pipeline
5. Results: what a pipeline run is and is not
6. One machine as tester workstation and agent
7. Lite automation

## 1. What is different in a pipeline

Locally that automation was written to run through a runner of its own, which set about thirty `PW_*` variables per
command (results file, progress file, workers, headless, screenshots, admission, rate limits, data-change consent). A
pipeline runs the same specs **without that runner**. The helpers are written to be inert without their variables, so
the suite runs – but these facts follow:

| Fact (verify in the config / helpers) | Consequence in the pipeline |
|---|---|
| `headless` is false unless `PW_HEADLESS=1`; the config does not read `CI` | `PW_HEADLESS: "1"` is a **required constant** – a service-account agent has no desktop. Never a `.env` entry, never an edit of the config |
| `channel: 'chrome'` | Google Chrome on the agent: `npx playwright install chrome` (admin / sudo), or pre-installed by the agent's administrator |
| ONE shared `playwright.config.ts`; per-story configs were consolidated into it | every module is selected on `defaultConfig` with `paths` / `grep` / `projects` – never a per-story `config` |
| `fullyParallel`, default 2 workers; a serial group is only a tag `@run:serial-{group}`, not a serial `describe` | a serial group needs its own stage with `workers: 1` (§2) |
| setup journeys are tagged `@setup` and must run first, alone | a first stage `grep: "@setup"`, `workers: 1` |
| every test logs in through the UI; login pacing (`rate-limit`) is off without its variables | more than 1–2 workers may be throttled by the application → start with the module's `workers` low and raise only on evidence |
| `retries: 0`; a flaky test is a defect to classify | the pipeline's reruns can turn it into a final pass – see §5 |
| the evidence helper reads `PW_SCREENSHOTS` (`failed` when unset in current helpers; an older copy may default to every test) | constant `PW_SCREENSHOTS: "failed"` – explicit, so an older helper behaves the same |

## 2. `modules.json` for one shared config

Module candidates are the area folders under `tests/` (`{Area}_Tests/`) and the tags. Paths are relative to the folder
that holds `package.json` (the automation root). The shape (see `assets/ci/modules.example.json`):

```json
{
  "defaultConfig": "playwright.config.ts",
  "all": { "modules": ["products", "orders"] },
  "modules": {
    "products": { "paths": ["tests/Products_Tests/"], "projects": ["chromium"],
      "stages": [ { "name": "setup", "grep": "@setup", "workers": 1 },
                  { "name": "parallel", "grep": "@run:parallel" },
                  { "name": "serial-stock", "grep": "@run:serial-stock", "workers": 1 } ] }
  }
}
```

Rules:
- **One stage per run class.** `inspect-repo.mjs` → `tags` lists every `@run:…` tag of the module. Stage order: `@setup`
  → `@run:parallel` → one stage per `@run:serial-{group}` (each `workers: 1`). A module with no setup journey and no
  serial group needs no stages.
- **Every test in exactly one stage.** Check with `npx playwright test --list` per stage: the stage totals must add up
  to the module's total. A test left out (a new tag, a missing tag) is reported, never silently dropped.
- **`projects: ["chromium"]`** on every module – the `backend` project is excluded (§4).
- **Never select** `tests/_cleanup/` (its spec skips itself without the runner) or `tests/_probe/`. A module built from
  `paths` under an area folder excludes them by construction; a tag-only module (`smoke-only`) must not match them.
- `All` = `all.modules`, run one after another.
- A module whose tests share one login session, or whose application throttles logins: `workers: 1`.

## 3. `env-map.json`: variables and constants

**Variables** (go into the variable groups; build the matrix of `environments-and-variables.md`):

| Name | Read by | Notes |
|---|---|---|
| `BASE_URL` | the config (`use.baseURL`) | |
| `E{n}_URL` | the test-data helper, per TEST-DATA environment row | required at run time – missing = the test fails |
| `A{n}_USER` / `A{n}_PASSWORD` | the test-data helper, per TEST-DATA account row | `_PASSWORD` is a secret |
| `D{n}_…` | the test-data helper, per dataset row | only the ones the specs read |
| `API_BASE_URL`, `QA_DB_URL` / `QA_DB_{NAME}_URL` | the backend helpers | only if backend tests run (§4) |
| names of the project's env layer (`utils/env.ts`, `TEST_ENV` presets) | the env layer | `process.env` must win over the file – check, then `--hide-dotenv` |

The `E{n}` / `A{n}` / `D{n}` names are read dynamically (`process.env[name]`), so `inspect-repo.mjs` sees them only
where `.env` declares them. Collect them from the `.env` names **and** from the tokens the selected specs pass to the
test-data helper; a required name the pipeline lacks stops the run before any test (exit 2) with the list of names.

**One token, two meanings.** Tokens are numbered per story's TEST-DATA file, so `A1` may be one account in one story
and another account in a second story. When the specs of the modules a definition runs give one variable name two
different accounts, report it: the project's env layer must already resolve it locally (a per-story name), and the same
names go into the variable group. Never guess a mapping.

**Constants** (`env-map.json` `constants`, non-secret, never credentials):

| Constant | Value | Why |
|---|---|---|
| `PW_HEADLESS` | `"1"` | required (§1) |
| `PW_SCREENSHOTS` | `"failed"` | images only for failed tests, whatever the helper's own default |
| `PW_WORKERS` | only when the module sets no `workers` and 2 is wrong for the agent | optional |

**Never mapped:** every other name in `inspection.json` `runnerEnv` (`PW_STAGE_JSON`, `PW_PROGRESS_FILE`,
`PW_OUTPUT_DIR`, `PW_ADMISSION_FILE`, `PW_RATE_LIMIT_*`, `PW_DATA_*`, `PW_RUN_ID`, …) and the `QA_CAPACITY_*` /
`QA_LEDGER*` / `QA_MAX_WORKERS` machine settings. They belong to the local runner; setting them in a pipeline would
switch on behaviour that needs that runner.

## 4. What never runs in a pipeline

- **Data-changing `[API]` / `[DB]` tests.** Outside the local runner they were written for, the helpers refuse every mutation
  (`DataChangesRefusedError`, or the ledger's "not set" error) – by design: the per-TC consent, the ownership ledger and
  the clean-up exist only in that runner. Never switch them on with `PW_DATA_*` constants; that would bypass the
  consent. The `backend` project is therefore excluded by default. A project that wants its **read-only** API / DB
  checks in the pipeline gets a separate module `projects: ["backend"]` limited (by `paths` / `grep`) to specs verified
  read-only, with `API_BASE_URL` / `QA_DB_*_URL` in the variable groups – offered, never assumed.
- **The clean-up journey and probes** (`tests/_cleanup/`, `tests/_probe/`, `test-results/qa-scratch/`).
- **Production** – the safety assessment of `production-safety.md` applies unchanged; a `@setup` journey that creates
  data makes its module not read-only.

## 5. Results: what a pipeline run is and is not

- **A story run is different:** skill 5.2 queues one story's specs through `scripts/pipeline-run.mjs` and writes its own report
  from the results – `references/story-run.md`. The rest of this section is about module runs.
- The pipeline publishes build-scoped results (Tests tab, JUnit) and Playwright's HTML report. It produces **none** of the
  automation skill's (5.2) deliverables: no `TEST-RUN-REPORT-{feature}`, no `BUG-REPORT-{feature}`, no run file, no evidence
  under `screenshots/`. A story's report still comes from a run of the automation skill.
- Tests-tab results are **not Test Plan outcomes**: no TC's outcome is recorded on its test point by a pipeline run.
- **Passed after a rerun = a finding.** The suite runs with `retries: 0` on purpose. Every test the summary marks
  flaky (final passed, failed initially) is listed in the deliverables as "to classify" – test-code defect, environment,
  rate limit or product bug – for `link-qc-5.2-automate-and-run-playwright-tests-lite` (fix / re-run) or `link-qc-8-retest-fixed-bugs`; it is never
  reported as simply green.
- A failure in the pipeline is not a bug report. It is evidence to reproduce through the automation skill.

## 6. One machine as tester workstation and agent

The suite's local runs (the live validation, the manual run, the retest) limit the browsers of a machine and keep one run
per environment through the capacity ledger and the environment lease. Both see **only processes those skills started**. An agent service on the same machine
(installed by `link-qc-15-setup-azure-devops-self-hosted-agent`) runs as another account, outside that ledger and lease:

- a pipeline run and a local automation / retest run can hit the same environment at once – shared logins are kicked
  out, rate limits are not shared, run-owned test data collides;
- browsers of both add up beyond the machine ceiling the tester's run was promised.

So: prefer a dedicated agent machine. When the agent is a tester's workstation, say so in the deliverables and tell the
user not to queue the pipeline (a story run of skill 5.2 included) while a local run uses the same environment (and the reverse). Nothing here can enforce it.

## 7. Lite automation

`link-qc-5.2-automate-and-run-playwright-tests-lite` writes plain Page Object Model tests with no runner contract: base URL and
credentials from environment variables (its `.env` names → the variable groups), `retries: 0`, reporter chosen on its
own command line (the pipeline's wrapper adds json / junit / html), sign-in by a setup project with `storageState`
(regenerated on the agent in every run and again for reruns – nothing to configure). Headed / headless is whatever its
config says: read it, and add the constant its config reads when it is headed by default. §2's stages apply only when
its specs carry the `@setup` / `@run:` tags.
