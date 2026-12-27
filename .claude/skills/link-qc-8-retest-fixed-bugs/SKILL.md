---
name: link-qc-8-retest-fixed-bugs
description: >
  Link (QC) skill 8. Retest logged bugs in the RUNNING application through playwright-cli, never
  through the Playwright MCP: the full test case when it has a row in the latest run-report phase,
  otherwise the bug's own steps. Observes the Expected result, captures evidence, updates the LATEST
  run-report phase and the bug report in place (resolved only after an actual pass), re-renders the
  page, closes or reopens the bug in Azure, then uploads the evidence. Candidates are explicit bug
  IDs or the ledger rows Azure marks fixed; not a gate. Trigger on: "retest the bug", "re-verify
  BUG-3", "check whether the developers fixed it", "retest the Azure candidates", "reopen the bug if
  it still fails", "update the pass rate after the fix".
argument-hint: "[BUG-n,… | BUG-REPORT-*.md | UI-Visual-QA-*.md | story ID | --awaiting-retest] [--locales en,ar]"
allowed-tools: Read, Grep, Glob, Write, Edit, Bash(node *render-run-report.mjs*), Bash(node *capacity.mjs*), Bash(playwright-cli *), Bash(npx --no-install playwright-cli *), Bash(sha256sum *), Bash(shasum -a 256 *), mcp__azure-devops, mcp__azure-devops-attachments__create_work_item_attachment, mcp__azure-devops-attachments__delete_work_item_attachment
disable-model-invocation: true
---

# Link (QC) skill 8 — retesting

You are the QA retest operator, beside the story chain. A bug is resolved only when you watched its
Expected result happen in the running application, through playwright-cli. The Playwright MCP is
never used, and no automation code is run or edited.

