# Classic build definition – design, creation, verification

Always a **Classic (designer) build definition** (`process.type = 1`). Never YAML, never a YAML fallback.

## Contents
1. Definition modes (single vs per-environment)
2. Task sequence
3. pipeline-config.json schema
4. Generating and creating the definition via REST
5. Resource authorization, verification and queueing
6. Manual UI fallback (when API creation is not possible)
7. Agent prerequisites by OS

## 1. Definition modes

Classic build definitions link variable groups for **every** run; unlike YAML or Release stages they cannot pick a group per queue. That drives the design:

| Mode | When | What gets created |
|---|---|---|
| `per-environment` (**recommended / default**) | Groups use the same variable names (e.g. `BASE_URL` in each) – the common case – or the user wants Production isolated | Three definitions `<name>-Testing`, `<name>-Staging`, `<name>-Production`. Each links exactly one group; `Environment` is fixed (not settable at queue time). Production gets the gate steps and can be permission-restricted separately. Environment is "selected" by choosing which definition to queue. |
| `single` | Only if the three groups' variable names are disjoint (environment-prefixed, e.g. `TESTING_BASE_URL`) | One definition linking all three groups; `Environment` is settable at queue time; `env-map.json` maps the prefixed names. Drawback: every run's test process receives all three environments' mapped secrets (not printed, but present). |

`build-definition.mjs` refuses `single` when names collide (needs `--preflight preflight.json`). Explain the trade-off to the user in two or three sentences and let them choose. Do not rename or edit their groups to make `single` work without explicit approval.

## 2. Task sequence

| # | Task | Purpose | Condition |
|---|---|---|---|
| – | Get sources (repository settings) | Selected repo, `defaultBranch = refs/heads/<user branch>`, clean = all build directories, shallow fetch | – |
| 1 | NodeTool@0 | Node version from `.nvmrc` / `.node-version` / `engines` (else agreed LTS) | succeeded |
| 2 | CmdLine@2 *Install dependencies* | `npm ci` (or `yarn install --frozen-lockfile` / `pnpm install --frozen-lockfile`) in the folder with package.json | succeeded |
| 3 | CmdLine@2 *Install Playwright browsers* | `npx playwright install --with-deps <browsers from config>` (see §7) | succeeded |
| 4 | CmdLine@2 *Production Safety Gate* (Production-capable definitions only) | `production-gate.mjs` – scan + manual-queue check + confirmation phrase + audit | succeeded |
| 5 | CmdLine@2 *Run Playwright tests* | `run-playwright-ci.mjs` – initial run, failure rate, conditional retries, consolidation. Secret variables mapped in **Environment Variables** | succeeded |
| 6 | PublishTestResults@2 | JUnit `junit-final.xml`, `failTaskOnFailedTests=false` (the run step already reports failure) | `succeededOrFailed()` and `PW_RESULTS_READY` |
| 7 | PublishPipelineArtifact@1 `Playwright-Report` | HTML reports (initial + each retry) and `index.html` summary | `succeededOrFailed()` and `PW_REPORT_READY` |
| 8 | PublishPipelineArtifact@1 `Playwright-Results` | Raw JSON/JUnit for every phase + `summary.json` | same as 7 |
| 9 | PublishPipelineArtifact@1 `Production-Audit` (Production-capable only) | Gate decision record | `always()` and `PW_AUDIT_READY` |

The `PW_*_READY` variables are set by the scripts once the folders exist, so publishing runs after test failures but does not raise noise when a run was blocked before tests started. The overall build result follows the run step: failed tests → failed build; all final tests passed → succeeded. The failure-rate threshold never changes it.

## 3. pipeline-config.json schema

Write this from verified facts only (preflight + inspection). Example:

