# The answers file — what every worker is given instead of questions (step 6)

One file per group: `run-{n}/group-{name}/ANSWERS.md`, plain `key: value` lines, `#` for comments.
The worker's skill reads it with `--answers {file} --unattended`; a missing key takes that skill's fixed
default, and every applied default comes back on the worker's last line
(`Unattended defaults applied: …`).

**Write it with the script — never by hand.** It refuses a key that is not in the list, and any value
that is or looks like a secret:
```text
node …/run-control.mjs answers --out {group folder}/ANSWERS.md --set key=value [--set …] --write
```

## Keys

| Key | Value | For | Where you take it from |
|---|---|---|---|
| `approval` | `approve` · `unapproved` | 13, 5.2 | `approve` when the document is `APPROVED` or the plan approval covered it; `unapproved` when the tester approved the plan knowing the document was not approved |
| `base_url_E{n}` | the URL (no user name or password in it) | 13, 5.1, 5.2 | TEST-DATA §0 / the learning file / the plan |
| `env_class` | `test` · `staging` · `production` | 13, 5.1, 5.2 | the tester's answer in the plan. Not known → leave it out: the worker then treats it as Production (no data change) |
| `env_notes` | free text, no secret | 13 | the plan |
| `username_A{n}` | the username | 13, 5.1 | TEST-DATA §1 |
| `login_A{n}` | `secrets {USER name} {PASSWORD name}` · `attended` | 13, 5.1 | the readiness look. `attended` cannot run unattended: that account's cases come back `NOT_RUN` |
| `credential_vars_A{n}` | `{USER variable} {PASSWORD variable}` — names in the automation root's `.env` | 5.2 | the readiness look |
| `data_changes` | `yes` · `no` | 13, 5.1 | **always `yes` on test and staging** — not a question for the tester; never `yes` on Production |
| `data_changes_tcs` | TC list | 5.2 (staging) | always: every TC of the group that changes data, and a `read-only` TC whose precondition needs a record — its test creates it |
| `implementation_status` | `implemented` · `partly` · `not implemented` · `not sure` | 13, 5.1 | skill 10's report |
| `data_D{n}` | `READY — {identity}` · `MISSING` · `NOT CREATABLE — {evidence}` | 13, 5.1 | lane C / the readiness look |
| `report_folder` | `{group folder}/report` | 13, 5.2 | always — each group writes into its own folder |
| `session_tag` | `g{name}`, at most 16 letters / digits / `-` | 13, 5.1, 5.2 | always — two groups never share a browser session name |
| `learning_notes` | `{group folder}/LEARNING-NOTES.md` | 13, 5.1, 5.2 | always — workers never write the learning file |
| `recheck_failures` | `yes` · `no` | 13 | `yes` — in the trial a re-check by the worker that found the failure cost about 3,700 tokens per test case, one separate re-check group about 53,700 (four test cases each) |
| `authorize_revision` | `yes` · `no` | 5.1 | `yes` — 5.1 patches the SLICE, never the tester's document |

## Rules

- **After 5.1 patched a slice**, its `Status:` is `PENDING HUMAN REVIEW`. The 5.2 worker of the same
  group gets `approval: approve` when the source document was approved (the patch changed wording, not
  the approval), else `unapproved`.
- Only the accounts, data items and environment rows the group's test cases name go into its file.
- A secret NAME is a variable name in capitals (`A1_USER`). Anything else under a login key is refused.
- The plan lists, before approval, every key that will be left to its default and what that default
  costs (for example "`login_A2` not given → A2's 4 test cases will not run").
