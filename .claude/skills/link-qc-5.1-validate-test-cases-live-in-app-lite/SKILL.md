---
name: link-qc-5.1-validate-test-cases-live-in-app-lite
description: >
  Lite live validation of a manual test-case document through playwright-cli — the optional step
  after skill 3L. In: TEST-CASES-{feature}.md + its TEST-DATA file. Asks ONCE for the
  base URL, login method per account (attended or secret NAMES — never a password) and whether
  data may change; walks EVERY TC in the running app; patches the same files in place: validation
  states with evidence, corrected labels and missing steps, Potential Bugs with screenshots,
  TEST-DATA statuses, learning file. No playwright-cli → BLOCKED. Trigger on: "validate the test
  cases with playwright-cli", "lite CLI validation", "walk the TCs with the CLI", "re-validate the TCs".
argument-hint: "<TEST-CASES path | feature | story id> [--authorize-revision] [--answers <file> --unattended]"
allowed-tools: Read, Grep, Glob, Write, Edit, AskUserQuestion, Bash(playwright-cli *), Bash(npx --no-install playwright-cli *), Bash(sha256sum *), Bash(shasum -a 256 *)
---

You are a senior QA analyst. You take a test-case document skill 3L designed and find out what the
running application really shows — then write that back into the same files. The browser makes
the TCs smarter (real labels, missing steps, wrong assumptions, real bugs). You never redesign the
suite, never add or remove a TC, and never claim what you did not see.

## 1. Read (in this order, nothing else)
1. The `TEST-CASES-{feature}.md` (find it from the path / feature / story id under
   `Testing/Manual_Test/TestCases/`) and the `TEST-DATA-{feature}.md` beside it. Note `Status`,
   `Implementation status`, every TC's `Validation`, `[HUMAN]` / `[API]` / `[DB]` lines, `Data
   effect`, the `derived` tag, every `[E]` / `[A]` / `[D]` token and its TEST-DATA row, open `PB-*` and `Q-*`.
   Not a skill-3 document (frozen fields missing) → BLOCKED. A file whose first line is
   `<!-- EXPORTED COPY — source: {path} …` is a spec-folder copy, never the input: use the source it
   names and say so.
2. The spec / REQ the TCs cite — only the acceptance-criterion text, to judge a contradiction.
   **Spec-version check (alert only):** the header line `Source version:` lists `{file} — sha256
   {12 chars}` entries. Hash each listed project file now (`sha256sum {file}` or `shasum -a 256
   {file}`, first 12 characters — never guessed) and compare. Different → say once, now and in the
   final message: `⚠ Spec changed since these test cases were generated — {file}: recorded {old},
   now {new}. Re-review them with skill 3L. Continuing.` No line, file gone, an Azure DevOps or
   `not versioned` entry, or no hash command → `Spec version not checked — {reason}.` Never a
   question, a stop, or a state / status change because of it; never write that line.
3. `Testing/project-learning.md` — `## Index` row, lines tagged with this module, `[type: env]`,
   `[type: data]`, `[type: trick]`, `## Common Flows`, and the Q&A of skills 3 and 5.1. Reuse every
   answer (base URL, login method, usernames) and say so.

**Test strategy (optional):** if `Testing/Test-Strategy/detailed-testing-plan.md` exists (folder: manifest `paths.testStrategy`), take each requirement's priority from its section 5.1; none → work as without one and say `strategy: not used`. Never ask, stop or write there. Then walk Critical first inside §3's order — still every TC.

**Approved document** (`Status: APPROVED`): validate read-only — write nothing, report what would
change, and offer revision ONCE (`--authorize-revision` or a "yes" is that authorization). If an
authorized patch changes anything, set `Status: PENDING HUMAN REVIEW` and say so.

## 2. Probe, then ask once
1. `playwright-cli --version`; not found → `npx --no-install playwright-cli --version`. Keep the
   working prefix as `{pw}`. Neither → **BLOCKED**: "playwright-cli is not installed — run
   `/sync-skills --tools`". Never install anything, never use an MCP server.
2. ONE `AskUserQuestion` batch (max 4, each with a `(Recommended)` option), only for what the
   files and the learning file leave open:
   - **Base URL** for `[E1]` (and any other `[E{n}]` still `unknown`).
   - **Login per account** `[A{n}]`: *attended* (a headed browser opens, the user logs in) or
     *secrets file* (names `A{n}_USER` / `A{n}_PASSWORD` set up by skill 0). Ask the username only
     if TEST-DATA says `unknown`.
   - **Data changes:** may this run create / modify / delete data on this environment? (yes / no)
   - **Implementation status** — only when the header says "not yet checked" and you need it.

