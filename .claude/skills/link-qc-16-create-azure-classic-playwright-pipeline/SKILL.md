---
name: link-qc-16-create-azure-classic-playwright-pipeline
description: >
  Create, configure, validate and maintain an Azure DevOps CLASSIC build pipeline (never YAML) that runs the
  existing Playwright automation under Testing/Automation on a user-chosen agent pool – one variable group per
  environment (Testing / Staging / Production) instead of the local .env, TestModule selection (All or one module, each module may
  have its own Playwright config), initial run without retries, failure-rate-gated reruns of only the failed tests
  (RetryCount, FailureRateThreshold), final results in the Tests tab, the Playwright HTML report as the
  Playwright-Report artifact, and a mandatory Production safety assessment plus explicit per-run confirmation.
  Trigger on: "create the automation pipeline", "classic pipeline for Playwright", "run the automation in Azure
  DevOps", "set up the test pipeline", "add a module / retry option to the pipeline", "fix the Playwright build",
  "publish Playwright results to the Tests tab", "run the automation against Production".
metadata:
  version: "3.0.0"
---

# Azure DevOps Classic pipeline for the Playwright automation

You build a **Classic (designer) build pipeline** around the user's *existing* Playwright suite. Everything is derived from the real repository and the real Azure DevOps project. You never substitute YAML, never invent scripts / paths / variables / task inputs, never expose credentials, and never let tests run against Production without a safety assessment and an explicit confirmation for that run.

This is skill 16 of the Link QC suite, beside the chain: it runs what the automation skill (`link-qc-5.2-automate-and-run-playwright-tests-lite`) wrote, and it needs an agent – `link-qc-15-setup-azure-devops-self-hosted-agent` (skill 15) makes a Windows machine one. It gates nothing. Skill 5.2 can run one story on the pipeline it builds (`references/story-run.md`).

## What the skill contains

| Path | Use |
|---|---|
| `scripts/azdo.mjs` | Authenticated REST client (`auth`, GET/POST/PUT/PATCH, zip download). PAT resolved internally, never printed |
| `scripts/check-permissions.mjs` | Read-only preflight: project, repo, branch, pool/agents (OS, capabilities), variable-group variable **names**, permission evaluation |
| `scripts/inspect-repo.mjs` | Facts from a local copy: package.json (also above `Testing/`), lock file, Node version, every Playwright config (testDir, projects, browsers, env file use), test folders → `moduleCandidates`, tags, env var names (never values), custom `.env` readers |
| `scripts/build-definition.mjs` | Classic definition JSON, task ids / inputs validated against the org's own task catalog |
| `scripts/pipeline-run.mjs` | One story on the existing team pipeline: `status`, `choice`, `push`, `queue`, `wait` – used by skill 5.2, never creates or changes a pipeline |
| `assets/ci/` | Scripts committed into the user's repo: `run-playwright-ci.mjs` (retry orchestrator), `production-safety-scan.mjs`, `production-gate.mjs`, `lib/common.mjs`, examples, README |
| `references/pat-authentication.md` | PAT discovery order, validation, scopes, user instructions |
| `references/classic-pipeline-definition.md` | Modes, task sequence, config schema, create / verify / queue, manual UI fallback, agent prerequisites |
| `references/environments-and-variables.md` | `.env` → variable groups matrix, secrets, custom readers, hiding env files |
| `references/production-safety.md` | Assessment, classification, confirmation wording, audit |
| `references/retry-reporting-deliverables.md` | Retry semantics, output paths, repo changes, deliverables A–G, acceptance checklist |
| `references/suite-automation.md` | The CI profile of automation written with the suite's helpers and tags (one shared config, tags, variables, constants, what never runs in a pipeline) – read in Phase 4 when `inspection.json` says `linkQcSuite.detected` |
| `references/story-run.md` | The contract of `pipeline-run.mjs`: a story run from the lite automation skill |
| `scripts/selftest.mjs` | Maintainers' harness (PAT discovery, repository inspection, story runs, placeholder-only check); never part of a run |

Scripts need Node.js 18+ (built-in `fetch`). Run them with `node <skill-dir>/scripts/...` from the repository root. **On Windows Git Bash, prefix calls with `MSYS_NO_PATHCONV=1`** – otherwise an API path such as `/<project>/_apis/...` is rewritten into `C:/Program Files/Git/...` and Azure DevOps answers 400 "potentially dangerous Request.Path". A token that authenticates (`auth` OK) but gets 401 on project calls is missing scopes – probe each scope in §4 of `references/pat-authentication.md` and tell the user exactly which to add.