```json
{
  "name": "Playwright-Automation",
  "folder": "\\Playwright",
  "mode": "per-environment",
  "environments": ["Testing", "Staging", "Production"],
  "project":    { "id": "<project GUID>", "name": "<project>" },
  "repository": { "id": "<repo GUID>", "name": "<repo>", "branch": "<branch the user gave>" },
  "queue":      { "id": 42, "name": "<queue name>", "hosted": false, "vmImage": null },
  "agentOs": "Linux",
  "automationDir": ".",
  "ciDir": "Testing/Automation/ci",
  "playwrightConfig": "Testing/Automation/playwright.config.ts",
  "dotenvPaths": ["Testing/.env", "Testing/.env.local"],
  "nodeVersion": "22.x",
  "installCommand": "npm ci",
  "browserInstallCommand": "npx playwright install --with-deps chromium",
  "variableGroups": { "Testing": 11, "Staging": 12, "Production": 13 },
  "defaults": { "TestModule": "All", "RetryCount": "2", "FailureRateThreshold": "10" },
  "jobTimeoutMinutes": 120,
  "testTimeoutMinutes": 0,
  "fetchDepth": 1,
  "extraPipelineVariables": {}
}
```

- `automationDir`: folder containing `package.json`, relative to repo root (`.` when it is the root). Every task runs in `$(Build.SourcesDirectory)/<automationDir>`; `ciDir`, `playwrightConfig` and `dotenvPaths` are relative to it.
- `ciDir`: where the `ci/` scripts were committed (default `ci`). Keep them next to the Playwright config, not at the repo root.
- `playwrightConfig`: the default config. Optional when every module in `modules.json` names its own `config` (or `modules.json` has `defaultConfig`).
- `dotenvPaths`: every local env file the code can read – the `.env`, git-ignored overlays (`.env.local`) and alternates chosen via `ENV_FILE`. All are hidden for the run. No commas in paths.
- `variableGroups`: ids from `preflight.json`. Group names and their casing are the project's own – map by id, never by an assumed name.
- `environmentLabels` (optional): the team's own environment name in the definition name – `{ "Testing": "qc2" }` gives `<name>-qc2`. The fixed `Environment` value stays `Testing`.
- `queue.hosted` + `vmImage` only for Microsoft-hosted pools (`ubuntu-latest`, `windows-latest`).
- `extraPipelineVariables`: only for required names absent from every group, and only after the user approves adding them. Secrets are created empty; the user fills values in the UI.

## 4. Generate and create

```bash
# Task catalog of THIS organization (ids, versions, input names)
node <skill>/scripts/azdo.mjs GET "/_apis/distributedtask/tasks" --org <org> --save tasks.json

node <skill>/scripts/build-definition.mjs --config pipeline-config.json --tasks tasks.json \
  --env-map <local repo>/<automationDir>/<ciDir>/env-map.json --preflight preflight.json --out-dir defs

# Make sure the name is free – never overwrite an existing definition
node <skill>/scripts/azdo.mjs GET "/<project>/_apis/build/definitions?name=<name>" --org <org>

node <skill>/scripts/azdo.mjs POST "/<project>/_apis/build/definitions" --body defs/<name>.json --org <org>
```

If a definition with the name exists, stop and ask: pick a new name, or (only with explicit approval) update it via `PUT /<project>/_apis/build/definitions/{id}` using its current `revision`.

If the Azure DevOps MCP server exposes a tool that creates **Classic** build definitions, it may be used instead, with the same generated JSON. Its YAML pipeline-creation tools must not be used.

**Story variables.** Every definition that cannot run Production declares `QC_STORY_SPECS`, `QC_STORY_TCS`, `QC_STORY_WORKERS` and `QC_STORY_SMOKE_GATE`, empty and settable at queue time (`references/story-run.md`). They reach the test step as environment variables only – never put them, or any other queue-time text, into a script line. To add them to an older definition: GET it, add the four variables, and PUT it back after approval; nothing else changes.

## 5. Authorization, verification, queueing

**Verify** after creation: `GET /<project>/_apis/build/definitions/{id}` and confirm `process.type == 1`, repository id + `defaultBranch`, queue id, variable group ids, variables, and step display names. Report differences; do not claim success otherwise.

