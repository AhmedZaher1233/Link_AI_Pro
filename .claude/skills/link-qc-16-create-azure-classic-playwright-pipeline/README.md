# Azure DevOps Classic Playwright Pipeline

A Claude Code skill that sets up and maintains an **Azure DevOps Classic (designer) build pipeline** for an existing Playwright automation suite.

## 1. Overview

**Purpose.** Turn a Playwright suite that already runs locally (under `Testing/Automation`) into a repeatable Azure DevOps pipeline, without rewriting tests or switching to YAML.

**Problem it solves.** Setting up a pipeline by hand often goes wrong in the same ways: tests read the local `.env` instead of the environment's values, secrets show up in logs, flaky tests are retried blindly, results never reach the Tests tab, and tests that change data can run against Production. This skill builds the pipeline from the actual repository and Azure DevOps project, and blocks those problems by design.

**Intended users.** QA and automation engineers, and DevOps engineers who own the CI for a Playwright project in Azure DevOps.

## 2. What the Skill Does

- **Authenticates safely.** It finds and validates the Azure DevOps PAT the suite already stores (the `azure-devops` entry of `mcp.json`, then `AZURE_DEVOPS_PAT` / `AZURE_DEVOPS_PAT_B64`). The token is never printed, requested in chat, or written to files or URLs.
- **Runs a read-only preflight.** It checks the project, repository, branch, agent pool and agents (OS, online status), variable groups and permissions before writing anything.
- **Inspects the repository on your branch.** It reads `package.json`, the lock file, the Node version, every Playwright config, browsers, test modules and required environment variable names.
- **Maps variables to variable groups.** It replaces the local `.env` with one variable group per environment (Testing, Staging, Production), maps secrets explicitly, and hides local env files during the run.
- **Creates the Classic definition(s).** The default is one definition per environment, with Production isolated. Task IDs and inputs are checked against your organization's task catalog.
- **Prepares the execution environment.** The pipeline installs Node (NodeTool), runs `npm ci`, and installs the Playwright browsers the configs need.
- **Supports module selection.** `TestModule` can be `All` or a single module that Playwright has confirmed – a folder, tag or project on the shared config, or a module with its own Playwright config where a project keeps one.
- **Retries failed tests based on the failure rate.** The first run always has retries off. If the failure rate is at or below `FailureRateThreshold`, only the failed tests are rerun, for up to `RetryCount` rounds. The threshold never decides pass or fail.
- **Publishes results and reports, even when tests fail.** It publishes JUnit results to the **Tests** tab (one entry per test, final status) and two artifacts: **`Playwright-Report`** (the HTML report) and **`Playwright-Results`** (raw results).
- **Protects Production.** It scans the exact branch, commit and module for code that writes or deletes data, then classifies the result as Safe, Potentially Unsafe, Unsafe or Unverified. A pipeline gate step blocks unsafe runs, every Production run needs its own explicit confirmation, and each run leaves a `Production-Audit` artifact.
- **Runs one story for skill 5.2.** `/link-qc-5.2-automate-and-run-playwright-tests-lite … --run-on azure` pushes the story's tests to the tester's own branch, queues the team's pipeline for that environment and brings the results back into the normal report. One pipeline per environment, one build at a time, never Production (`references/story-run.md`).
- **Validates with a real run.** With your approval, it queues a small Testing run first and checks the logs, the Tests tab and the artifacts. If API creation is blocked, it gives you manual steps for the Classic editor instead.

## 3. Prerequisites

**Azure DevOps**
- Access to the organization and project, and to the repository that holds the automation.
- Permission to create and edit **Classic build pipelines** and to read **Library** (variable groups).
- An **agent pool** with at least one online agent. It can be Microsoft-hosted or self-hosted (Windows, Linux or macOS). To make a Windows machine a self-hosted agent, run `link-qc-15-setup-azure-devops-self-hosted-agent` on that machine first.
- One variable group per target environment (Testing, Staging, Production – the names are yours), with every variable the tests need. Sensitive values must be stored as **secret** variables.

**Personal Access Token (PAT)**
- The one skill 0 stored: run `set-azure-devops-pat.ps1` / `.sh` from `link-qc-0-setup-qa-project-foundation/scripts/` in your own terminal (it saves `AZURE_DEVOPS_PAT_B64` and `AZURE_DEVOPS_PAT`). Never paste it into the chat.
- Minimum scopes:
  - Project and Team: Read
  - Code: Read (Read & Write only if Claude should push the `ci/` folder; a story run pushes with your normal git sign-in)
  - Build: Read & Execute
  - Variable Groups: Read
  - Agent Pools: Read
  - Test Management: Read

**Automation project**
- A working Playwright project on a named branch, with `package.json`, and ideally a lock file so the pipeline can use `npm ci`.
- **Node.js 18+** on your machine to run the skill's helper scripts. The pipeline's Node version comes from `.nvmrc`, `.node-version` or `engines`; if none is set, you agree on an LTS version with Claude.

**Agent requirements**
- Internet access, so the agent can download Node and the Playwright browsers.
- On self-hosted agents: admin rights on Windows or passwordless sudo on Linux if the configs use `channel: 'chrome'` or need OS dependencies. Otherwise, an agent admin installs these in advance.

## 4. How to Use

In Claude Code, from the repository root, ask for it in plain language or call it by name:

```
/link-qc-16-create-azure-classic-playwright-pipeline
```

Example request:

> Create a classic pipeline for our Playwright automation in project "{PROJECT_NAME}", repo {REPO_NAME}, branch `{branch}`, on the "Azure Pipelines" pool. Default to the Testing environment, all modules, 2 retries, 10% failure threshold.

Claude asks for anything it can't determine, such as the branch, agent pool, environment, module, `RetryCount` or `FailureRateThreshold`. It asks before committing files, creating definitions or queueing runs.

## 5. Expected Outcome

After a successful run you have:

- One or more **Classic build definitions** linked to your branch, agent pool and environment variable groups.
- A `ci/` folder in your repository (next to the Playwright config) with the retry orchestrator, the Production safety scanner and gate, `modules.json` and `env-map.json`. No existing test, config or package file is changed.
- Pipeline runs where you choose the module, retry count and threshold when queueing, see final results in the **Tests** tab, and download the HTML report from **`Playwright-Report`**.
- Production runs that are gated by a safety assessment and an explicit confirmation for each run.
- A final summary covering configuration, variables, retry logic, Production safety, reporting, a validation checklist and run instructions.
