# Link_AI_Pro — QC Skills for Claude Code

A set of Claude Code skills that take a User Story from **requirement review** to **manual test
cases**, **implementation audit**, **hidden-rule discovery** and
**Playwright automation**, with every step writing into one shared, plain-English project
knowledge base.

This repository is the **canonical source**. Any project pulls the skills from here with the
`/sync-skills` command; nothing project-specific lives in this repo.

```
.claude/
  skills/
    link-qc-1-generate-update-testing-structure/   audit / repair / restructure a project's QA foundation
      SKILL.md · INPUT.txt · references/ · scripts/ (preflight, validate-setup, sync-qa-skills) · assets/ (templates)
    link-qc-2-review-requirements/                 review a story / spec, produce the structured REQ file
    link-qc-3-generate-manual-test-cases/          design manual TCs (EN + AR) — design only, no environment; rendered HTML review page; human approval gate
      SKILL.md INPUT.txt references/ (8) scripts/ (render-tc-review, selftest + fixtures) assets/ (2: page body + shared report shell)
    link-qc-3L-generate-manual-test-cases-lite/     OPTIONAL, lightweight twin of 3: manual TCs in one pass from one SKILL.md (no renderer, no HTML page) — same TEST-CASES / TEST-DATA format
      SKILL.md
    link-qc-4-validate-manual-test-cases-cli/     OPTIONAL: walk every TC live through playwright-cli (no MCP), set validation states, potential bugs with screenshots, test-data facts — attended / secret-name login, data-change authorization — patches the same files in place
      SKILL.md INPUT.txt references/ (12) scripts/ + assets/ mirrored byte-for-byte with skill 3
    link-qc-4L-validate-manual-test-cases-cli-lite/ OPTIONAL, lightweight twin of skill 4: live validation through playwright-cli from one SKILL.md (no MCP, no scripts) — patches the same files in place
      SKILL.md
    link-qc-5-test-run-automation/                 generate + run Playwright (POM, automation inventory) inside the machine's capacity ledger and an environment lease, two script-decided compliance gates, coverage, drafted → checked → published reports, run acceptance
      SKILL.md (≈200 lines, orchestrator) INPUT.txt references/ (20, loaded per activity — api-db.md only for [API] / [DB] TCs —, + rule-registry.md + expected-differences.md + schemas/) scripts/ (36 + fixtures) assets/ (18)
    link-qc-13-test-run-manual-cli/                OPTIONAL, manual twin of 5 through playwright-cli (no MCP): runs EVERY TC of an approved document in full, smoke gate without heal, AI chatbot TCs judged against their `AI Oracle` rubric, writes skill 5's report set into skill 5's story folder — report only, gates nothing
      SKILL.md INPUT.txt references/ (9) scripts/ (render-run-report, selftest-run-report, scan-lib + fixtures/run-report — mirrors of skill 5's; selftest-manual-run + fixtures/manual-run — 5b-only) assets/ (2: run-report body + report shell, mirrored)
    link-qc-5L-test-run-automation-lite/           OPTIONAL, lightweight twin of 5: the same job from one SKILL.md (no scripts, no subagents, no HTML page) — markdown run + bug report
      SKILL.md
    link-qc-6-ui-testing/                          visual UI audit of an implemented screen against its design (Figma MCP / screenshots / reference site) or, with no design, against tokens, consistency, WCAG, RTL — beside the chain
      SKILL.md (≈420 lines) INPUT.txt references/ (10, loaded per step)
    link-qc-7-sync-tc-status-to-azure/             Azure loop: latest TC outcomes → one Test Plan run (cloud test-plan tools; else NOT_RUN)
    link-qc-8-sync-bugs-azure/                     Azure loop: two-way bug sync with a direction gate (md → Azure creates + pushes, evidence attached through an upload-capable MCP and verified; Azure → md pulls retest candidates); ADO-BUG-MAP.md
      SKILL.md INPUT.txt references/ (qc-contract — canonical copy, md-to-azure, azure-to-md)
    link-qc-9-retesting/                           Azure loop: retest bugs (skill 5's automation for automated TCs, playwright-cli for the rest) under its own environment lease and skill 5's worker ceiling, update the latest run in place, close or reopen in Azure, then attach the evidence
    link-qc-10-white-box-testing/                  audit the code against the requirement: gaps, bugs, repro scenarios
    link-qc-11-discover-business-rules/            find rules the code enforces that the spec never states (PO approval gate)
    link-qc-12-adhd-output-style/                  ADHD-friendly CHAT output style with a QA-pipeline overlay — beside the chain, chat only, writes nothing
      SKILL.md INPUT.txt references/ (qa-pipeline)
    link-qc-14-visualplanner/                      OPTIONAL, plan / spec / PRD → one interactive HTML breakdown (optional Egyptian Arabic, in-page answers + comments) — beside the chain, gates nothing
      SKILL.md INPUT.txt README.md references/ (3) scripts/ (launch, page-tool, selftest) assets/ (review-system)
    link-qc-15-azure-self-hosted-agent-setup/      OPTIONAL, this Windows machine → an Azure DevOps self-hosted pipeline agent (pool, verified download, Windows service, online check, troubleshoot, remove) — beside the chain
      SKILL.md INPUT.txt README.md references/ (3) scripts/ (PowerShell: one module + 10 scripts)
    link-qc-16-azure-classic-playwright-pipeline/  OPTIONAL, an Azure DevOps CLASSIC build pipeline that runs the Playwright automation on an agent pool (variable groups, modules, reruns of failed tests, Tests tab, Production gate) — beside the chain
      SKILL.md INPUT.txt README.md references/ (6) scripts/ (azdo, check-permissions, inspect-repo, build-definition, selftest + fixtures) assets/ci/ (copied into the project)
    find-skills/                           helper: discover and install skills from skills.sh
  commands/
    sync-skills.md                         /sync-skills — thin wrapper around scripts/sync-qa-skills.mjs
docs/
  steering/                                L1 / L2 / L3 quality-authority documents copied into projects
```

Every skill folder has a `SKILL.md` (the instructions Claude follows) and an `INPUT.txt`
(what you must provide, what you get back, when to run it). Read `INPUT.txt` first.

---

## Quick start in a new project

1. Install the sync command once (from the project root):

   ```bash
   mkdir -p .claude/commands
   curl -fsSL -o .claude/commands/sync-skills.md https://raw.githubusercontent.com/AhmedZaher1233/Link_AI_Pro/main/.claude/commands/sync-skills.md
   ```

2. In Claude Code run `/sync-skills` — it bootstraps the sync script, copies skills 1-16, 3L, 4L and 5L
   into `.claude/skills/` and updates itself. Reload the session when it tells you to. Add
   `--tools` only if you want to run skill 4 or 5b (installs `playwright-cli` and its browser) or
   annotate static design images with link-qc-6-ui-testing (installs Pillow + numpy when Python exists) — every
   other skill needs none of it.
3. Run `/link-qc-1-generate-update-testing-structure`. On a fresh project it runs the full setup
   without questions. On a project that already has automation it asks for a mode, or you pass
   one: `audit` (zero writes), `repair`, or `restructure` (confirmed move plan). This skill must
   be invoked explicitly; other skills never run it for you.
