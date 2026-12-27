# Playwright CI scripts (Azure DevOps Classic pipeline)

Added by the `link-qc-16-create-azure-classic-playwright-pipeline` skill. No existing test, config or package file is modified.
Every command runs from the folder that holds `package.json` (the pipeline task's working directory).

| File | Purpose |
|---|---|
| `run-playwright-ci.mjs` | Initial run (retries 0) → failure rate → threshold decision → reruns only failed tests up to RetryCount → `junit-final.xml` (one entry per test, final status) + HTML report folder + `summary.json`. Runs `All` module by module when `modules.json` says `"all": { "modules": [...] }`. With the pipeline variable `QC_STORY_SPECS` set it runs one story instead (smoke → gate → positive → negative, no retries, never Production). |
| `production-safety-scan.mjs` | Static risk scan of the selected module(s) and everything they import. Run locally before approving Production work. |
| `production-gate.mjs` | Pipeline step. Blocks Production unless: manual queue, scan allows it, and `ProductionConfirmation` = `AUTHORIZE PRODUCTION <TestModule> <branch>`. Writes an audit record. |
| `modules.json` | `TestModule` → config + Playwright filters (paths / projects / grep / workers). |
| `env-map.json` | Variable names the tests need, secret flags, per-environment source names, non-secret constants. Names only. |
| `production-safety-approvals.json` | Hash-bound approvals for *potentially unsafe* tests (reviewed via pull request). |

Local dry run (after `npm ci`; values come from your shell, never from the .env files, which are hidden for the run):

```bash
node <ci>/run-playwright-ci.mjs --environment Testing --module <module> --retries 2 --threshold 10 \
  --modules <ci>/modules.json --env-map <ci>/env-map.json \
  --results-dir ./ci-out/results --report-dir ./ci-out/report --hide-dotenv "Testing/.env,Testing/.env.local"
node <ci>/production-safety-scan.mjs --modules <ci>/modules.json --module <module> --approvals <ci>/production-safety-approvals.json
```

Exit codes: `0` all final tests passed · `1` final test failures · `2` configuration/infrastructure error · `3` production gate blocked (`production-gate.mjs`), or the application did not answer from the agent (a story run).
The failure-rate threshold only decides whether reruns happen; it never changes the exit code.
