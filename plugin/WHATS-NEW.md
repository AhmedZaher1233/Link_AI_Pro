# What's new — Link QC plugin

Release notes FOR TESTERS. The plugin shows them once, at the next session start, to everyone who installed or
updated it (`hooks/whats-new.mjs`). Rules for maintainers — `build-plugin.mjs` refuses to build when one is broken:

- one section per plugin version, newest first, heading `## x.y.z — YYYY-MM-DD`;
- the first section is the `version` of `plugin.json`;
- 1 to 8 bullets a section, one line each, plain words: what a tester will notice or must do — not how it was built.

The full technical history is `CHANGELOG.md` in the source repository.

## 5.1.0 — 2026-12-29

- Skill 4 (plan and run all tests for a spec) now shows its plan as an ordered task list; each task names the skill that does it.
- Test cases it finds in the code are shown in the plan. When you approve, they are added to your TEST-CASES file; the status of the file does not change.
- The plan is checked against every row of the test strategy that belongs to your spec, and shows where it differs and why.
- When the plan sees something better than the strategy, it proposes the change. Approving the plan updates the detailed testing plan; an approved strategy stays approved.
- Skill 4 no longer asks for approval to create test data on a test or staging environment. On Production it still changes nothing.
- Skill 1 (test strategy) now asks once for project facts: environments, test data, timeline, team, customer approval, exclusions and UAT. "Not known" is a valid answer and becomes an open risk where it matters.
- Its risk list holds project risks only, each with evidence, an action, an owner and what closes it. Items dropped before QC Lead approval are removed from the documents. An older strategy is moved to this layout on its next run.

## 5.0.0 — 2026-12-23

- New numbers, type the new names: 0-setup-qa-project-foundation (was 1), 5.1-validate-test-cases-live-in-app-lite (was 4L), 5.2-automate-and-run-playwright-tests-lite (was 5L) and 8-retest-fixed-bugs (was 9). They work as before; your test cases, reports and test data need no change. Numbers 4 and 9 are now new skills, see below.
- New skill 1-create-risk-based-test-strategy: it writes the project's test strategy and detailed testing plan in `Testing/Test-Strategy/` from the specification, with all its questions and assumptions in a separate `questions-and-assumptions.md`. It is optional and blocks nothing. The helper skill testing-strategy is removed.
- When that plan is in the project, 3L uses it as input: priority (shown in Tags), expected coverage, test data and journeys; the spec wins when they differ. Skills 2, 5.1, 5.2, 8 and 13 work Critical first. With no plan all work as before.
- The tests of skill 5.2 now create the records they need and remove them, so they no longer depend on data already in the environment. On staging this needs your approval; on production those test cases are skipped. Run skill 5.2 again on a story to change its older tests.
- New skill 9-check-spelling-and-grammar-arabic-english: it checks the Arabic and English text of the application for spelling and grammar mistakes. It asks the language first, reads the text from the code, and opens the site only when the code has no text.
- New skill 4-plan-and-run-all-tests-for-a-spec: it plans all tests of one spec, waits once for your approval, then runs 13, 5.1 and 5.2 in parallel without asking and writes one report. The plan warns when the strategy says another spec must be tested first, or not at the same time. After the line "You can leave now" you can leave the machine.
- The same skill 4 grows the strategy's end-to-end journeys spec by spec and asks to run one when its last spec is in (`--journeys iteration` or `project` runs them all). It also reads the developers' unit tests and leaves out form validation cases they already cover, listed by name.
- 13-run-manual-tests-with-playwright-cli and the lite skills 3L, 5.1 and 5.2 take `--unattended` (with `--answers <file>`): they ask nothing and report every default they used. Without the flags they work as before. The lite files grew: 3L 16,746 to 17,314 bytes, 5.1 16,151 to 17,840, 5.2 19,498 to 22,685.

## 4.0.0 — 2026-12-23

- Removed skills: 3-design-manual-test-cases, 4-validate-test-cases-live-in-app, 5-automate-and-run-playwright-tests, 7-publish-test-results-to-azure-test-plan and 8-sync-bugs-with-azure-devops. They are no longer in the `/` list.
- Design test cases with 3L-design-manual-test-cases-lite, validate them live with 4L-validate-test-cases-live-in-app-lite and automate with 5L-automate-and-run-playwright-tests-lite. Your test cases, test data, reports and learning file need no change.
- No skill makes the HTML review page of the test cases any more; open them in the Link QC Workbench app. 3L and 4L write the markdown files only.
- To change test cases, run 3L again with your corrections; the `--revision` option is gone.
- Bugs go to Azure DevOps with the Link QC Workbench app (Upload bugs). Nothing sends test results to an Azure Test Plan any more.
- 9-retest-fixed-bugs now retests every bug in the browser (playwright-cli); it no longer re-runs automated tests.
- 16-create-azure-classic-playwright-pipeline: running skill 5 on the pipeline is removed. 5L runs on the pipeline as before.
- 13-run-manual-tests-with-playwright-cli still writes the HTML run report.