4. Skill 1 detects the Azure DevOps hosting from the git remote (or a User Story URL you give
   it): `dev.azure.com` / `*.visualstudio.com` is **cloud** (Microsoft's `@azure-devops/mcp`);
   any other host is a **self-hosted** Azure DevOps Server (`@tiberriver256/mcp-server-azure-devops`,
   configured with the org URL `https://host/Collection`, `AZURE_DEVOPS_AUTH_METHOD=pat` and the
   default project — that server has no test plan / suite tools). Both live under the same
   `azure-devops` key. When skill 1 writes the entry it asks you to run
   `scripts/set-azure-devops-pat.ps1` (or `.sh`) in your own terminal: one hidden prompt stores the
   PAT twice as user-level environment variables — `AZURE_DEVOPS_PAT_B64 = base64(":" + PAT)` for
   the cloud server and `AZURE_DEVOPS_PAT` (raw) for the self-hosted one. Then **fully quit VS Code
   (all windows) and relaunch it** — a window reload or an `/mcp` reconnect keeps the old
   environment, and the validator says "saved on this machine but missing from this session"
   until you do. The token never goes through the chat or into a file. If an Azure call still
   fails (`CONNECT_TIMEOUT`, `TF400813` "anonymous", 401, 403), every Azure skill points you to
   the same guide, `references/azure-mcp-troubleshooting.md` (mirrored in each of them): run
   `scripts/check-azure-devops-pat.ps1` (or `.sh`) — it prints booleans only — and apply the one
   fix for the matching row.
5. Optional, for skills 4, 5b and 9 only: `scripts/set-playwright-secrets.ps1` (or `.sh`) stores per-role
   usernames and passwords in a file outside the repository so the CLI validator, the manual CLI run and the CLI retest can log in by
   secret *name*; without it you log in yourself in the browser window they open.
6. Optional, for link-qc-6-ui-testing only: if you audit against Figma designs, let skill 1 add the `figma` MCP
   entry (Figma's hosted server — you log in once through `/mcp`, no token in any file). Without
   it, Figma links fall back to exported screenshots.

---

## The flow

```
   spec / story / Word / Azure DevOps
                 │
                 ▼
   ┌──────────────────────────┐
   │ 2  review-requirements   │──► Testing/Requirements/US-{id}-{name}/REQ-*.md + review
   └──────────────────────────┘
                 │
                 ▼
   ┌────────────────────────┐
   │ 3 manual test cases    │──► TEST-CASES-*.md (PENDING HUMAN REVIEW,
   │   design only, no env  │    every TC draft — not app-validated),
   │   + rendered HTML page │    TEST-DATA-*.md, TC-REVIEW-*.html
   └────────────────────────┘         │
              ┆ optional              ▼
              ▼                       │
   ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐        │
   ┆ 4 validate live         ┆──► same files patched in place:
   ┆  (playwright-cli, every ┆    validation states + evidence,
   ┆  TC, potential bugs)    ┆    Potential Bugs, test-data statuses,
   ┆                         ┆    evidence/ screenshots
   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘        │
                                      │ human sets APPROVED
                                      ▼
   ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   ┌──────────────────────────┐   ┌──────────────────────────┐
   ┆ publish to Azure DevOps ┆   │ 5 test-run-automation    │   │ 5b test-run-manual-cli   │──► 5: Playwright suite, coverage;
   ┆  (Link QC Workbench app ┆   │  Checkpoint A → run →    │   │  (manual CLI run → same  │    5 and 5b: TEST-RUN-REPORT,
   ┆  — not a skill) optional┆   │  Checkpoint B (both PASS)│   │   report set) optional   │    BUG-REPORT, screenshots — one
   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   └──────────────────────────┘   └──────────────────────────┘    story folder, one phase counter
          ┆ ADO-MAP.md only closes the loop in 5 ▲       │
          └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘       ▼  optional Azure loop
                              ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
                              │ 7 TC outcomes →  │ │ 8 bugs ⇄ Azure   │ │ 9 retest (auto / │
                              │   Test Plan run  │ │  (direction gate,│ │  cli), update run│
                              │                  │ │   ADO-BUG-MAP)   │ │  close + evidence│
                              └──────────────────┘ └──────────────────┘ └──────────────────┘

   beside the chain, any time:  6 ui-testing (visual UI audit per screen → Testing/UI-Testing/)
   after 5, optional (CI):      15 azure-self-hosted-agent-setup (this Windows machine → a pipeline agent)
                                16 azure-classic-playwright-pipeline (Classic build pipeline → Testing/Automation/ci/)
   closing code audits:         10 white-box-testing (bugs, gaps)   11 discover-business-rules
                                (code → spec; PO approves → --apply-approved → REQ delta → 2 → 3)
```

Approval unlocks skills 5 and 5b **independently**: publishing to Azure DevOps is optional, is done outside the skills
(the Link QC Workbench app) and is not skill 5's
or 5b's gate, the manual CLI run (5b) is optional and gates nothing, and live validation (skill 4) is optional
and is not a gate for anything. On anything but `Status: APPROVED` skills 5 and 5b ask ONCE (approve now — the skill
sets `Status: APPROVED` in the document for you —, run without approval, or stop; `--approve` /
`--unapproved` answer in advance) and a run without approval is recorded in the report.
`link-qc-6-ui-testing` sits beside the chain: it audits one implemented screen at a time (any time, any story)
and writes to `Testing/UI-Testing/`; nothing gates it and it gates nothing.

All skills read `Testing/qa-manifest.json` for paths and `Testing/project-learning.md`
for behaviour knowledge — see below.

---

## Skills

### 1 — generate-update-testing-structure
A compact orchestrator (SKILL.md ≈ 150 lines) over three read-only Node scripts and nine
reference files. `scripts/preflight.mjs` snapshots the original project state and classifies
it NEW or EXISTING before anything is touched; the mode is resolved from that snapshot;
`scripts/validate-setup.mjs` produces the PASS / WARN / FAIL / NOT_RUN table at the end and
never reports PASS for a check that did not run. Run modes on an existing project:
**audit** writes nothing at all and lists what repair would change; **repair** syncs skills
1-16, 3L, 4L and 5L, adds missing folders, steering layers, MCP entries and learning-file sections (and,
only after you say yes, `playwright-cli` for skills 4, 5b and 9 and Pillow + numpy for link-qc-6-ui-testing), normalizes
names (steering files, `.claude/Skills` → `.claude/skills`, legacy learning heading) and writes
the manifest; **restructure** adds a confirmed `git mv` migration to the canonical layout.
Front-matter: `disable-model-invocation: true`, `model: inherit`, and `allowed-tools` limited
to reads plus the three script invocations — every mutation goes through the normal permission
flow. Templates live in `assets/` (learning file, steering README with the single resolution
rule set, manifest, `.mcp.json`). The `Execution limits` and `Coordination directory` rows report skills 5 /
9's Auto machine worker ceiling (from the host's memory / CPU, bounded by `config.json` `machineMaxWorkers` in `QA_CAPACITY_DIR` or `~/.link-ai-pro/capacity/` — 8 without one —, the bound set only
by hand; `QA_MAX_WORKERS` and the manifest's optional `execution.maxWorkers` only lower it) and whether the
coordination directory is usable — read-only: skill 1 never writes the file or raises a limit.

### 2 — review-requirements
Input: an Azure DevOps story ID, a Word document, pasted text, or a spec file (multi-story
specs are split). Output per story: `REQ-{id}-{name}.md` (structured requirement, the input
for skills 3, 10 and 11) and `US-{id}-review.md` (testability, completeness, clarity,
consistency, feasibility, risk). Multi-story specs also get `SPEC-REVIEW-SUMMARY.md`.

### 3 — generate-manual-test-cases
**Design only.** Designs complete manual test cases (EN + AR) from the REQ file and the learning
file — no running application, no URL, no credentials; every TC leaves as
`draft — not app-validated`. Records the implementation status the tester states (or a skill-4
report shows) instead of probing it. Delivers the markdown TC document (source of truth,
`Status: PENDING HUMAN REVIEW`, frozen header lines and section anchors, an `## Open Questions`
section where every unresolved question carries a recommendation and is never acted on
unanswered), a plain-English `TEST-DATA-{feature}.md` per story (what data the TCs need, whether
it is *known* to exist from the learning file, how to create what is missing — skill 5 starts its
test-data readiness from it) and the HTML review page — **rendered by
`scripts/render-tc-review.mjs`, never hand-written**: every number recomputed from the tables, a
requirement-coverage gauge that is independent of validation, an "App validation progress" tile
(`0/N` from this skill), Potential Bugs and Open Questions sections. **Reviewer comments:**
every TC, potential bug and open question on the page has a comment box, plus one general box.
The reviewer types, clicks *Save comments* (the file `REVIEW-COMMENTS-{feature}.md` goes beside
the page) or *Copy for chat*, then says "read my comments". Skill 3 `--revision` applies them and
marks each one applied / answered / declined with a one-line response, which the next render
shows as history. The page file itself never changes, so its hand-edit guard stays valid. **The page and the
narrative are English unless this run's task input asks for Arabic** (`--lang ar` or an explicit
sentence) — the source language, a saved learning-file answer, the document's `Review page
language:` line (a record of the last render) and an existing sidecar never decide it; Arabic
pages come from a persisted translation sidecar (`TC-REVIEW-STRINGS-{feature}.ar.json`) and an
incomplete translation is a clearly marked preview. Application labels stay in the application's
language on either page. **Configuration by reference:** environment URLs, account usernames and
reusable datasets live only in `TEST-DATA-{feature}.md` (`## 0. Environment` rows `E{n}`,
`## 1. Accounts` rows `A{n}`, items `D{n}`) and a TC names them by token — `Login as Administrator
[A1]`, `Open the portal [E1]`; typed test inputs and exact expected outputs stay inline; the
renderer warns on a repeated configuration value (`data-literal`) and on an unknown token. **Tool
limits never reduce coverage:** an outcome that leaves the browser (email, SMS, OTP, push,
notification, background job) gets a complete TC; the skill first checks which authorized test
interfaces exist (task input → learning file → one question) and prefixes only a step a person
must really perform or observe with `[HUMAN]` — candidacy, execution coverage (skill 5) and
validation status (skill 4) stay separate axes. An optional per-TC `Tags` field (e.g. `uat`)
travels to Azure DevOps when the test cases are published. A TC that exercises an AI assistant / chatbot carries an
optional `AI Oracle` field (after `Data Oracle`: Intent · Must contain · Must not contain · Language ·
Max length · Repeats / Pass threshold) — the rubric skill 5b judges the reply text against; it enters the
TC hash only when present and never holds a secret. **A human must set `Status: APPROVED`** — that unlocks
skills 5 and 5b (optional) independently (5 and 5b can also set it for you on your
explicit "approve now", or run the unapproved document and say so in the report). Live validation is the separate, optional skill 4. The optional `Data effect` (one value: `read-only` / `creates` / `modifies` / `deletes`) and
`Shared data` (state several TCs share, the same words in each, `(depends on TC-x)` for an order) are what skill 5's
parallel planner reads: a `creates` TC adds only its own records, a `modifies` / `deletes` TC names the record by its
token in the step — precise fields let more TCs run side by side (`tc-design.md` "Data effect and Shared data").
**API and DB test cases (layer gate):** when the source describes API behaviour (an endpoint, a status code, an
OpenAPI contract) or persistence rules ("is stored", "audit row"), the skill asks ONCE which layers to design — UI
only · + API · + DB · + hybrid (`--layers ui,api,db,hybrid` answers in advance; a pipeline run designs UI only and
lists the skipped candidates as open questions). A Steps or Expected line then starts with `[API]` or `[DB]`
(`[API] POST [E2] /orders as [A1] with [D3]`, `→ capture body.id as $order`, `status 201; body.status = "Pending"`,
`[DB] Check that the order record where id = $order has status = "Pending"`); a path or table appears only when the
approved source names it, otherwise business words and an open question; hosts stay `[E{n}]`, credentials and
connection strings never appear. The layer of each TC (ui · api · db · api+db · hybrid) is derived from its Steps
lines and recorded in a `Test layers:` header line; an unclassifiable TC blocks the page. Browser-only runners (skill 4,
5b) never pass a backend line: it is reported out of tool.