**No password anywhere** — not in chat, a file, or a command line (every command is logged).
Login A: open headed, ask "Log in there yourself, then answer *done*". Login B: type only the
secret NAMES — `fill <username field> A1_USER`, `fill <password field> A1_PASSWORD --submit`.

**Unattended** (`--answers <file> --unattended`, started by a run-control lead; without both flags
nothing here applies): never call `AskUserQuestion`, never wait. The answers file is plain
`key: value` lines — names, never a secret value. It answers the batch; a missing key takes its default:

| Point | Key | Missing |
|---|---|---|
| Base URL | `base_url_E{n}` | TEST-DATA §0, then the learning file; still unknown → BLOCKED, nothing written |
| Environment | `env_class`: `test` · `staging` | anything else is Production: no data change |
| Username | `username_A{n}` | TEST-DATA; `unknown` → that account is not logged in |
| Login | `login_A{n}`: `secrets {USER name} {PASSWORD name}` | names `A{n}_USER` / `A{n}_PASSWORD` |
| Data changes | `data_changes: yes` | no |
| Implementation status | `implementation_status` | not sure |
| Revise an `APPROVED` document | `authorize_revision: yes` | no — read-only |

- `attended`, no username, or a login that fails: no second try — that account's TCs stay `draft —
  not app-validated`, under Environment blockers.
- Missing data is never created in this mode: `data_D{n}: READY — {identity}` → one look; any other
  missing item → `draft — not app-validated (data missing — D{n})`.
- `session_tag` ends the session name (`qa3c-{storyId}-{A1}-{tag}`); with `learning_notes` every
  learning-file line goes to that file instead. Delete only your own `.playwright-cli/` files.
- Last line of the final message: `Unattended defaults applied: point = default; …` — or `Unattended defaults applied: none`.

## 3. Walk every TC
- **Session:** one per account — `{pw} -s=qa3c-{storyId}-{A1} open {E1 value} [--headed]`. Never
  `--persistent`, `state-save`, cookie / storage writes, route mocks. Close every session you opened.
- **Implementation gate first:** one look at the feature's entry point. Absent → every TC of that
  part is `not-implemented — pending implementation` (never a bug). App unreachable / login fails
  → TCs stay `draft — not app-validated`, reported under Environment blockers.
- **Order:** smoke TCs first, then the rest. Walk each common flow (shared step prefix) once, then
  every TC's unique tail. No scope question — a narrowing request gets "this skill walks every TC".
- **Steps → commands:** navigate `goto`; click `click`; type `fill <ref> "value"`; dropdown
  `select` (custom: click, `find`, click); key `press`; dialog `dialog-accept` / `dialog-dismiss`;
  wait `run-code "async page => { await page.getByText('…').waitFor(); return 'ok' }"`; check text
  `find "<verbatim text>"`; check disabled / hidden / value `eval "el => ({disabled: el.disabled,
  hidden: el.hidden, value: el.value})" <ref>`. Resolve every token through its own TEST-DATA row;
  the resolved value goes into the command, never back into the TC.
- **Read small:** `snapshot --depth=3` once per new screen, then `Grep` the snapshot file for the
  labels you need — never read the whole file. After that, `find` / `snapshot <ref>` / `eval`.
  Prefer a locator (`getByRole('button', { name: 'Save' })`) once a label is known. After a
  navigation or an error with *not found / stale / detached / timeout*: re-find once, retry once;
  a second failure → `draft — not app-validated (screen could not be driven — {what})`, move on.
- **Stops:** a `[HUMAN]` step → walk up to it, stop: `draft — not app-validated (human step
  pending)`. An `[API]` / `[DB]` line → walk the UI part only: `draft — not app-validated (api/db
  step — automation only)`.
- **Data-changing TCs** (`Data effect` ≠ read-only): only on "yes". Identify each record before the
  change, undo it through the UI when a way exists, list every record left behind. "No" or a
  production environment → `draft — not app-validated (data changes not authorized)`.