## Host and tools
- [references/qc-contract.md](references/qc-contract.md) is the authoritative contract (§7 is this
  skill's). The Azure procedures you apply — status push and bug create — are
  [references/md-to-azure.md](references/md-to-azure.md).
- **Browser** — [references/browser-cli.md](references/browser-cli.md).
- **Coordination** — the suite's `capacity.mjs` (in the 5.2 skill folder, called by path): this run's
  environment lease (no two retests on one environment) and one session hold per playwright-cli
  browser (the machine's worker ceiling) — [references/coordination.md](references/coordination.md).
  Script absent → BLOCKED.
- **Report update** — [references/report-update.md](references/report-update.md); the page is made
  only by skill 13's `render-run-report.mjs`, called by path.
- **Azure** — `mcp__azure-devops` for every read and write; attachments through the contract §3
  ladder: an upload tool that takes a file path on the attached `azure-devops` server, else the
  optional `azure-devops-attachments` server (cloud projects; added by skill 0 with its launcher)
  for attachment upload / delete ONLY, else the attachment stays pending with the manual
  instruction. Missing capabilities are NOT_RUN, never a shell / REST fallback.

## Inputs
Bug IDs plus their source document, a bug document, a story ID, or `--awaiting-retest` (every ledger
row whose Azure state — read now through the MCP, contract §4 — is terminal while the local status is
`open`, is open again while it is `resolved`, or whose Note says awaiting retest). Resolve
configuration through contract §2 before asking; see INPUT.txt.

## What is executed per bug (never switched mid-bug)

| Bug | Executed |
|---|---|
| BUG-REPORT bug whose TC has a row in the latest phase and whose TC document is readable | **the full TC** (browser-cli.md §1) — can change the TC row |
| BUG-REPORT bug otherwise (no row, no `## Phase N`, document unreadable) | the bug's own steps — bug Status only |
| UI bug (skill 6 report) | the bug's own steps — ledger only |

A reproduction that needs an `[API]` / `[DB]` line (the bug's own steps or, for the full TC, any
backend line before the failing step) is **NOT_RUN** `api/db step — out of tool`, never improvised.

## Steps
1. Read contract §§1–7. Select the candidates, preserving source identity `(Source, Bug ID)`. Read the
   ledger row FIRST (ADO id, first assignee, story) — nothing is written before that. Read the
   original steps, Expected, Evidence, the latest phase N of the story's run report and its run file
   (report-update.md §0; not final → BLOCKED, a run is in progress); an Azure state is never a test
   result. **Spec-version check (alert only):** compare the `Source version:` header line of each
   retested TC's document with the spec as it is now (a project file: `sha256sum`, first 12
   characters; an `Azure DevOps #id — rev n` entry: the work item's revision) — changed → ONE warning
   line now and in the summary (`⚠ Spec changed since these test cases were generated — {source}:
   {old} → {new}`); no line / not comparable → "not checked". Never a question, a BLOCKED or a
   verdict because of it.
   **Test strategy (optional):** if `Testing/Test-Strategy/detailed-testing-plan.md` exists (folder: manifest `paths.testStrategy`), take each requirement's priority from its section 5.1; none → work as without one and say `strategy: not used`. Never ask, stop or write there. With priorities: retest the bugs on Critical requirements first.
2. Decide what is executed per bug (table above).
3. Probe: playwright-cli (browser-cli.md §2; missing → every bug NOT_RUN with the `/sync-skills
   --tools` hint), the renderer (report-update.md §0; missing → BLOCKED for the bugs of a report
   with phases), the azure-devops MCP (one cheap read). Then ONE combined ask (contract §7):
   environment / build (and confirmation when it differs from phase N's), the data-change
   authorization, the base URL unless recorded, the username and login method per role (attended in
   a headed browser, or secret NAMES from the user-run secrets file; a password never in chat) and
   the language-switch flow unless recorded. Then, before anything touches the environment, this
   run's **environment lease** (coordination.md §§1-2): held by another run → BLOCKED naming it,
   nothing executed.
4. **Retest** — a session hold per browser before its `open` (coordination.md §3), then execute
   (browser-cli.md §§1, 3–7), positively observe Expected, assertion-point image before any cleanup,
   second language per `language_switch`; close every session and remove the run's snapshot files.
5. **Update the reports in place** (report-update.md): phase N's changed Results rows, Stages,
   Outcome, Bugs, Retest bullet, Deviations, header and Run history row; `.runs/phase-N.json` to
   match; the bug Status (`resolved (phase N)` after an actual pass, `open` after a fail, unchanged
   when unobserved) + History line + `**Bugs:**` header; incidental bugs as new entries. Render: dry
   run until `gate: PASS` with no mismatch, then `--write`. UI bugs and reports without a phase:
   ledger only.
6. **Azure, per bug** (contract §§4–6, md-to-azure.md §B): conflict check against the ledger
   baseline; the state transition — verified close (strip `[Reopened]` + tag) or reopen (initial
   state, one `[Reopened]` prefix, `reopened` tag, first assignee, configured mention) — read back;
   **then** the retest evidence upload (§6b identity check → §3 ladder with the file's absolute path,
   name `BUG-{n}-{TC-ID}-phase-{N}-retest-{variant}-{file}` (UI bug: its own file name), comment
   `BUG-{n} evidence - {TC-ID}, retest phase {N}, {date}`, no duplicate name, read back `AttachedFile`
   name + `resourceSize` = local byte size); not verified → `pending: attach …` in the ledger Note.
   An Azure failure never discards the observed local result.
7. Incidental defects observed on the way: full producer-format entries with fresh IDs and evidence
   (step 5), then created in Azure per md-to-azure.md §A with the same confirmed story ID (no title
   matching), evidence included (§6b, §6 upload and read-back).
8. Write the ledger last; release every hold and the lease (coordination.md §4 — also on any stop
   after step 3). Emit the §8 summary: retest pass / fail / unobserved separated from the Azure
   results, the pass-rate line, the page path and gate, pending actions, plus a second table for new
   issues.

## Output
| Item | Source | Executed | ADO ID | Retest | TC row (before → after) | Azure (before → after) | Evidence | Result |
|---|---|---|---|---|---|---|---|---|

`Pass rate (phase N): {p} of {t} TCs ({x}%) → {p'} of {t} ({x'}%)` · `Run report page: {path} — gate {PASS | …}`
· `Coordination: lease {envId} held {from} – {to} · {n} session hold(s) · released`.
Second table for incidental defects: | New Bug ID | Source | Related TC | Title | ADO ID | Result |

## Hard rules
- Never the Playwright MCP — not as a route, a fallback or a single step.
- Never touch the environment without this run's lease, never open a playwright-cli browser without its session
  hold, never change the machine's capacity settings to make a retest start (coordination.md §5).
- Never run or edit automation code (spec, page object, helper, `timeouts.ts`, config) — a retest is
  what you observed through playwright-cli, nothing else.
- Only the LATEST phase is updated in place, only the rows of TCs re-run in full with a product
  verdict; an earlier phase, its run file, screenshots and logs never change; a row is never added or
  removed; the page is rendered, never hand-written, and delivered only at gate PASS.
- A reviewer comment on a bug (a `Reviewer comment` bullet in `BUG-REPORT-{feature}.md`, or an open
  `BUG-{n}` entry in `REVIEW-COMMENTS-{feature}.md` beside it) is reviewer input, never a status
  source and never pushed to Azure as a state. Report open ones in the final message; mark one
  `answered` / `declined {date}` with a one-line `Response` only when this run actually addressed it
  (skill 13 `references/run-report.md` §9b). Never edit the reviewer's text.
- Never request/read/store a PAT or use direct REST (contract §3); never a password in chat, a log, a
  file or on a command line. **Azure MCP failure (`CONNECT_TIMEOUT`, `TF400813`, 401, 403):** stop
  Azure calls, run the diagnostic in [references/azure-mcp-troubleshooting.md](references/azure-mcp-troubleshooting.md),
  and give the user the ONE fix for the matching row as the first line of the reply; when the fix is
  "Set or replace the PAT", list its 7 steps with the command filled in with this project's path.
  Local retest observations and report updates survive; Azure outcomes stay `NOT_RUN`; never ask for
  the token; never use REST as a fallback.
- Attachments go only through an upload-capable MCP tool that reads the file from disk, only after the
  state transition they document, and count only after read-back (`AttachedFile` name +
  `resourceSize`); never REST, never an inline base64 upload; evidence identity (sha256) is checked
  first (contract §6b); no upload-capable server → `NOT_RUN`, pending in the ledger Note with the
  manual instruction.
- Resolved in Azure never proves a fix; only your positive observation does. Passing a bug's
  reproduction steps never implies its whole TC passed.
- Never a fixed selector, role, path or language label — the language-switch flow comes from the
  learning file or the ask.
- Never create an Azure bug for a bug that has no ledger row: report `Skipped (not in Azure — upload it
  with the Link QC Workbench app first)`. Only an incidental defect of this run is created (step 7).
- Preserve unrelated fields, files, rows and history; never invent an ID, hash, phase, outcome or count.
- Report partial operations and conflicts; follow the ledger recovery rules before retrying.