**Spec version and the optional spec-folder copy.** The TC document's header records what it was designed from —
`Source version: {spec / REQ path} — sha256 {12 chars}` (or `Azure DevOps #{id} — rev {n}`), written on a fresh design
and on an existing-TC update, never by `--revision`. Every skill that later uses the document (4, 4L, 5, 5L, 13, 9)
compares that line with the spec as it is now and shows ONE warning when the spec changed — it never blocks, asks or
changes a result (see *Shared conventions*). When the source is a spec file in the project (for example
`docs/specs/{name}/spec.md`), skills 3 and 3L first look whether another spec folder of the project already holds
test-case markdown files. None → the question is not asked and no copy is made. Found → they ask ONCE (naming what
they found) whether `TEST-CASES-{feature}.md` and `TEST-DATA-{feature}.md` are also copied into this spec's folder
(`{spec folder}/test-cases/`); `--export-to-spec [<folder>]` /
`--no-export-to-spec` answer in advance, the answer is saved in the learning file, and "no" (or a pipeline run with no
answer) keeps the manual test-cases folder only. A copy starts with an `EXPORTED COPY — source: …` marker line, is
recorded in the `Spec-folder copy:` header line, is refreshed by skills 3 / 4 / 4L when they change the document, and
is never an input: review, approval, validation, automation and publishing always use the document under
`Testing/Manual_Test/TestCases`.

### 4 — validate-manual-test-cases-cli (optional)
Takes an existing TC document (pending or approved) and walks it through the **running
application** with Microsoft's **`playwright-cli`** (`@playwright/cli`) — targeted discovery,
never a replay. `playwright-cli` missing → BLOCKED with the `/sync-skills --tools` hint; it never
installs anything and never uses an MCP server. It asks once for the base URL, the username and
**login method** per role (**no password ever typed**: you log in yourself in the headed browser
it opens, or it types the secret *names* from the file `set-playwright-secrets.ps1` created), the
implementation status when the document does not know it, environment notes and whether the run
may create / modify / delete data. It runs the implementation-status gate (unbuilt parts →
`not-implemented — pending implementation`, never defects) and a **freshness pass** (each earlier
validation carries an evidence stamp — date, environment, build, content and requirement-text
hashes, open questions; any change makes it stale). **There is no scope gate**: it walks every TC
on every run (each common flow once + every TC's unique tail, TCs with fresh evidence included) —
no scope question, no shared-flows-only mode, no custom list, no re-run skip set. Evidence left by
the retired skill 3b (`tool: mcp` or no `tool` key) is re-validated and replaced instead of asked
about (the final message lists which TCs carried it).

Writes back **in place**: validation states + stamps (`tool: cli`, header stamp `by 4 … , tool
cli`), corrected labels and the reveal / wait / trigger steps the app really needs, an appended
enhancement log, concise **Potential Bugs** (stable `PB-n` ids, updated on recurrence, resolved
only after an actual successful retest, one **screenshot per potential bug** under `evidence/`),
test-data statuses and the re-rendered page. An **outcome rule** applies: a TC is `validated` only
after its expected result was positively observed and written to the stamp as `outcome-check` — a
command that merely succeeded proves nothing. Data-changing TCs run only on the per-run "yes"
(records identified, reverted through the UI where possible, every record listed). A
**test-data resolution** pass (`references/test-data-resolution.md`) decides from the learning
file, the automation project's existing helpers, the application's source code and what the walk
showed how each data item is obtained — fixed way order `e2e scenario → api → db → set directly →
manual`, item priority High / Medium / Low from the TCs that need it — and **prepares a missing
item itself** before its dependents: a UI journey without asking, an existing helper under that
same "yes", an endpoint read from the source code or a database write only after an explicit
"yes" asked once; a temporary seed that imports the project's helpers and is deleted afterwards,
verified on the oracle, the values the system stamped read back, records kept unless the reviewer
asks once after the walk to clean up, `NOT CREATABLE` with evidence instead of "data missing";
test-data questions that evidence turned into facts are closed, the rest asked once after the
walk. Design fields, TC ids and the coverage tables are never changed ("validation alone does not
change design coverage"). On an **approved** document it validates read-only by default;
modifying it needs the reviewer's revision authorization, and `Status` returns to `PENDING HUMAN
REVIEW` only when something actually changed (republish is mentioned only when an `ADO-MAP.md`
exists). **Not a gate**: skill 5 accepts a document that never went through it. Every
browser session it opens takes one hold under the machine's Playwright worker ceiling (skill 5's
`capacity.mjs`, BLOCKED when skill 5 is not installed), released once the session is confirmed
closed.

### 5 — test-run-automation
Its only document rule is `Status: APPROVED`: an approved document proceeds at once; anything else
is ONE question — **approve now** (the skill rewrites the `Status:` line to `APPROVED`, nothing else),
**run without approval** (the document is untouched; the report's `Source document` line, the phase's
Deviations and the final message say `run without approval (user decision)`) or **stop** (BLOCKED).
`--approve` / `--unapproved` answer it in advance; a pipeline run with neither is BLOCKED. The choice
is per run, never remembered. Publishing to Azure DevOps is optional
and never asked for. Before writing any file it takes an **automation inventory** of the whole
automation root — every page class, whatever skill or agent wrote it — and records one decision
per screen (`reuse` / `extend` / `create`, each surfaced candidate accepted or rejected with a
reason) in `automation-inventory.md`; the validator's `pom-duplicate-page` rule turns a
same-name / same-route / shared-locator pair into a review item that only a documented decision
closes, so a duplicate page object can no longer slip through. Generates Playwright
automation with a mandatory Page Object Model from the original approved document (resolving
`[A{n}]` / `[E{n}]` / `[D{n}]` references through TEST-DATA, each to its own row; a TC with
`[HUMAN]` steps runs up to the human step and is reported `PARTIAL — human step pending`, never
PASS), builds a
per-story run plan (parallel vs serial groups), measures static coverage against the L3
target, resolves test-data readiness — searching a way to create every missing item (the
learning file, the automation project's helpers wherever the manifest or a search finds them, the
application's source code, a UI journey, a DB helper) and **preparing it itself** through a
temporary seed or a setup journey, asking the QC once only for an endpoint taken from the source
code or a database write, verifying each item on its oracle, reading back system-stamped values
into the test-data layer, keeping the records unless told once after the run to clean up, and
skipping only with `data_missing` (no way found), `not creatable` (evidence) or `QC declined` —
then runs headed in priority order (smoke
behind a 30 % failure gate, then positive, then negative) — each stage as ONE call of
`scripts/run-stage.mjs`, which runs the stage's group commands, watches them itself and returns once,
so the chat gets one cumulative update per finished stage (and an immediate one if a stage stops),
labelled with what the skill is doing ("Running Smoke Tests (first run)" / "(re-run)", never a phase number),
while the live per-test detail and the ETA go to a tailable progress log — and takes
an **assertion-point screenshot** per TC — captured while the verified state is still on screen,
before any teardown or cleanup runs, kept as immutable per-attempt history. It runs from the
project's **one shared `playwright.config.ts`** (Google Chrome, visible, the worker count chosen automatically; dependent
tests serial with a documented reason; an existing config updated in place, several consolidated
only when safe, created only when none exists). **Parallelism never changes a status:** a TC that
fails while other tests ran beside it is re-run alone inside the same stage call before it counts (the
isolation check — passing alone is recorded as parallel interference with its cause from evidence, the first
failure stays in the history, and the tests that ran beside it are re-checked alone too); a network guard
notices when the application refuses requests, the runner cools down only the refused scope (workers drop
only after environment-wide refusals) and never shortens the server's `Retry-After`, a TC whose own request
is refused even alone is reported `rate_limited` (no verdict, never a bug), a wait longer than the stage
allows defers the TC, and known or advertised limits (learning file, the application's rate-limiter
configuration, response headers, earlier runs) pace only the limited call — every test keeps logging in
through the UI. **Capacity:** every Playwright command reserves its workers in a machine-wide ledger
(`scripts/capacity.mjs`) under an **Auto ceiling** computed from the machine (a config file can only bound it), the runner holds new
commands and new tests back under host pressure, and an environment lease taken at intake keeps a second
skill-5 or skill-9 run off the same environment. A command's slots are released only when a process table confirms
its whole tree ended — a browser that outlives its command keeps them held until it ends or is stopped; with no table
the slots stay held and the next command waits. The rollback switch `QA_LEDGER=off` keeps the hard cap: every
command then runs alone on the machine (exclusive execution, same confirmed release); an unusable coordination
directory starts nothing. Investigation probes (`scratch.mjs`) and the playwright-cli browsers of skills 4, 5b and 9
count against the same ceiling (one session hold per browser). A read-only **parallel readiness check**
(`scripts/parallel-plan.mjs`) derives every TC's data claims and execution units on every run; the default
scheduler **dispatches** on it — independent tests in batches whose worker count a ramp adapts (start at 4 with no host check, +1 only
with measured headroom and ≥ 10 % more throughput, back off on interference or environment-wide throttling),
conflicting units apart, unknown effects alone — and runs SERIALLY whenever that proof is missing or stale (the check
is re-planned automatically from a dependency fingerprint). Before every run the skill **reconciles an existing
project's run protections** (`config-inventory.mjs reconcile`: finite timeouts, stall keys, helpers, `retries: 0`,
visible local browsers — fixed with a backup, unfamiliar shapes reported, never overwritten; an outdated helper is
replaced only when its template hash proves it untouched, an unresolvable setting is never filled in). The project's own
Playwright, TypeScript and shared config are found the way Node resolves them — never a skill's fixture, never a guessed
`node_modules` (`scripts/project-env.mjs`); one `run-stage.mjs preflight` call answers environment, capacity, workers and
tools before the first stage, and a test that resets shared server state or moves the server clock always runs alone.
At the start of every run ONE question asks **what to deliver**: the report as an HTML page + markdown or markdown only,
and screenshots for failed TCs only (the default), every TC or none (`--report html|md`, `--screenshots all|failed|none` answer it;
a pipeline run gets HTML + every screenshot). The choice changes what is produced, never a gate — API / DB records are
always written and the markdown is still checked by the renderer. After the first run the skill heals automation defects and **re-runs only the TCs those
fixes touched** (decided per TC by `scripts/impact.mjs` from a code fingerprint of each test's page
objects, helpers and timeout keys) plus the TCs without a verdict; their results are merged into the
same phase, everything else keeps its first-run result, and Checkpoint B proves every reported result
is fresh. **Both compliance checkpoints are decided by a script** — ONE command each (`check.mjs checkpoint`; B
inside `run-data.mjs finalize`): a frozen snapshot, the type check + validator + config inventory in one call inside
one bounded coordination budget, then a stop at `AWAITING_REVIEW` with an empty review template that the skill fills
from its semantic review and hands back — rejected as a whole if any entry is invalid —, missing / stale / contradictory /
duplicate results rejected, a gate-record file per checkpoint; the merge, the report markdown, the numbers, the readiness
and coverage tables and the runtime checks come from `scripts/run-data.mjs` (`finalize`, `judge`, `report --write`) and
`scripts/coverage.mjs`, and the report set is written as **drafts, frozen, checked by Checkpoint B and only
then published byte for byte** — after which the run's **acceptance** (separate from every TC's status) decides
whether it may return `AUTOMATION COMPLETE` — a short final message that links the report and lists only what did not
pass, the deviations, the open issues and what you need to decide. Skill 5 runs on the model selected for the session
(no forced model). The run uses a **timeout policy** in `timeouts.ts` (TC
budget separate from per-step deadlines, initial values documented, calibrated after the first
run from evidence and never raised to hide a broken step) and a **heartbeat watchdog** that stops
only a genuinely hung worker while keeping every finished result (`run-stage.mjs` applies it, and
also stops a command Playwright failed to stop at its own time ceiling); every step has a fixed deadline and a long step
without meaningful progress is stopped within 120 s (an active silence rule). Its `SKILL.md` is a short
orchestrator — workflow, the rules of every activity, a block index — and each activity loads only
its own `references/` file, so a run carries far less instruction text per turn. Code-writing conventions —
page objects, locator order, positional selectors, steps, fixtures, unique data, diagnostics —
are in its `references/code-craft.md`, with three matching validator rules. The references hold only
this project's rules — standard Playwright behaviour (locators, auto-waiting, assertion retries, the
runner's flags) is assumed known and not re-explained, and a rule stated in several places has one home
with pointers elsewhere — `references/rule-registry.md` names each home, and `selftest-references.mjs` checks it.

**Scratch investigation.** When the source and the retained trace cannot explain a failure or settle an
ambiguous selector, `scripts/scratch.mjs` runs ONE temporary probe with the project's own Playwright,
shared config (through a generated one-worker overlay), page objects and env-layer login — from
`test-results/qa-scratch/`, a folder the validator, `impact.mjs` and every Playwright run ignore. A
probe is an investigation, never a result: it refuses evidence capture, its own screenshots,
`storageState`, file writes, `process.env` and TC ids, filters credentials from its output, flags any
write outside its folder, never runs while a stage is in flight, and is cleaned before Checkpoint B.

**Version.** Skill 5 carries a semantic version in its `SKILL.md` front-matter (`metadata.version`,
currently 2.0.0); `/sync-skills` shows the installed and the available version.

**Two mandatory compliance checkpoints** bracket the run, and both must PASS before the skill
claims the automation is compliant:

* **Checkpoint A**, before anything executes — `scripts/validate-automation.mjs` (a read-only,
  zero-dependency static screen: focused modifiers, placeholder assertions, POM boundaries,
  evidence capture traced through the methods each test actually calls, traceability) **plus**
  semantic review of everything a text scan cannot decide. Confirmed automation-code defects are
  repaired there and then, never handed back as suggestions; only the compliant scope runs.
* **Checkpoint B**, on the final code after all debugging — the same review repeated, plus proof
  that the screenshots, reports and logs were actually produced and match that code.

Each gate is recorded PASS / FAIL / BLOCKED against a content hash of the tested files, every
reported result must match its TC's current code fingerprint (a TC a later change touched is re-run,
never reported from before the change), and a check that did not run
is never recorded as PASS. Compliance status stays separate from execution status. When the story
*happens* to be published already, it also closes the loop in DevOps (`Custom.TestAutomated` and
automated-test metadata on the published work items, plus a summary comment); otherwise that
phase is skipped silently.

Every run appends a `## Phase N` section to the story's **`TEST-RUN-REPORT-{feature}.md`** (test-case
status, run history, earlier phases never rewritten) and updates the story's
**`BUG-REPORT-{feature}.md`** (one entry per defect with reproducible steps, the failure screenshot
and a per-phase history; resolved only after a passing retest), both under
`reports/[SPEC-{spec-name}/]US-{id}-{name}/` — the same leaf as the TC folder. The run's machine
data (run plan, open questions, readiness, coverage snapshot, compliance gates, merged results per
variant and attempt) folds into one immutable `.runs/phase-N.json`; raw Playwright output goes to
`artifacts/`; the three coverage CSVs stay. `scripts/render-run-report.mjs` renders both markdown
files into one **`TEST-RUN-REPORT-{feature}.html`** with separate Test Results and Bugs sections and
screenshot thumbnails that open a "View screenshot" viewer (zoom, scroll, open the original) —
relative links, never base64, never hand-written. It is the same general report page as skill 3's
review page (one shared shell: header, tiles, cards, viewer, theme toggle and comment boxes), so
every bug and phase takes a reviewer comment the same way; a comment never changes a bug's status
on its own. The story folder's top level holds nothing else (plus the reviewer's optional
`REVIEW-COMMENTS-{feature}.md`); folders from the older layout are read-only history.