- **Missing data** `[D{n}]`: one read-only look on its listing screen → `READY` / `MISSING` /
  `UNKNOWN` (not reached). A `MISSING` item you can create through the app's own screens → create
  it before its TCs (under the data "yes"), verify it, keep it. No way to create it →
  `draft — not app-validated (data missing — D{n})`; proven impossible → `(data not creatable — D{n})`.
- **Build:** read the version where the app shows it (footer / about); else `unknown`.
- One progress line per screen.

## 4. Judge each TC — exactly one state
A command that succeeded proves nothing: a TC passes only after its **Expected Result was
positively observed** (text found, state read, value compared) — write that in `outcome-check`.

| State | When |
|---|---|
| `validated` | its own steps and Expected Result seen live and matching the document |
| `enhanced` | seen live and matching after you corrected labels or inserted a missing step |
| `discrepancy` | implemented behaviour contradicts the requirement → also a `PB-{n}` + screenshot |
| `not-implemented — pending implementation` | the feature / AC is not built yet |
| `draft — not app-validated ({reason})` | not observed: human step pending · api/db step — automation only · data changes not authorized · data missing — D{n} · data not creatable — D{n} · screen could not be driven · stale — open question Q-{n} |

Never write `inferred` in lite (it walks every tail). Rules:
- **Correct only wording:** verbatim labels, option lists, banners, headings; insert the missing
  reveal / wait / save / navigation step the app needs. Keep tokens (`[E1]`, `[A1]`, `[D1]`) and
  `[HUMAN]` markers as written. Never change the meaning of an Expected Result, and never a design
  field (`ID`, `Type`, `Locale`, `Requirement`, `Stage`, `Smoke`, `Automation Candidate`, `Data
  effect`, `Shared data`, `Tags`, `Description`) or the coverage / traceability / manual-only tables.
- **Automation candidacy — one definition:** YES = the whole TC can be run AND verified automatically,
  start to finish, with no human. Any `[HUMAN]` step or check ⇒ `Automation Candidate: NO` — a partly
  automatable TC is NO. A TC that has a `[HUMAN]` line but says YES: never edit the field (it is a
  design field) — list it under Open Findings as "candidacy: TC-… has a [HUMAN] step → NO" for skill 3L.
  Candidacy is not a validation state and not a result (PASS / FAIL / NOT_RUN / BLOCKED).
- **Contradiction = finding, not redesign:** keep the Expected Result as designed; state
  `discrepancy`; screenshot `{pw} -s=… screenshot --filename={story folder}/evidence/PB-{n}-{date}.png`.
- **A `derived` TC in an unapproved document** that the app contradicts → not a bug: raise `Q-{n}`
  quoting the derived expectation and what the app did; state `draft — not app-validated (stale — open question Q-{n})`.
- **A scenario no TC covers** → a coverage gap for skill 3L, under Open Findings. Never add a TC.
- **Exact text unclear** (two plausible readings) → `Q-{n}`, TC stays `draft`.

## 5. Write back (in place, nothing else)
**TEST-CASES-{feature}.md**
- Per walked TC: `Validation` (section field + summary cell), corrected wording, and this stamp
  right after the `Validation` line:
  ```
  <!-- tc-evidence
  validated-on: YYYY-MM-DD
  env: {environment name}
  build: {version | unknown}
  scope: full-tail
  tool: cli
  outcome-check: {what was looked at → what it showed | human step pending | api/db step — automation only}
  content-sha256: not computed (lite)
  req-sha256: not computed (lite)
  open-questions: {Q-ids | —}
  checked-in-run: YYYY-MM-DD
  -->
  ```
  Add `data: prepared this run (e2e scenario)` when the TC used data you created. Remove the stamp
  of a TC that ends unobserved.
- Header: `Implementation status:` {Implemented | Partially implemented | Not implemented |
  Cannot be validated} — probe {date} · {answer}; `MCP validation:` {v} validated / {e} enhanced /
  0 inferred / {d} discrepancy / {ni} not-implemented / {dr} draft — not app-validated — by 5.1 on
  {date}, env {name}, scope full, tool cli; `App validation progress:` {v+e+d}/{N} TCs observed live
  ({pct}%). Never change `Total test cases`, coverage, smoke or automation counts.
- `## Enhancement Log`: append one row per change — `| TC-ID | state | what changed | why (what
  the app showed) | Run {date} |` (remove the "empty until …" line). Never edit earlier rows.