## 3.1.0 — 2026-12-22

- 3L-design-manual-test-cases-lite now writes test cases in simple, short English: short titles, one check per step, no requirement IDs inside the steps. Coverage and file format are the same.
- 5L-automate-and-run-playwright-tests-lite now asks everything at the start. When it says "All questions answered — you can leave", it asks nothing more until the report; keep the PC on and awake.
- 5L: anything unclear during the night skips only that test case and is listed in the report with its reason.
- 5L changes data by default on a QC / test environment (create, edit, delete — only what the test cases describe). Add `--allow-data-changes none` to stop that; staging still asks, production never.
- 5L can run with no questions at all, e.g. started by a job: `--pipeline --approve --env-class test`.
- 5L can now run on your team's Azure DevOps pipeline instead of your PC: it asks once, or use `--run-on azure`. It pushes your test files to your own branch and brings the results back into the same report.
- 5-automate-and-run-playwright-tests can run on that pipeline too (`--run-on azure`), with the same checks and HTML report. Your own branch is not changed; it uses a temporary branch `qc-run/…`.
- 16-create-azure-classic-playwright-pipeline: one pipeline per environment for the whole team; a pipeline you already have needs one update by this skill before 5L or 5 can use it.

## 3.0.0 — 2026-12-16

- Every skill has a new name that says what it does, e.g. `/link-qc:5-automate-and-run-playwright-tests` (was `5-test-run-automation`); the numbers are unchanged.
- New names: 1-setup-qa-project-foundation · 2-review-requirements-for-testability · 3-design-manual-test-cases · 3L-design-manual-test-cases-lite · 4-validate-test-cases-live-in-app · 4L-validate-test-cases-live-in-app-lite.
- 5-automate-and-run-playwright-tests · 5L-automate-and-run-playwright-tests-lite · 6-audit-ui-against-design · 7-publish-test-results-to-azure-test-plan · 8-sync-bugs-with-azure-devops · 9-retest-fixed-bugs.
- 10-audit-implementation-vs-requirement · 11-find-undocumented-business-rules · 12-adhd-friendly-chat-output · 13-run-manual-tests-with-playwright-cli · 14-visualize-plan-as-html.
- 15-setup-azure-devops-self-hosted-agent · 16-create-azure-classic-playwright-pipeline.
- Type the new name (or pick it from the `/` list); the old names no longer exist. Your project files, reports and learning file need no change.

## 2.1.0 — 2026-12-15

- New skill `testing-strategy` (from Anthropic): ask "test strategy for …", "test plan" or "what tests do we need" to get a test plan with test types, coverage targets and example cases.

## 2.0.0 — 2026-12-10

- The skills now arrive and update with this plugin. Delete old `link-qc-*` folders from a project's `.claude/skills/` — skill 1 (audit) lists them — or every skill shows twice.
- Skill names and numbers changed: a skill is now `/link-qc:{number}-{purpose}` (no second `link-qc-`), e.g. `/link-qc:5-test-run-automation`; live validation is skill 4 (was 3c); the Playwright-MCP validator 3b is retired.
- Removed: the publish skill (publishing test cases to Azure DevOps is done by the Link QC Workbench app) and `skill-quality-review`.
- New skills: the lite twins 3L / 4L / 5L, the manual run through playwright-cli (13), the visual planner (14), the Azure DevOps self-hosted agent (15) and the Classic pipeline for the automation (16).
- A test-case document now records the version of its spec; skills 4, 5, 9 and 13 warn — never block — when the spec changed since.
- Skill 5 (automation) runs differently: one message per finished stage, workers chosen automatically, a failure beside other tests re-checked alone, a re-run of only what a fix touched, and API / DB test cases.
- Skill 5 asks at the start of a run which report and screenshots you want; the default keeps screenshots of failed test cases only.
- New command `/link-qc:sync-skills`, in place of a project's `/sync-skills`: it never downloads skills — it only fixes the Word MCP entry of `.mcp.json` and, with `--tools`, installs playwright-cli.

## 1.0.0 — 2026-10-27

- First release of the Link QC skills as a plugin.
