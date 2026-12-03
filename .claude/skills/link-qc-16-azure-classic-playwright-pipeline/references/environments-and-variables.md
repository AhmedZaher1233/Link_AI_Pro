# Environment variables and variable groups

Goal: every value the tests read comes from Azure DevOps for the selected environment only. The repository `.env` is never the source in the pipeline.

## 1. Build the required-variable list

From `inspect-repo.mjs` output:
- `dotenvFiles[].variables` – names declared in `Testing/.env` (values are never read out).
- `envUsage` – every `process.env.X` in config, tests, fixtures, helpers.
- `envUsedButNotInDotenv` – used but undeclared (often optional flags or CI vars – check each).
- `runnerEnv` – undeclared `PW_*` names: run-time switches the project's own runner sets per command. Never variable-group variables; only the ones `references/suite-automation.md` lists go into `constants`.
- `envReadViaLiteral` – declared names read through a custom reader (`read('NAME')`, `pick('NAME')`) instead of `process.env.NAME`. These ARE used.
- `envInDotenvButUnused` – declared and never referenced literally. Names can still be built dynamically (`${prefix}_PASSWORD`), so grep the prefix before calling one unused; ask whether still needed; don't map blindly.
- `customEnvReaders` – hand-written `.env` readers. `processEnvWins: true` (`process.env[k] ?? fileEnv[k]`) means pipeline variables reach the tests. `false` means the code reads the file directly: with the file hidden it gets empty strings, so those configs/specs cannot run in the pipeline until they use the shared reader – exclude them from `modules.json` and tell the user.
- `alternateEnvFiles` – other env files selected by `ENV_FILE ??= '…'` in configs. Hide them too, and map their keys like any other.

Then open the files that use each variable to confirm it is really required, how it is used (baseURL, credentials, API keys), and whether a default exists (`process.env.X ?? 'fallback'` → `required: false`).

Sensitive: anything matching password/secret/token/key/credential/connection string/cookie/certificate, plus anything the user calls sensitive. Treat usernames of real accounts as sensitive if the user says so.

## 2. Compare against the variable groups

`check-permissions.mjs --groups "<group per environment>"` lists each group's variable **names** and `isSecret`. Build a matrix (columns = the project's own group names):

| Required name | Testing | Staging | Production | Secret? | Notes |
|---|---|---|---|---|---|
| BASE_URL | ✓ | ✓ | ✓ | no | |
| APP_PASSWORD | ✓ (secret) | ✓ (secret) | ✗ | yes | missing in Production |

Show the matrix to the user. For gaps: ask them to add the variable to the group themselves, or – only with explicit approval – add it via `PUT /<project>/_apis/distributedtask/variablegroups/{id}` (read the group first and send every existing variable back unchanged; secret values cannot be read back, so modifying a group that contains secrets through the API risks blanking them – prefer the user adding variables in the UI). Never overwrite existing values. Never create duplicate groups when the existing ones fit.

A secret stored as a non-secret group variable should be flagged; recommend the user lock it in the UI.

## 3. Write `ci/env-map.json`

Keys are the names the tests expect; `source` maps to the group variable name per environment only when they differ (prefixes, different casing conventions). See `assets/ci/env-map.example.json`.

The orchestrator:
- looks each source up in the task environment (exact name, then the Azure DevOps upper-case form where `.` and `-` become `_`);
- fails fast with the list of missing **names** before any test starts;
- passes values only to the Playwright child process;
- never writes values to stdout; Azure DevOps masks secret variable values in logs, which is why every sensitive name must be a *secret* variable (flag any that are not).

## 4. How values reach Node.js in a Classic pipeline

- Non-secret variables (pipeline or group) are exported automatically as environment variables, upper-cased.
- **Secret variables are not exported automatically.** Each one must be mapped in the run task's *Environment Variables* section (`APP_PASSWORD = $(APP_PASSWORD)`). `build-definition.mjs` generates these mappings from `env-map.json`.
- Precedence: a pipeline variable with the same name as a linked group variable overrides the group. Therefore don't define pipeline variables that duplicate group names. Queue-time overrides (`allowOverride`) are only enabled for Environment (single mode), TestModule, RetryCount, FailureRateThreshold and ProductionConfirmation.
- Never put values into scripts, task inputs, `env-map.json`, or the repository.

## 5. The local `.env`

- `dotenv.config()` does not override variables that already exist, so Azure DevOps values normally win – but any name missing in Azure DevOps would silently fall back to the committed file, and `override: true` would make the file win outright.
- The run step passes `--hide-dotenv "<file1>,<file2>,…"` (from `dotenvPaths`): every listed file is renamed inside the agent's working copy for the duration of the run (restored afterwards, never committed). Combined with the missing-variable check, the tests can only see Azure DevOps values. This matters most for a **committed** `.env`: without hiding, any name missing from the Production group would silently fall back to Testing credentials from the file.
- Non-secret run switches the suite needs in CI (e.g. `PW_HEADLESS=1`) go in `env-map.json` `constants` – never credentials.
- Group variable names are case-sensitive for the tests on Linux agents (`App_admin_username` ≠ `APP_ADMIN_USERNAME`). Azure DevOps exports non-secret names upper-cased; the orchestrator looks up both forms and passes the value under the exact name the code reads.
- If `.env` is tracked by git, tell the user and recommend removing secrets from source control and rotating them. Do not open it to read values.