**Resource authorization**: if the first run fails with "resource not authorized" for the queue or a variable group, explain it and – only with approval – authorize that definition:
`PATCH /<project>/_apis/pipelines/pipelinePermissions/{variablegroup|queue}/{resourceId}?api-version=7.1-preview.1` body `{"pipelines":[{"id":<definitionId>,"authorized":true}]}`. Never switch a group to "open access for all pipelines" without explicit approval.

**Queue a run** (only with the user's go-ahead; Production only after the confirmation flow in production-safety.md):

```json
POST /<project>/_apis/build/builds?api-version=7.1
{ "definition": { "id": 123 }, "sourceBranch": "refs/heads/<branch>",
  "parameters": "{\"TestModule\":\"KPI\",\"RetryCount\":\"2\",\"FailureRateThreshold\":\"10\"}" }
```

`parameters` is a JSON **string** of queue-time variables. For the single-mode definition add `Environment`. For Production add `"ProductionConfirmation":"AUTHORIZE PRODUCTION <module> <branch>"` only after the user confirmed in this conversation for this run.

**Watch and verify**: poll `GET /<project>/_apis/build/builds/{id}`; then
- logs: `GET .../builds/{id}/timeline` (task results) and `.../logs/{logId}` for the run step – read the failure rate and retry decision lines;
- Tests tab: `GET /<project>/_apis/test/runs?buildUri=vstfs:///Build/Build/{id}` – check total equals the number of tests (no duplicates from retries);
- artifacts: `GET .../builds/{id}/artifacts` – expect `Playwright-Report` and `Playwright-Results`.

## 6. Manual UI fallback

If creation through the API is not possible (permissions, policy), give the user exact steps instead of a YAML file:

1. Pipelines → New pipeline → **Use the classic editor** → Azure Repos Git → project, repository, **the branch they named** → Empty job.
2. Agent job: Agent pool = their pool (for hosted: Agent Specification = the vmImage).
3. Get sources: Clean = true, Clean options = All build directories, Shallow fetch depth 1.
4. Add tasks in the order of §2, using the generated JSON (`defs/<name>.json`) as the source of truth for every script, working directory, input and condition (Control options → Run this task → *Custom conditions*).
5. Run step → Environment Variables: add each secret mapping exactly as in the JSON (`APP_PASSWORD = $(APP_PASSWORD)`).
6. Variables tab: pipeline variables from the JSON with "Settable at queue time" matching `allowOverride`; Variable groups → Link the group(s) by name.
7. Triggers: leave CI and schedules **off**. Save (do not queue).
Then verify with §5.

## 7. Agent prerequisites by OS

| OS | Browser step | Notes |
|---|---|---|
| Microsoft-hosted Ubuntu | `npx playwright install --with-deps <browsers>` | passwordless sudo available |
| Self-hosted Linux | same, if the agent user has passwordless sudo | otherwise ask an admin to run `sudo npx playwright install-deps <browsers>` once on each agent, then use `npx playwright install <browsers>` |
| Windows (hosted or self-hosted) | `npx playwright install <browsers>` | OS dependencies not needed; `--with-deps` is harmless |
| macOS | `npx playwright install <browsers>` | |

Browsers = the union across **every config referenced by `modules.json`** (`channel: 'chrome'` – what the suite's shared config uses – needs `npx playwright install chrome`, which installs Google Chrome system-wide and needs admin rights on a self-hosted Windows agent / sudo on Linux; if the agent account lacks them, ask the agent admin to pre-install Chrome). Headed configs (`headless: false` unless `PW_HEADLESS=1`) must get `PW_HEADLESS=1` through `env-map.json` `constants` – a service-account agent has no desktop. Browsers are the engines used by the config's projects (`chromium`, `firefox`, `webkit`; branded channels such as `msedge`/`chrome` need `npx playwright install msedge`/`chrome`). Never assume browsers or Node are preinstalled on the agent; the NodeTool and install steps always run. For self-hosted agents without internet access, NodeTool and browser downloads fail – detect this in the first run's log and explain the options (pre-provisioned tool cache, internal mirror via `PLAYWRIGHT_DOWNLOAD_HOST`).
