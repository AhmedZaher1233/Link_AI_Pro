# Unattended mode — `--answers <file>` and `--unattended` — load FIRST when either flag is given

A run-control lead (skill 4) starts this skill for one group of test cases after the tester approved
the run plan and left the machine. With `--unattended` this page replaces **every ask and every wait**
of the skill — invariant 1's approval question, the combined ask (`intake.md` §3), the login asks
(`browser-cli.md` §3), the consent and keep / clean-up asks (`test-data-preparation.md`), an open
question (`open-questions.md`) and the BLOCKED asks. **Without the flags nothing on this page applies**
and the skill behaves exactly as the other pages say. Every other rule stays: every TC of the document
it receives, in full, separately; the outcome rule; the report contract; no password anywhere.

## 1. The two inputs

- **`--answers <file>`** — a plain text file the lead writes from the approved plan: one `key: value`
  per line, `#` starts a comment. **Names only — never a password, a token or any secret value.** A
  line that holds one is ignored and named in the final message.
- **`--unattended`** — never call `AskUserQuestion`, never ask in chat, never wait for a person. Each
  point takes its value from the answers file; a key that is absent takes the default of §2; a point
  that has no safe default (§4) costs only its own test cases.

`--unattended` alone → every point takes its default. `--answers` alone → the file answers what it
holds and anything still open is asked as usual.

## 2. Points, keys and defaults

| Point the skill asks today | Key | Value | Key absent |
|---|---|---|---|
| Document not `APPROVED` (invariant 1) | `approval` | `approve` (A) · `unapproved` (B) | B — run without approval; the document is not touched. Never C, never a BLOCKED for it |
| Base URL — each `[E{n}]` row | `base_url_E{n}` | the URL | the row's own `Value` in `TEST-DATA` §0, then the learning file's `[type: env]` line; still unknown → **BLOCKED** before anything is written: `base URL unknown for E{n}` |
| Environment class | `env_class` | `test` · `staging` · `production` | any value but `test` / `staging`, and no key at all, is treated as **Production**: no data change, no preparation |
| Environment notes | `env_notes` | one line | `none` |
| Username of `[A{n}]` | `username_A{n}` | the username | `TEST-DATA` §1; still `unknown` → that account's TCs are `NOT_RUN`, reason `not started: no username for A{n}` |
| Login method of `[A{n}]` | `login_A{n}` | `secrets {USER name} {PASSWORD name}` · `attended` | the secrets file with `A{n}_USER` / `A{n}_PASSWORD` |
| Data changes | `data_changes` | `yes` · `no` | `no` |
| Implementation status | `implementation_status` | implemented · partially · not implemented | `not sure` — the live look decides |
| A data item the lead prepared | `data_D{n}` | `READY — {identity and system-set values}` | the item is looked at once like any other (§3) |
| Where the report set goes | `report_folder` | a project-relative folder | the story's usual folders (`intake.md` §1); for a slice kept outside the manual test-cases folder the story is the nearest `US-{id}-{name}` folder above it |
| Browser session names | `session_tag` | a short word | no tag |
| Where the learning lines go | `learning_notes` | a project-relative file | the learning file, as usual |
| Re-check of a failure | `recheck_failures` | `yes` · `no` | `no` |

## 3. What changes in the run

- **Approval.** `approve` rewrites the `Status:` line of the document this run received — the lead
  hands over its own slice, never the tester's document. `unapproved` and the default are recorded as
  invariant 1 B says.
- **Report folder.** With `report_folder`: `{results_root}` is that folder, `{screenshots_root}` is
  `{report_folder}/screenshots/`, `{logs_root}` is `{report_folder}/automation-logs/`, and the run file
  says `"results_root": "."` with every path relative to that folder. Phase `N` and `BUG-{n}` are
  counted inside that folder only — the lead renumbers when it merges the groups into the story's report.
- **Sessions.** The session name is `qa5b-{storyId}-{accountId}-{session_tag}`; the hold is taken on
  that same name. Never touch a session, a hold or a `.playwright-cli/` file another worker owns.
- **Login.** `attended` cannot be done with nobody there, and a secrets login that fails (name not in
  the file, substitution not supported, credentials rejected) is **not asked about again** and is not
  replaced by an attended login: every TC of that account not yet executed is `NOT_RUN`, reason
  `not started: attended login needs a person` or `not started: login failed for A{n} — {what the page
  showed}`. The other accounts go on. No account could log in → the failure rule
  (`execution-rules.md` §6) without its question.
- **Test data is never prepared in this mode** — the lead prepares it once, before the groups start.
  Steps 6 and 6b shrink to one read-only look per `[D{n}]` item: seen as the TC needs it → `READY`
  (with `data_D{n}`, compare it with the identity the lead gave). Anything else → its TCs are `SKIP`,
  readiness decision `skip — QC declined`, reason `not prepared by the run plan`. No discovery, no
  seed, no consent ask, and no keep / clean-up question: nothing was prepared here. A record a
  data-changing TC changed is still reverted where the application offers a way, and listed when not.
- **Open questions.** A `Q-{n}` is written into the phase as usual and never asked; its TC is
  `INCOMPLETE` with the question as its reason.
- **A refused command.** The permission layer refuses a command → not repeated, not worked around:
  the TCs that need it are `NOT_RUN`, reason `not started: command not permitted — {command form}`.
- **BLOCKED cases.** More than one document matches, or `report_folder` holds a report in another
  shape → BLOCKED as usual, without the request to the user; the lead reads the reason.
- **Learning file.** With `learning_notes` every line `learning-file.md` would write goes into that
  file, under the heading it belongs to; the learning file is read and never written. Nothing a
  person did not confirm is written as an answer.
- **Re-check of a failure** (`recheck_failures: yes`). After the last stage and before the reconcile,
  each `FAIL` whose TC is `Data effect: read-only`, or `creates` (its own steps make the record again —
  one more record in the data-changes count), or whose record is still in the state the TC needs, is
  executed once more, alone. **The status never changes — it stays `FAIL`.** Write `re-check:
  reproduced` or `re-check: not reproduced — intermittent (failed 1 of 2)` in the bug's `History`, one
  `### Deviations` bullet and the progress log, and keep its image as `recheck-1.png` beside the
  attempt's. Data already consumed → `re-check: not done — data consumed`. It is not an attempt in
  the run file and no stage is run again.
- **The smoke gate** is this group's own, as always; stopping the whole run is the lead's decision.

## 4. Never defaulted — these cost only their own test cases

- "Is this Production?" — unknown is Production (§2).
- The *done* after an attended login — no person, no login (§3).
- A data change or a preparation on Production — never, whatever the answers file says.

## 5. Return

The report set is written as always. Add one `### Deviations` bullet: `Unattended run — answers file
{path}; defaults applied: {list | none}`. The structured return is short — the report path, the counts
per status, the bug ids, then the one-line items the skill requires in every final message (data changes,
machine capacity, spec version, strategy) — and its last line is exactly:

`Unattended defaults applied: point = default; …` — or `Unattended defaults applied: none`

Never a log, a file's content or a secret name's value.