**Aggregated report, 4-worker start, fresh start (link-qc-5 3.3 / 5L 1.6).** The run report opens with `## Overall`
— the latest status of every TC across all phases, with the phase, stage and worker that produced it — and each phase shows
the workers that actually ran (`yes / smoke ×1 · positive ×4 (ceiling 5)`) plus a `### Workers` table; an expected failure
(`test.fail()`) is its own `XFAIL` bucket, never a pass. Independent tests start at 4 workers and a memory / CPU reading
only decides going above that — it never blocks, lowers or pauses a run. `run-data.mjs archive` (5L: `lite archive`,
`init-run --fresh`) moves a story's whole run state into one dated `reports-archive/` folder so the next run is phase 1.
A TC that fails in two commands in a row is healed automatically when playwright-cli is already installed: one look at
that flow in Chrome, a fix in test code only, a re-run of the affected TCs — after the stage, before the next one, with
no question, install or block; application bugs stay failures, and the report's `Automation healing` line says healed /
failed / skipped per TC.

**API and DB test cases (link-qc-5 3.0).** TCs with `[API]` / `[DB]` lines are automated in the same suite and gates: pure
API / DB / API+DB TCs in a browserless `backend` Playwright project, hybrid TCs in the browser project, through
`api/` endpoint clients and `db/` query objects. Business words are mapped to an endpoint or a table **only from a
verified contract** (OpenAPI file, route source, migration) and the mapping records the operation's **effect**
(read · mutation · auth · unknown) from that contract — never from the HTTP method. A data change needs the tester's
**per-TC yes** (asked in the test-data message; `--allow-data-changes` answers it; pipeline → none), a TEST-DATA
`Environment class` of `test` / `staging` and a verified database identity, and touches only records **this run
created**: structured inserts / updates / deletes by primary key, every cascade level and every trigger checked (an
unverifiable side effect is refused whatever the consent), a row-count and before / after check inside one
transaction, a read-back, a crash-safe ownership ledger (an interrupted write is *in doubt* until a read-only lookup
resolves it). API calls never follow a redirect blindly (`maxRedirects: 0`, each target validated before sending). The
evidence is a **redacted record** per attempt (`attempt-{a}.record.json`, deny-by-default: unasserted values, headers,
parameters and personal data masked; a record still holding a secret is not written and the attempt is never PASS),
shown as "View record" on the page. Data-changing TCs run in one serial lane unless their isolation is proven; browser
and API traffic share one rate-limit book. Kept or in-doubt records are listed in the report; the clean-up runs only
after the one keep / clean-up answer. Implemented and covered by the harnesses (incl. a real-Playwright integration
harness, `selftest-api-db.mjs`); not yet runtime-tested in a consumer project.