## Workflow

Work through the phases in order. Each phase lists what must be true before moving on. Tell the user briefly what you are doing; ask only what you genuinely cannot determine.

### Phase 1 – Authenticate (nothing touches Azure DevOps before this succeeds)

Read `references/pat-authentication.md`, then run:

```bash
node <skill>/scripts/azdo.mjs auth [--org https://dev.azure.com/<org>] [--mcp-config <path>]
```

Order: the mcp.json `azure-devops` entry (`PERSONAL_ACCESS_TOKEN` on a cloud entry, `AZURE_DEVOPS_PAT` on a self-hosted one, `${VAR}` resolved) → the suite's variables `AZURE_DEVOPS_PAT`, `AZURE_DEVOPS_PAT_B64`, then the legacy `PERSONAL_ACCESS_TOKEN` (process, then Windows user, then machine scope – every distinct value is tried; the encoded form is recognised, never encoded twice) → the user runs skill 0's `set-azure-devops-pat` script in their own terminal. The org comes from the MCP entry (args on cloud, `AZURE_DEVOPS_ORG_URL` on a self-hosted server) when not given. On failure report which *source* failed and the corrective step; never print, request, or accept a pasted token. Stop here until it works. You may continue with the **local** phases (4 and 6) meanwhile, but say clearly that nothing in Azure DevOps has been checked yet.

### Phase 2 – Collect inputs

**One pipeline per environment, shared by the team.** First look for an existing one: `node <skill>/scripts/pipeline-run.mjs status --env "<environment>" --on azure`. Found → say so and offer to **use it** (nothing to create) or to update it; never create a second one beside it. `storyRuns: no: outdated` → offer the update: new `ci/` scripts and the definition's `QC_STORY_*` variables, through the approved `PUT` of `references/classic-pipeline-definition.md` §4.

