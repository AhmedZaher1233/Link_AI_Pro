# What's new — Link QC plugin

Release notes FOR TESTERS. The plugin shows them once, at the next session start, to everyone who installed or
updated it (`hooks/whats-new.mjs`). Rules for maintainers — `build-plugin.mjs` refuses to build when one is broken:

- one section per plugin version, newest first, heading `## x.y.z — YYYY-MM-DD`;
- the first section is the `version` of `plugin.json`;
- 1 to 8 bullets a section, one line each, plain words: what a tester will notice or must do — not how it was built.

The full technical history is `CHANGELOG.md` in the source repository.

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