### 5b — test-run-manual-cli (manual CLI run, optional)
The manual twin of skill 5, beside it the way skill 4 sits beside 3. It takes skill 3's TC document
(`Status: APPROVED` proceeds; anything else is skill 5's one approval question — approve now / run
without approval / stop, `--approve` / `--unapproved` — independent of skill 5) and
executes **every** test case in full and separately through `playwright-cli` — the same tool as
skill 4, never the Playwright MCP, never an install of its own (`/sync-skills --tools`), attended login
in the headed browser or secret names from the user-run secrets file, never a password. Order is
smoke first behind the 30 % smoke gate — **no self-heal**: an application-error majority stops the
run and is reported — then positive, then negative. Each TC ends PASS / FAIL / INCOMPLETE / SKIP /
NOT_RUN or `PARTIAL — human step pending` (a `[HUMAN]` step, never PASS), with an assertion-point
screenshot under `screenshots/…/phase-N/{TC-ID}/manual-cli--none--r{k}/`. A TC that carries skill
3's optional `AI Oracle` field (an AI assistant / chatbot reply) is run the rubric's number of
times and judged by Claude from the reply text — hard checks (must contain / must not contain /
language / max length) plus the rubric and its pass threshold; a hard-check miss is `app_bug`, a
rubric miss `ai_rubric_failure` (both a bug entry), and every reply is stored verbatim in `reply.md` beside the screenshot
(`references/ai-response-rules.md`). It writes **only skill 5's run-report set into skill 5's story
folder** — `TEST-RUN-REPORT-{feature}.md`, `BUG-REPORT-{feature}.md`, `.runs/phase-N.json` and
the rendered `TEST-RUN-REPORT-{feature}.html` through a byte-identical mirror of skill 5's
renderer — sharing one phase counter and continuing `BUG-{n}` numbering with skill 5, so one page
tells the story's whole run history. It never writes into the TC document: a design problem goes
to skill 3 `--revision`. It is not a gate for anything, asks no learning questions beyond its own
`### Manual Run Model (skill 5b)` section, and has no MCP server of any kind (`allowed-tools`:
its three scripts plus `playwright-cli`). **Missing test data is prepared, not skipped**
(`references/test-data-preparation.md`, the same twelve principles as skills 4 / 5): a `MISSING`
item is searched for a way — the learning file, the automation project's helpers, the
application's source code, a UI journey, a DB helper — and prepared before its TCs run: a UI
journey without asking, an existing helper under the run's data-changes "yes", an endpoint from
the source code or a database write only after an explicit "yes" asked once; a temporary seed in
the session scratch folder that imports the project's helpers and is deleted afterwards, the item
verified on its oracle, system-stamped values read back and reported as Deviations for skill 3,
records kept unless the QC answers "clean up" to the one post-run question; the phase's
`### Test-data readiness` table and the run file's `data_readiness` record every item as `READY`
/ `prepared (api|ui|db)` / `skip — data_missing` / `skip — not creatable` / `skip — QC declined`
(the renderer counts them). Prerequisites: `playwright-cli` (BLOCKED with the
`/sync-skills --tools` hint when missing), skill 5 installed (its `capacity.mjs` takes one hold per browser session
under the machine's worker ceiling) and, optionally, the secrets file for unattended logins.
What it never does: heal, re-run smoke on its own, switch tool mid-run, touch Azure DevOps, read
a password, modify a record it did not create, leave a seed script in the repository, or change a
TC's design, state or status.

### 5L — test-run-automation-lite (lightweight automation, optional)
The lightweight twin of skill 5: the same job — an approved TC document → Playwright POM automation → smoke / positive /
negative behind the 30 % smoke gate → run + bug report in skill 5's story folder — in four stages (Prepare & Generate ·
Checkpoint A & Test Data · Execute, Analyze & Heal · Checkpoint B & Report) driven by one script, `scripts/lite.mjs`, that
returns one compact JSON verdict per call. Checkpoint A has four script-decided checks (tsc · POM · TC traceability ·
assertions), Checkpoint B three (results integrity · TC status & coverage · failure evidence); there is no 58-item semantic
review, no subagent and no `AWAITING_REVIEW` cycle. Workers stay at 1 unless the readiness check proves TCs independent
(then 2-5), re-runs cover only what a heal made stale, the report is markdown and screenshots are failure-only unless
`--report html` / `--screenshots` say otherwise. The approval rule, the per-TC data-changes consent, the data ledger and the
"never mask a failure" rules are skill 5's. It is **standalone**: `engine/` carries a vendored copy of skill 5 3.2.0's
scripts, templates and references (`references/maintainers/ENGINE.md`, hash-checked by the self-test), so a project can
install it without skill 5. Choose skill 5 for the full semantic review, subagents or the open-question parking flow.

### 6 — ui-testing (visual UI audit, beside the chain)
Compares an implemented screen with its approved design and writes a **UI Visual QA Bug
Report** (`Testing/UI-Testing/Reports/UI-Visual-QA-<page>.md`) where every finding is a full,
reproducible bug — Priority / Severity / Bug Trigger / Impact / Classification / Confidence,
System Info, Steps to Reproduce, Expected vs Actual, and a red-boxed evidence pair under
`Reports/evidence/`. Inputs: the implementation as a live URL (preferred) or screenshots; the
design as a Figma link (exact tokens, layer inventory and frame screenshots through the optional
**Figma MCP**), design screenshots, or a live reference site. With a live URL it measures before
it looks: computed styles and geometry through the Playwright MCP, then interactive / content
states, the app's own CSS breakpoints (1 px either side), scroll and stacking, console and
network failures as root causes, an **axe-core** run per language (one bug per violated WCAG
rule, `incomplete` checked by hand) and a **source trace** that turns each measured mismatch
into a `file:line` + suggested fix when the app's source is in the workspace — and never judges
by eye what the browser can measure. Every action is logged as it happens to
`evidence/<page>_<lang>/audit-log.md`, which backs the report's Coverage counts. With
**no design at all** it runs a heuristic audit against a reference ladder (confirmed rules in
`Learning-UI.md`, the codebase's design tokens, the component library's rendering, sibling
screens, the page's measured self-consistency, WCAG / RTL standards, a task-flow walkthrough) and
names the rung behind every bug; a plausible deliberate choice becomes an Open Question with its
measured values, never a bug. Asks once, before the browser opens, for the languages to test and
the languages the design covers (an RTL locale is audited independently, never as a mirrored
copy), the role, credentials only when the project has no test-credential mechanism, and the
environment. Ships a Coverage table with real counts, a mandatory second pass with per-bug
confidence, a template-plus-outlier method for repeated regions, a regression check against the
previous capture (`Actual-UI/_history/`), a `Coverage-Index.md` of which screens were ever
audited, and a second round framed as a completeness measurement. Python + Pillow is needed only
to annotate static images (`/sync-skills --tools`); live pages are annotated in the DOM.


### 7 — sync-tc-status-to-azure (Azure loop, optional)
Publishes the latest phase of skill 5's `TEST-RUN-REPORT-{feature}.md` (or an explicit
`TC-ID=PASS|FAIL` list) to the Test Plan points of the published test cases as **one** test run
through the azure-devops MCP — PASS → Passed, FAIL → Failed, INCOMPLETE → Blocked, never Passed
for an unverified assumption. Needs the cloud server's test-plan tools; on the self-hosted server
every outcome is `NOT_RUN` and nothing is created. Writes no local file; `AutomationStatus`
stays skill 5's job.

### 8 — sync-bugs-azure (Azure loop, optional)
One skill, two directions, one gate: unless `--direction` is given it asks **once** whether to run
**md → Azure** (create the bugs of `BUG-REPORT-{feature}.md` / `UI-Visual-QA-<page>.md` that Azure
does not have yet, then push local status changes: verified close, or reopen with `[Reopened]`,
the `reopened` tag, the first assignee and a mention), **Azure → md** (pull developer states into
the ledger and the bug History as retest candidates) or **both** (pull first). The ledger is
`ADO-BUG-MAP.md` beside `ADO-MAP.md` (identity = source + Bug ID, rows never dropped). The truth
rule is asymmetric: Azure wins for `open`, only an actual retest (skill 9) produces `resolved`;
an Azure Resolved is never a local resolution and a local resolved without retest evidence is
never pushed. MCP only — never a PAT, a `.env` or REST. Evidence screenshots are attached for
real (since 2026-10-13): before any upload the evidence files are hashed and two bugs sharing one
byte-identical image are resolved (the image goes to the bug whose Actual result it shows, the other
gets the correct image from the same attempt folder or stays pending; the producer report is never
edited); then each file is uploaded through a capability ladder — an upload tool that takes a file
path on the attached `azure-devops` server (self-hosted), else the optional second server
`azure-devops-attachments` (cloud; upload / delete only), else `NOT_RUN` and pending in the ledger
with the manual instruction — and counts only after read-back (`AttachedFile` name + size). Contract in
[references/qc-contract.md](.claude/skills/link-qc-8-sync-bugs-azure/references/qc-contract.md)
(canonical copy, mirrored in skills 7 and 9).