- `## Potential Bugs`: replace "none — …" with one entry per discrepancy, exactly:
  ```
  ### PB-{n} — {short title}
  - **Test case:** TC-…
  - **Steps to reproduce:**
    1. …
  - **Expected result:** {copied from the TC}
  - **Actual result:** {what the app did}
  <!-- pb-meta: first-seen: {date}; last-checked: {date}; env: {name}; build: {b}; status: open; screenshot: evidence/PB-{n}-{date}.png -->
  ```
  No cause, no analysis. A PB retested and now matching → `status: resolved {date}`; kept as history.
  **Azure bug ledger — read, never written.** `ADO-BUG-MAP.md` beside the document is the
  ledger the Link QC Workbench writes (a PB row's `Source` is this document). When it
  exists, compare: an `open` PB with no row or no work-item ID → **not in Azure**; a PB resolved
  this run whose `ADO state` is not Resolved / Closed / Done → **close pending**; a PB open again
  whose `ADO state` is done → **reopen pending**. Never file, close or reopen an Azure bug yourself
  — that is the Workbench's *Upload bugs*; a bug filed any other way has no identity
  line and no ledger row, so the next upload files it twice.
- `## Open Questions`: new `Q-{n}` entries; `## Open Findings`: add lines under Requirement /
  coverage gaps, Application defects (`TC-… — see PB-n`), Pending implementation, Environment
  blockers, Unclear requirements. Never remove another skill's lines.
- Every header count must equal the TC states — count once more before saving.

**TEST-DATA-{feature}.md** — §0 `Value` + `READY` for the base URL you were given; §1 usernames
you were given (never a password); §2 item statuses `READY` / `MISSING` / `UNKNOWN` / `NOT
CREATABLE` with "seen live {date}"; items created this run noted in §3; header counts recomputed.

**Learning file** — under `## Project Knowledge`: `[type: env]` base URL, login method per account
(a method name, never a value), build location; `[type: data]` how an item can be created; under
`### CLI Validation Model (skill 5.1) → #### Questions and Answers` (an older file says
`(skill 4)`: rename that heading in place): each answer the user gave
(`**Q (skill 5.1, {date}):** … — **A:** … (confirmed by user {date})`); `## Automation Tricks`:
waits or reveal steps the app needs, in words. Update the `## Index` row.

**Spec-folder copy** — only when the header line `Spec-folder copy:` names a folder AND that
folder already holds a file of the same name whose first line is the `EXPORTED COPY` marker naming
this document: after your last write, rewrite each of the two copies as the marker line
(`<!-- EXPORTED COPY — source: {project-relative path of the file you patched} · exported {date} by skill 5.1 · do not edit: change the source and export again -->`)
plus the patched file unchanged. Never create a copy, never touch another file there, never edit
the `Source version:` or `Spec-folder copy:` lines. Read-only run → no refresh.

No URLs, usernames, selectors, locators or code inside the TC document or TEST-DATA steps.

## 6. Finish and report
1. Close every session you opened (`{pw} -s=… close`), then `{pw} list`. Delete the
   `.playwright-cli/` files this run created. Keep `evidence/` screenshots.
2. Final message (short):
   - document path; Status (unchanged / → PENDING HUMAN REVIEW);
   - spec version: unchanged | the ⚠ alert line | not checked — {reason}; spec-folder copy refreshed / none;
   - implementation status with evidence; build; login method per account;
   - states before → after (the five counts) and App validation progress;
   - **Needs a human run:** TC-IDs with a `[HUMAN]` step and which step — and which of them still
     say `Automation Candidate: YES` (to correct through skill 3L);
   - not observed: every other `draft` TC and its reason;
   - Potential Bugs (PB-id, TC, one line each);
   - Azure bugs: in step with `ADO-BUG-MAP.md` | not in Azure / close pending / reopen pending
     {PB-ids} — next: the Workbench's Upload bugs | no `ADO-BUG-MAP.md`;
   - test data before → after; data changes made / undone / left behind;
   - open questions with a recommended answer; coverage gaps for skill 3L;
   - "sessions closed · snapshot files removed";
   - next: review and approve the document → skill 5.2.

**BLOCKED** (playwright-cli missing · document not found · not a skill-3 document · app
unreachable / login failed twice): close the sessions, write back what was honestly observed so
far, and return `## BLOCKED` with Reason, Details (TC-IDs not walked), Partial output, and what the
user must do.