**Does the application need a VPN?** Ask it with the pool. **No** → the Microsoft-hosted pool `Azure Pipelines` is the recommendation. **Yes** → before anything is created, say in its own message: the pipeline needs a self-hosted agent on a machine connected to that VPN; the VPN must be machine-wide and always on (the agent is a Windows service – a VPN tied to a user's session is gone at sign-out); the agent is installed by `link-qc-15-setup-azure-devops-self-hosted-agent`, which Claude Code must run **on that machine**, and that can be another PC than this one; a dedicated machine is better than a tester's PC (`references/suite-automation.md` §6).

| Input | Source |
|---|---|
| Organization URL | MCP args / user |
| Project | user, or list projects and ask |
| Repository | list repos in the project; ask if more than one fits |
| **Branch with the automation** | **always from the user, explicitly** – never default to `main` / `master` / `develop` or the repo default, even if the local checkout is on some branch |
| Agent pool | list queues; user chooses |
| Agent OS | from agent capabilities (Phase 3); ask only if not determinable (e.g. no agents online) |
| Target environment | Testing / Staging / Production |
| Variable group per environment | user, or list the project's groups and ask – never an assumed name |
| TestModule | `All` or a module verified in Phase 4 |
| RetryCount | user (propose 2) |
| FailureRateThreshold (%) | user (propose 10) – explain it only decides whether reruns happen, never pass/fail |

Ask concisely, ideally all missing items in one AskUserQuestion round. Do not create anything without all of them. If Production is selected, say up front that a safety assessment and explicit confirmation will be required.

### Phase 3 – Preflight Azure DevOps (read-only)

```bash
node <skill>/scripts/check-permissions.mjs --org <org> --project "<project>" --repo <repo> \
  --branch <branch> --queue "<pool>" --groups "<group per environment, comma-separated>" --out preflight.json
```

Confirms the branch exists, finds the queue id, agents' OS / status / capabilities, variable-group ids and variable names, existing definition names, and Build / Library permissions. If anything required is missing, list it with the needed scope / permission and stop before any write. Group names are the project's own and their casing varies; map by id, never by an assumed name.

The chosen self-hosted pool has no agent online → say so and offer `link-qc-15-setup-azure-devops-self-hosted-agent` (Claude Code runs it ON the machine that should become the agent; this skill never installs one). That skill installs the agent only: Node.js is provided by the pipeline's NodeTool step, and Google Chrome plus OS dependencies are this skill's agent prerequisites (`references/classic-pipeline-definition.md` §7) – after installing them the agent service is restarted so it re-detects its capabilities.

### Phase 4 – Inspect the actual repository (on the user's branch)

Inspect the content of **that branch**: the user's local clone if it is checked out at that branch and up to date (`git rev-parse HEAD` vs the branch head from preflight), otherwise download it without putting the PAT in a URL:

```bash
node <skill>/scripts/azdo.mjs GET "/<project>/_apis/git/repositories/<repoId>/items?scopePath=/&recursionLevel=Full&versionDescriptor.version=<branch>&versionDescriptor.versionType=branch&%24format=zip&download=true" --out src.zip
node <skill>/scripts/inspect-repo.mjs --root <root> --testing Testing --out inspection.json
```

`inspection.json` `linkQcSuite.detected` (a `Testing/qa-manifest.json` or the automation skill's helpers) → read `references/suite-automation.md` now: it fixes how modules, variables and constants are derived for that automation, and what must never run in a pipeline.

Then read the key files yourself – `package.json`, the lock file, the base `playwright.config.*`, any further config, a sample of specs, setup/cleanup specs, page objects, the env reader – and decide, with evidence:
- `automationDir` (folder holding `package.json` – may be the repo root) and the install command (`npm ci` only with a lock file);
- Node version (`.nvmrc` / `.node-version` / `engines`; otherwise propose the current LTS the Playwright version supports and confirm);
- browsers and channels across **all** configs that will be used (`channel: 'chrome'` needs `playwright install chrome`);
- existing reporters (kept; the orchestrator only adds json / junit / html inside a temporary wrapper);
- **how modules are organized** – folders under `testDir`, Playwright projects or tags on the one shared config (the suite's layout), or – in a project that keeps them – per-module configs with setup / cleanup projects. Verify every candidate with `npx playwright test --list -c <config>`; a config that lists no tests is broken and must be reported, not offered. Retest / one-off folders are offered only if the user wants them. Do not treat `Manual_Test`, `Requirements`, `White_Box_Testing` or any other folder as executable unless Playwright actually discovers tests there;
- every required environment variable, how env files are loaded (custom readers, `ENV_FILE` alternates, overlays), and which code reads the file directly (cannot take pipeline values);
- concurrency limits (suites that share one login / refresh token need `workers: 1` per module and modules run one after another).

Summarize findings in a short table, including anything surprising (no lock file, `.env` **tracked in git**, direct file readers, broken configs, headed-only configs, multiple env files).

### Phase 5 – Variables and environments

Follow `references/environments-and-variables.md`. Build the required-name × group matrix (names and secret flags only), flag missing names and secrets stored as plain text, and pick the definition mode:
- **per-environment** (default; required when groups share variable names): three definitions, each linked to one group, Production isolated with the gate;
- **single**: only if group variable names are disjoint.

Name the pipeline `{project}-Playwright-{environment}`: `name` = `{project}-Playwright`, and `environmentLabels` when the team calls the environment something else than Testing / Staging (`{"Testing": "qc2"}`). That name is how a colleague's run finds it.

Explain the choice in a few sentences. Never modify, rename or duplicate the existing groups without explicit approval; prefer the user adding missing variables in the UI.

### Phase 6 – Prepare the repository's `ci/` folder

Per `references/retry-reporting-deliverables.md` §3: copy `assets/ci/` into `<automationDir>/<ciDir>/` (next to the Playwright config, e.g. `Testing/Automation/ci/`), write `modules.json` (per-module `paths` / `grep` / `projects` / `workers` / `stages` – a `config` only for a project that really keeps a second one – and `all.modules` agreed with the user), `env-map.json` (incl. `constants` such as `PW_HEADLESS: "1"`), and an empty `production-safety-approvals.json`. Add `ci-out/`, `playwright.ci-wrapper.*.config.*` and `*.ci-disabled` to the automation folder's `.gitignore` (a local dry run leaves them behind when it is interrupted – delete such leftovers before the next run). If you can run locally, dry-run the orchestrator on one small Testing module and the scanner – but local runs hit a real environment: ask first, respect the project's data and session rules, and never read credentials into the conversation. Show the files and ask before committing / pushing to the user's branch. Existing tests, configs and package files stay untouched.

### Phase 7 – Production safety assessment (whenever Production is involved)

Follow `references/production-safety.md` exactly: scan the exact branch + commit + module, review the flagged code, setup / cleanup projects and hooks yourself, classify Safe / Potentially Unsafe / Unsafe / Unverified, present the assessment. Unsafe and unverified tests are blocked; potentially unsafe ones need a user-supplied, PR-reviewed approval entry. Reassess whenever branch, module, or branch head commit changes.

Creating the Production definition is allowed even when the current suite is blocked (the gate refuses unsafe runs) – say so clearly. Triggering a Production run is not.

### Phase 8 – Create the Classic definition(s)

Per `references/classic-pipeline-definition.md`: fetch the task catalog, write `pipeline-config.json` from verified facts, generate with `build-definition.mjs`, make sure the name is free (never overwrite an existing definition without approval), create via `POST _apis/build/definitions`, then GET it back and verify type, repo, branch, queue, groups, variables and steps. Then add ONE line to `Testing/project-learning.md` (when it exists) under `## Project Knowledge` – replace the line of the same environment, never add a second: `- [module: Project] [type: env] Azure test pipeline for {environment}: "{definition name}" (definition {id}), class {test|staging}.` No tester name, no variable value.

If API creation is impossible, give the manual Classic-editor steps from §6 of that reference – never YAML.

### Phase 9 – Validate with a real run (non-production first)

Ask before queueing. Queue a Testing run of a small module first, poll it, then check the timeline, the run-step log lines (failure rate, decision), the Tests tab via the test runs API, and the artifacts. Fix and re-verify anything that fails (missing secret mapping, unauthorized resource, browser deps, headed browser on a service agent). Never claim a pipeline ran successfully without a run that actually did.

### Phase 10 – Production run (only if the user wants one now)

Fresh assessment for this branch / commit / module → confirmation question per `production-safety.md` §6 (its own message, AskUserQuestion is fine) → on an explicit yes, re-check the head commit, then queue with `ProductionConfirmation = AUTHORIZE PRODUCTION <module> <branch>` for this run only. On no, cancel and record "declined". Each Production run needs its own confirmation.

### Phase 11 – Deliverables

Produce sections A–G and the acceptance checklist from `references/retry-reporting-deliverables.md` §4–5, marking each criterion ✅ verified / ⏳ needs a run / 🔧 manual / ❌ failed, with evidence. Clean up local scratch files (zips, preflight, defs) or say where they are; none of them may contain secrets.

## Retry semantics in one paragraph (for explanations to the user)

The first run executes the selected module(s) with retries forced to 0. Initial failure rate = failed ÷ (passed + failed) × 100, skipped excluded, across the whole selection. If the rate is ≤ FailureRateThreshold, only the failed tests are rerun, up to RetryCount rounds, each round only rerunning what is still failing; a test that passes in any round is final-passed (marked flaky, history kept), one that never passes stays failed. If the rate is above the threshold, nothing is rerun and processing continues normally. The threshold never fails the build by itself; the build fails only when tests are finally failed or the run itself errors. The Tests tab shows one entry per test with its final status.

## Non-negotiables

- Classic pipeline only; never YAML, never a silent substitute.
- Branch always comes explicitly from the user; repository structure always comes from inspection of that branch.
- No invented scripts, paths, variables, task ids or task inputs (the generator validates against the org's catalog).
- PAT: the suite's own (skill 0's `set-azure-devops-pat`), discovered in the mandated order, validated before use, never displayed, logged, written, committed, put in URLs or on a command line, or requested in chat. Azure DevOps is reached by REST here by design (no MCP tool creates a Classic definition); the Azure sync skills keep their MCP-only rule.
- No project value is a default: organization, project, repository, branch, pool, variable-group names and module names come from the task input, discovery or one question.
- Secrets: only in Azure DevOps (secret variables), explicitly mapped to the run task, masked; never in repo, scripts, logs or the conversation. Do not open `.env` files to read values.
- Existing variable groups, definitions, tests and configs are preserved; changes need explicit approval.
- Initial run always without retries; threshold evaluated on initial results only; only failed tests rerun; threshold never decides pass/fail.
- Results and the HTML report publish even when tests fail.
- Production: assessment of the exact branch / commit / module, blocked if unsafe or unverified, explicit confirmation for every run, no bypass through variables or parameters, auditable outcome.
- Say plainly what could not be automated or verified, and why.