### 9 — retesting (Azure loop, optional)
Retests a bug in the running application — never through the Playwright MCP. One route per bug:
when its TC is automated (a test of skill 5's automation carries `[TC-ID]` and the latest phase's run
plan holds it) the TC is re-run from that code through skill 5's `run-stage.mjs --run rerun` (every
variant, the isolation check included — a test-code failure is no verdict and is reported for skill 5,
never healed here); otherwise (no automated TC, a UI bug, a manual-run phase) it is retested through
`playwright-cli` — the full TC when it has a row in the latest phase, else the bug's own reproduction
steps. It positively observes the Expected result, captures evidence, then **updates the LATEST phase
of the run report in place** (user decision 2026-10-19: the changed TC rows, a `(retest — skill 9)`
stage row and the Total, the Outcome, the Bugs table, a Retest bullet, Deviations, the header pass
rate and the run-history row, plus `.runs/phase-N.json` to match), sets the bug Status
(`resolved (phase N)` only after an actual pass; `open` + History on a fail) and re-renders the page
(delivered only at gate PASS). Then skill 8's push inline — close, or reopen with tag / assignee /
mention — and **after** the state change the retest screenshot is uploaded through the attachment
ladder (the `azure-devops-attachments` MCP on cloud projects) and verified by read-back; skill 7's
outcome push for the TCs whose row changed. Candidates come from skill 8's Azure → md pull
(`--awaiting-retest`) or explicit bug IDs. Asks once before anything executes (environment,
data-change authorization; for playwright-cli bugs the URL, login method per role and language
switch); a password is typed in the browser or named from the user-run secrets file. Incidental
defects are logged in the producer format and created in Azure through skill 8's recipe. Before anything
touches the environment it takes **its own environment lease** through skill 5's `capacity.mjs` (held by a skill 5
run or another retest → BLOCKED, naming it; skill 5 not installed → BLOCKED), passes it to every `run-stage.mjs`
call (`--env-id`), holds one capacity slot per open playwright-cli browser (a session hold under the same machine
ceiling) and releases both at the end. A 2.0 phase's gate records are never edited: the amended page is rendered
without `--gate`.

### 10 — white-box-testing
Stack-agnostic implementation audit. First run profiles the repository (languages,
frameworks, layers, requirement sources) and caches it in
`Testing/White_Box_Testing/.project-profile.md`. Then traces the requirement in code and
reports gaps, potential bugs and reproduction scenarios. Read-only on the codebase. The wide code
search may run in a read-only subagent on a cheaper model (pilot); tracing and every finding stay on
the session's model, and without the Agent tool the search runs inline with the same report.

### 11 — discover-business-rules
The reverse direction of skill 10: starting from a story it reads the code and writes every rule
the code **enforces** as an EARS statement with file:line evidence — field limits, formats,
uniqueness, defaults, ranges, state transitions, permissions, duplicate handling, messages,
locale differences. It compares them with the spec and exports the rules that exist **only in
the code** to `Testing/Requirements/US-{id}-{name}/US-{id}-code-rules.md`, one file per story,
with proposed requirement wording and suggested test cases. Findings are **proposals**
(`PENDING PO APPROVAL`): nothing reaches the learning file or the REQ until the QC and Product
Owner fill the decision block and the skill is re-run with `--apply-approved`. If
`Testing/Requirements/` does not exist it asks where to write.
Adapted from [jeffallan/claude-skills@spec-miner](https://github.com/Jeffallan/claude-skills) (MIT).

### 12 — adhd-output-style
An output style, not a pipeline step: `/link-qc-12-adhd-output-style` reshapes the **chat** for a
reader with ADHD for the rest of the session — the next action first, numbered multi-step work,
the pipeline position restated on every turn (`Skill N · phase · story · progress`), every human
gate (`Status: APPROVED`, PO decision, QC readiness, an unresolved compliance item) turned into
one next action, BLOCKED returns rewritten as cause → fix, wins made visible. It never changes a
skill and never touches the files the skills write (REQ, TC documents, review pages, ADO-MAP,
the learning file, run reports). Explicit invocation only; "stop adhd mode" turns it off. Part of
the sync set since 2026-09-27 (previously the local helper `i-have-adhd`, which `/sync-skills`
now replaces). Adapted from [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT).

### 15 — azure-self-hosted-agent-setup (pipeline agent on this machine, optional)
`/link-qc-15-azure-self-hosted-agent-setup` turns the Windows machine Claude Code runs on into an Azure DevOps self-hosted pipeline
agent: it checks the machine, finds the PAT, lists the agent pools (or creates one), downloads the official Azure Pipelines agent
and verifies its SHA-256 and signature, registers it as a Windows service, verifies it is online, and writes a setup report
outside the project. Also: "why is my agent offline", re-register, remove. Windows only, this machine only, a confirmation
before every change to the machine or to Azure DevOps; it installs no workload tool (Node.js, Chrome — skill 16 lists what the
pipeline needs). Beside the chain: gates nothing. It uses **the suite's PAT** (skill 1's `set-azure-devops-pat`, both stored
forms understood) with the extra scope *Agent Pools (Read & manage)* and calls Azure DevOps by REST — no MCP tool registers an
agent. Needs Claude Code started from an administrator terminal for the install / remove phases.

### 16 — azure-classic-playwright-pipeline (run the automation in Azure DevOps, optional)
`/link-qc-16-azure-classic-playwright-pipeline` creates, validates and maintains an Azure DevOps **Classic** build pipeline (never
YAML) that runs the project's existing Playwright automation on an agent pool: one variable group per environment instead of the
local `.env`, `TestModule` selection, a first run without retries, reruns of only the failed tests behind a failure-rate
threshold, final results in the Tests tab, the Playwright HTML report as an artifact, and a Production safety gate confirmed
per run. It commits a small `ci/` folder to the automation root (after your confirmation) and changes no test, config or
package file. You give the branch, the pool, the environment and its variable group, the module and the retry options —
nothing is a default. Same PAT and REST rule as skill 15 (extra scopes: Build, Code, Variable Groups, Agent Pools Read, Test
Management Read — listed in its `INPUT.txt`).

**With skill 5's automation** (`references/suite-automation.md`): the pipeline starts the specs with plain `playwright test`,
without skill 5's runner, so it sets `PW_HEADLESS=1`, needs Google Chrome on the agent, selects modules on the ONE shared
config (`paths` / `grep` / `projects`), runs `@setup` first and each `@run:serial-{group}` alone, and takes the `E{n}_URL` /
`A{n}_USER` / `A{n}_PASSWORD` names from the variable groups. It is **not** the story's run report (`TEST-RUN-REPORT` /
`BUG-REPORT` still come from skill 5, 5L or 13), **not** Test Plan outcomes (skill 7), data-changing `[API]` / `[DB]` tests do
not run in it, and a test that passes only after a rerun is reported as a finding for skill 5 / 9. An agent on a tester's own
machine is outside skill 5's worker ceiling and environment lease — prefer a dedicated agent machine, and do not queue the
pipeline while a local run uses the same environment.

### The companion app — Link QC Workbench (not a skill, not in this repository)
`LinkQC-Upload.exe` is a standalone app for testers: a project's test cases, run reports and bugs as pages, upload to
Azure DevOps by fixed REST code (no model, no MCP), review comments, a saved PAT and background Claude Code jobs. It was
"skill 15" in this repository until 2026-11-30 (never released as a skill — the number now belongs to the agent-setup skill above) and now lives in its own project, **LinkQC-Workbench**, which holds copies
of the review-page renderer (skill 3), the run-report renderer (skill 5), the TC hash (skill 5) and the publish decision script (its own since the publish skill was
deleted from this repository on 2026-12-03 — the app is now the only publisher: Test Case work items, `ADO-MAP.md`, suite placement) and
refreshes them from this repository with its `scripts/sync-engines.mjs`. What stays here is the review page's
**Upload to Azure DevOps** button (skills 3 / 4, `html-page.md` §7d): it opens that app through the
`linkqc-upload://` link once the exe has been started on the computer. `/sync-skills` does not install the app.

### find-skills
Helper for discovering and installing community skills from <https://skills.sh/> with
`npx skills find` / `npx skills add`.

---

## Shared conventions

**QA manifest** — `Testing/qa-manifest.json`, written by skill 1 (repair / restructure / new
project, never by audit). Machine-readable structure contract: QA paths, steering file paths,
framework config, documented deviations. Skills 2-11 and 5b read it first and fall back to detection
only when it is missing, telling the user to run skill 1.

**Project learning file** — `Testing/project-learning.md`, created by skill 1 from
`assets/project-learning.template.md`. One tagged plain-English line per fact
(`[module: X] [page: Y] [type: rule|qa|data|env|trick|status|bug]`), an `## Index` of modules,
shared sections (Project Knowledge, Common Flows, UI Knowledge, Test Data, Locale Knowledge,
Automation Tricks) and eleven model sections (skills 1-11 and 5b; the Azure-loop skills 7 to 9 share one) with `Knowledge` and
`Questions and Answers`. Every skill greps it **before asking you anything** and writes back what
it learned; only a **confirmed** answer is written (`(confirmed by user {date})`) and reused —
an unanswered recommendation never is. No secrets, file paths, selectors or code identifiers
ever go in it.

**Open questions** — skills 3 and 4 ask in one shape (`references/open-questions.md`, mirrored):
the exact gap, the affected TC-IDs, the evidence, a recommended answer with its reason, the
alternatives and what stays pending. They never proceed on an unanswered recommendation:
independent work continues, dependent TCs stay in their current state and are listed.

**Steering documents** — `docs/steering/L1-testing-foundation.md` (organization baseline),
`L2-testing-qa-standards.md` (organization implementation standards),
`L3-project-testing.md` (this project's values, stricter constraints, approved exemptions).
One set of **resolution rules**, stated once in `docs/steering/README.md`: L1 is mandatory and
nothing below may weaken it; L2 refines L1; L3 supplies values and may only weaken through an
approved exemption; specs govern business truth, steering governs quality policy, the learning
file overrides neither. L1 and L2 are copied from this repo and never authored by a skill; L3
is a template you fill in.

**Requirement folders** — one folder per User Story:
`Testing/Requirements/[SPEC-{spec-name}/]US-{id}-{kebab-name}/` holding the REQ file and review
(skill 2) and the code-rules export (skill 11). The `SPEC-{spec-name}/` parent appears whenever the
story came from a spec FILE; stories from Azure DevOps, Word or pasted text sit directly under
`Testing/Requirements/`.

**Test-case folders** — `Testing/Manual_Test/TestCases/[SPEC-{spec-name}/]{UserStoryName}/`
holding the TC document, the test-data file, the rendered review page and (Arabic) the strings
sidecar (skill 3, patched in place by skill 4; skill 4 adds `evidence/`), the beautified upload document and `ADO-MAP.md`
(the publisher — the Link QC Workbench app) — mirroring the requirement folder, `SPEC-*` parent included. Skill 5's (and 5b's) reports, logs
and screenshots mirror it again.

**Spec version — an alert, never a gate** — skill 3 / 3L record the spec version in the TC document's
`Source version:` line; skills 4, 4L, 5, 5L, 13 and 9 hash the source again at intake and, when it changed, print
`⚠ Spec changed since these test cases were generated — {source}: recorded {old}, now {new}` in the first and the
final message (the runners also as a `### Deviations` bullet) and continue. A document without the line, a missing
file or a source the skill cannot read is reported `not checked` — never `unchanged`. Nothing is asked, blocked,
reset or re-scored because of it; bringing the test cases in line is skill 3's existing-TC update.

**Human gates** — skill 3's TC document must be approved by a human before skills 5 and 5b
run (or approved / waived in their one approval question); skill 11's findings must be approved by the Product Owner before they become knowledge;
skill 1's restructure needs a confirmed move plan. Publishing to Azure DevOps is **not** a gate:
skill 5 runs locally when the story is not published; the manual CLI run (5b) is **not** a gate for anything
and needs nothing but the approval. Live validation (skill 4) is **not** a gate either:
skills 5 and 5b accept a document whose TCs are all `draft — not app-validated`. The one status
change a skill may make: skill 4, with the reviewer's explicit revision authorization, sets an
approved document back to `PENDING HUMAN REVIEW` — only when it actually changed something.

**Validation states and coverage** — every TC carries one of six states (`validated` /
`enhanced` / `inferred` / `discrepancy` / `not-implemented — pending implementation` /
`draft — not app-validated`, see `references/validation-states.md`); skill 3 writes only `draft`,
skill 4 sets the rest from observation with an evidence stamp (`tool: mcp | cli`), skill 5 carries them forward as
possibly stale. Requirement coverage is computed from the acceptance criteria and the designed
TCs only — "validation alone does not change design coverage; discovering a genuine coverage gap
or updating cases may change it" — and live observation is reported separately as App validation
progress.

**Machine gates** — distinct from the human ones, and enforced by the skill itself: skill 5's
two compliance checkpoints (before execution and on the final code) must both PASS for the
delivered scope — decided by `check.mjs gate` from exactly one result per check for a frozen snapshot and
written to their own gate-record files —, the report set is published only after Checkpoint B passed on those
exact bytes, and the run must be ACCEPTED (no unresolved possible concurrency defect, no test left unstarted by
capacity, a smoke verdict); skill 1's validator never reports PASS for a check that did not run, and neither
does skill 5 — an applicable check that could not be completed is `unresolved` or `N/A` with a
reason, and leaves its gate BLOCKED.

**Credentials** — never in files or logs. Azure DevOps uses `AZURE_DEVOPS_PAT_B64` (cloud) or
`AZURE_DEVOPS_PAT` (self-hosted) — both written by the one user-run PAT script; the app
URL and test users are asked for at run time and stored only as non-secret facts.

**Output language** — every review output (skill 2's review, skill 3's page, skill 4 re-renders)
is English unless the current run's task input asks for another language (`--lang ar` or an
explicit sentence). Nothing else decides it. Application text (quoted labels, messages) stays in
the application's language.

**Project-neutral** — no skill names a customer, product, project or real host; examples use
neutral roles and screens (`Administrator`, `admin.user`, `Open Products`), templates and fixtures
carry placeholders only, and skill 1's validator flags product tokens in the steering files.

---

## MCP servers the skills use

| Server | Used by | Purpose |
|---|---|---|
| Playwright MCP | 5, 6 (live URLs) | live application discovery and automation — skill 3 never uses it; skills 4, 5b and 9 use `playwright-cli` instead, no MCP (skill 9 re-runs automated TCs through skill 5's `run-stage.mjs`) (installed by `/sync-skills --tools`, never a prerequisite for 3b) |
| Azure DevOps MCP | 2, 3, 5, 7, 8, 9, 11 | read User Stories, update automation fields, comment results — cloud (`@azure-devops/mcp`: `wit_*`, `search_workitem`, `testplan_*`) or self-hosted Azure DevOps Server (`@tiberriver256/mcp-server-azure-devops`: `get_work_item`, `search_work_items`, `create_work_item`, `update_work_item`, `manage_work_item_link`; no test plan / suite tools) |
| Azure DevOps attachments MCP (optional, cloud only) | 8, 9 | upload evidence screenshots as Bug attachments (`create_work_item_attachment`, and `delete_work_item_attachment` for a file the skill itself attached in error) — `@tiberriver256/mcp-server-azure-devops` started by `.claude/mcp-launchers/azure-devops-attachments.cjs` against the same cloud organization with the same PAT (derived in memory from `AZURE_DEVOPS_PAT_B64`; no new variable), because the cloud server cannot upload a file from disk; written by skill 1 with every cloud `azure-devops` entry; self-hosted projects need nothing extra; without it attachments stay pending with manual instructions |
| Docx MCP | 2, 3 | read requirement and test-case documents, and write review comments back into them |
| Figma MCP (optional) | link-qc-6-ui-testing | exact design tokens, layer inventory and frame screenshots from Figma links — Figma's hosted server (`https://mcp.figma.com/mcp`, login through `/mcp`, no token in files); without it link-qc-6-ui-testing uses exported screenshots |

Skill 1 writes `.mcp.json` from `assets/mcp.template.json` — the `azure-devops` entry as the
cloud or the self-hosted block per the detected hosting — and validates each server (the
optional `figma` entry only on request; on a cloud project the `azure-devops-attachments` entry and
its launcher always, replaced when outdated — `/sync-skills` never touches either). An Azure DevOps connection or auth failure
(`CONNECT_TIMEOUT`, "anonymous access" `TF400813`, 401, 403) is handled by one shared guide,
`references/azure-mcp-troubleshooting.md` (canonical in skill 1, byte-identical in skills 2, 3, 5,
7, 8, 9 and 11): the skill stops Azure calls and gives you the one fix for the matching row first —
reconnect, full quit + relaunch of VS Code (a reload or `/mcp` reconnect does not reload environment
variables), the 7-step "Set or replace the PAT", or a missing PAT scope. The user-run
`check-azure-devops-pat.ps1` / `.sh` tells the cases apart without revealing the token.

---

## The plugin — one install for the whole organization

The same skills are also delivered as ONE Claude Code plugin, `link-qc`, published to the organization's library —
visible to members of the organization only. A tester installs it once (`/plugin` → *Organization library* →
`link-qc`); it then works in every project.

| | `/sync-skills` (project copies) | the `link-qc` plugin |
|---|---|---|
| Where the skills live | `<project>/.claude/skills/` | the plugin cache on the tester's machine — nothing in the project |
| Skill name | `/link-qc-5-test-run-automation` | `/link-qc:5-test-run-automation` (the plugin ships each skill without the `link-qc-` prefix) |
| Getting a new version | the tester runs `/sync-skills` | the plugin system updates it (automatic for an organization library; `/plugin` otherwise) |
| Told what changed | no | yes — a notice at the next session start, once per update |
| `/sync-skills` | downloads the skills, migrates `.mcp.json`, `--tools` | `/link-qc:sync-skills`: the `.mcp.json` migration and `--tools` only |

**The update notice.** After an install or an update the plugin shows, once, `Link QC plugin updated: 1.0.0 → 2.0.0`
followed by the lines of `plugin/WHATS-NEW.md` for every version the tester has not seen. Nothing is shown again
until the next version.

**One delivery per machine.** A project that still holds `link-qc-*` folders under `.claude/skills/` shows every
skill twice once the plugin is installed, and the project copy is the stale one. Skill 1 (audit) lists those folders
in its `Skill delivery` row; delete them. Skill 1's scripts recognise a plugin install by themselves — they never
download or copy skills into a project then.

**Releasing a new plugin version (maintainers):**

1. Change the skills as usual under `.claude/skills/` (keep writing project paths — the build translates them).
2. Bump `version` in `plugin/plugin.json` — without a bump nobody sees the update notice (the library has its own version counter and delivers whatever is published).
3. Add a `## x.y.z — date` section on top of `plugin/WHATS-NEW.md`: 1 to 8 short lines a tester will understand.
   The build refuses a version without it.
4. `npm run test:plugin`, then `npm run build:plugin` → `~/.link-ai-pro/plugin-build/link-qc/` (outside the repository on purpose — a publish skips git-ignored files; never edit it).
5. Publish that folder to the organization's library — in Claude Code: *"publish the plugin in ~/.link-ai-pro/plugin-build/link-qc to my
   organization"* (it shows the file list and asks before anything is sent; an administrator may have to approve).

---

## Keeping projects up to date

```
/sync-skills                            # all skills + the command itself — asks first, then deletes our skill folders and downloads them fresh
/sync-skills link-qc-5-test-run-automation      # one skill
/sync-skills --dry-run                  # read-only check, nothing copied
/sync-skills --force                    # with the "update only" answer: overwrite locally edited skill files
/sync-skills --tools                    # also install playwright-cli + browser (skills 4, 5b and 9) and Pillow + numpy (link-qc-6-ui-testing, when Python exists) — opt-in
```

The command is a wrapper around `scripts/sync-qa-skills.mjs` (`--check` / `--apply`). It never
touches anything outside `.claude/skills/`, `.claude/commands/sync-skills.md`, the `docx` entry of
`.mcp.json` and — only with `--tools` — the global `@playwright/cli` package, its browser, the
`.playwright-cli/` gitignore line and the `pillow` + `numpy` Python packages; never deletes
local-only files, and skips locally edited files unless `--force` is given.

**Versions.** A versioned skill declares `metadata: version: "x.y.z"` in its `SKILL.md` front-matter (skill
5 so far). `--check` reports `versions[]` — installed vs source and `current` · `update-available` ·
`ahead-of-source` · `not-installed` · `pre-versioning` · `unversioned` — and `/sync-skills` shows
`installed → source` per skill; skill 1's `validate-setup.mjs` lists the installed versions and turns the
`Skills current` row WARN when one is behind. What changed between versions is in `CHANGELOG.md`.

**Clean replace, after confirmation.** `/sync-skills` (and skill 1 in repair / restructure / new-project
mode) runs `--check` first and asks once: *this sync deletes the Link QA skill folders and downloads fresh
copies — if you enhanced or edited any Link skill, those changes are removed and replaced with the new
version* (it lists every edited or extra file that will disappear, and the other skills it keeps).
**Replace** → `--apply --replace --yes` · **Update only — keep my edits** → the in-place update above ·
**Cancel** → nothing changes. Only our folders (`lib.mjs` `SKILLS` + the legacy `SKILL_RENAMES` names) and
`.claude/commands/sync-skills.md` are deleted and re-downloaded; your own skills, other commands, `.mcp.json`,
`.gitignore`, `Testing/`, `docs/` and settings are never deleted. The script refuses `--replace` without
`--yes`, so the question cannot be skipped.

**Upgrading a project set up before September 2026:** run `/sync-skills` (it migrates
`.claude/Skills` to `.claude/skills` and, once each replacement is in place, removes the skill folders that
carried the pre-`link-qc-N` names — `1-generate-update-testing-structure` … `qc-ui` — reporting them as `legacy-removed`), then `/link-qc-1-generate-update-testing-structure audit` to see
what changed, then `repair`. Repair renames the learning-file headings
of earlier releases to the current numbering (`lib.mjs` `LEARNING_LEGACY_HEADINGS`: e.g. `### Publish Model (skill 5)` / `(skill 4)`
→ `(Azure DevOps)`, `### CLI Validation Model (skill 3c)` → `(skill 4)`, `### Automation Model (skill 6)` → `(skill 5)`, `### UI Visual QA Model (skill qc-ui)` → `(skill 6)`),
adds the missing model sections (including `### Azure Sync Model (skills 7 to 9)`) and the `Testing/UI-Testing/` folder, seeds the steering README with the single resolution rule
set, and writes the manifest. TC documents written before the design / validation split (no
`Scope` / `Generated` / `Stage` lines, no frozen anchors) still render and are still patchable by
skill 4 — the renderer lists the accommodations under `compatibility[]` and no skill rewrites an
old document into the new shape on its own. Skill 3b (live validation through the Playwright MCP) was retired:
`/sync-skills --apply` removes its folder once skill 4 is in place, skill 4 re-validates the TCs that carry
a 3b stamp, and an old `### Validation Model (skill 3b)` learning section is still read.

**Renumbered 2026-12-03.** The publish skill (`link-qc-4-publish-test-cases-azure`) was removed — publishing to Azure DevOps is done by the Link QC Workbench app; `/sync-skills` never downloads it again and removes its folder from a project on the next sync. The validator is skill 4 now (`link-qc-4-validate-manual-test-cases-cli`; it was skill "3c") and each lite twin carries its main skill's number + `L` (`link-qc-3L-…`, `link-qc-4L-…`, `link-qc-5L-…`); a project's old folders are removed once the renamed ones are in place. Repair renames the learning-file headings (`### CLI Validation Model` → `(skill 4)`, `### Publish Model` → `(Azure DevOps)`), and a TC document stamped by the validator under its old number still renders.

---

## Contributing

Edit the skill in this repository, keep `SKILL.md` and `INPUT.txt` in step, and update
`scripts/lib.mjs` (`SKILLS` and `LEARNING_MODEL_SECTIONS`), skill 1's references and
`assets/project-learning.template.md`, `sync-skills.md`, `CLAUDE.md` and this README when a
skill is added or renamed. Skill front-matter needs `name`, `description` (this is what triggers
the skill — keep the trigger phrases) and, where useful, `argument-hint`. Skills with side
effects set `disable-model-invocation: true`. A versioned skill bumps `metadata.version` in the same
change: **MAJOR** when a consumer must change something or an existing delivery stops passing (a
removed or renamed flag, script, output file or schema, stricter gate semantics, a newly required input
or MCP server), **MINOR** for a backward-compatible capability, **PATCH** for wording, token trimming,
pointer fixes or a script fix with unchanged contracts; the CHANGELOG entry names the new version. Commit, push to `main`, and every project picks
the change up on its next `/sync-skills`.

**Mirrored files.** Skills 3 and 4 share the renderer, its self-test and fixtures, the page
template and four references (`learning-file.md`, `html-page.md`, `validation-states.md`,
`open-questions.md`) as **byte-identical copies** in the two folders — `/sync-skills` copies one
skill folder at a time, so none may import from another. Edit all copies; each carries a
MIRROR banner, `scripts/fixtures/MIRROR.md` lists the comment-free ones, and self-test case 0
sha256-compares every mirrored path against every sibling that is present. The **report shell**
(`assets/report-shell.template.html`, the one general HTML page) and the renderers' "report-shell
kit" block are shared four ways, by skills 3, 4, 5 and 5b: skill 3's case 27 and skill 5's run-report
cases 26 and 28 compare them. Skills 5 and 5b share the run-report renderer, its harness, `scan-lib.mjs`,
both templates and the run-report fixtures the same way (byte-identical, MIRROR banners, checked by skill
5's case 28 and by the 5b copy); only `selftest-manual-run.mjs` and `fixtures/manual-run/` are 5b's own.
Skill 5 holds the one copy of
`scripts/tc-hash.mjs` (the canonical TC hash; CANONICAL banner) and its harness asserts the golden hash for the fixture.

Scripts are zero-dependency ESM, Node ≥ 18, and return their result as a JSON payload. The
reporting scripts are read-only and always exit 0 (`--strict` on skill 5's validator and on the
two renderers is the opt-in exception, for CI); the renderers write only behind `--write` (skill
3's also `--write-skeleton`); skill 5's `run-stage.mjs` is the one runner — it starts the consumer
project's Playwright (through `ledger-exec.mjs`, inside the machine-wide capacity ledger of `capacity.mjs`),
writes only under the story's `artifacts/` and the coordination directory, and appends to the run's progress
log; skill 5's `check.mjs` starts only the consumer's own type checker / linter (within the compliance limit)
and writes under `artifacts/checks/` and the `.runs/` gate records; `run-data.mjs` writes the drafts and — only
after Checkpoint B PASS — publishes them; every `selftest*.mjs` is a test harness and exits non-zero on
mismatch by design. After changing skill 5's validator, run-stage / watchdog / impact / capacity / dispatch /
check / run-data / coverage / parallel-plan scripts or run-report renderer / template (mirrored in
5b), or the review-page renderer / template in skills 3 and 4, run the self-tests:

```bash
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-watchdog.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-config-inventory.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-tc-hash.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-run-stage.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-impact.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-scratch.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-references.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/cli-heal.mjs start|record|status --results-root <story folder> [--cwd <automation root> --tc <TC-ID>] [--result fixed|skipped …] [--pretty]
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-cli-heal.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-profile-run.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-check.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-run-data.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-coverage.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-capacity.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-parallel-plan.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-dispatch.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-redact.mjs --pretty
node .claude/skills/link-qc-5-test-run-automation/scripts/selftest-api-db.mjs --pretty      # real Playwright (QA_PLAYWRIGHT_DIR); NOT_RUN (exit 3) without one is not a pass
node .claude/skills/link-qc-1-generate-update-testing-structure/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-13-test-run-manual-cli/scripts/selftest-run-report.mjs --pretty
node .claude/skills/link-qc-13-test-run-manual-cli/scripts/selftest-manual-run.mjs --pretty
node .claude/skills/link-qc-3-generate-manual-test-cases/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-4-validate-manual-test-cases-cli/scripts/selftest.mjs --pretty
node .claude/skills/link-qc-16-azure-classic-playwright-pipeline/scripts/selftest.mjs --pretty   # PAT discovery, repo inspection, placeholder-only scan — no network
```

The optional Azure loop after publishing / automation is: suite placement by the publisher (the Link QC Workbench app) → link-qc-7 (outcomes → one Test Plan run) → link-qc-8 md-to-azure (defects) → link-qc-8 azure-to-md (developer states, retest candidates) → link-qc-9 (retest; push rules inline) → link-qc-8 md-to-azure again for manual local changes. These steps gate nothing. All three use the Azure DevOps MCP only; link-qc-7 needs the cloud server's test-plan tools and reports NOT_RUN when missing; link-qc-9 never uses the Playwright MCP — it re-runs automated TCs through skill 5's runner and retests the rest through playwright-cli, and it is the one skill that updates the latest run-report phase in place. `ADO-BUG-MAP.md` lives beside `ADO-MAP.md` in TestCases, never at the report root.
