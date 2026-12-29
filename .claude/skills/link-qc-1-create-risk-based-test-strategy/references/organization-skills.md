# Suite skills and suite inputs

The organization's QA suite (`link-qc`) that this skill belongs to. The tables are a starting point, not proof: read an installed skill's own instructions before relying on it, and take the suite version from the session (the plugin list, or the skill folders under `.claude/skills/`), never from this file. Update this file when a skill is added, renamed, or retired.

**Contents:** 1 What each skill does · 2 Files the suite already wrote · 3 Rules · 4 Commonly used tools · 5 Deprecated tools

## 1. What each skill does

| Skill | What it does | Use it for | Limits to plan around |
|---|---|---|---|
| link-qc-0-setup-qa-project-foundation | Audits or sets up the Testing folder, steering documents, Playwright, MCP servers, the learning file, and the manifest | Project setup before the other skills | Run by the user, once per project and again when the setup drifts |
| link-qc-2-review-requirements-for-testability | Reviews requirements and acceptance criteria; writes the requirement file, the review, and clarification questions | Static review (Initiation) | Never edits the requirement |
| link-qc-3L-design-manual-test-cases-lite | Designs manual test cases with their test data from a specification, design only (no browser) | Test case design | Fixed output format with no field for TA IDs: trace through its `Requirement` field. Reads the plan: priority and gaps (5.1), expected coverage (1), accounts and data (4), journeys (6); the specification wins over the plan |
| link-qc-5.1-validate-test-cases-live-in-app-lite | Walks every test case in the running application and corrects it | Test case validation (optional) | Needs playwright-cli and a running application. Always walks every test case |
| link-qc-5.2-automate-and-run-playwright-tests-lite | Turns test cases into Playwright tests, runs smoke, positive, and negative stages, and writes a run report and a bug report; on the tester's PC or on the team's Azure pipeline | UI automation, API and database checks through the project's own client, regression | Needs approved test cases, or a one-time yes. A data-changing API or database step never runs in a pipeline |
| link-qc-13-run-manual-tests-with-playwright-cli | Runs every test case in a browser without scripts and writes the run report page; judges AI assistant replies by a rubric | Manual test runs | Needs playwright-cli. Report only |
| link-qc-6-audit-ui-against-design | Compares one screen with its design, or with tokens, consistency, WCAG rules, and right-to-left behavior when there is no design; includes breakpoints and an automated accessibility pass | Design review, responsive and visual checks | Per screen. The accessibility pass is automated rules plus heuristics, not a full audit; it does not prove WCAG Level AA conformance |
| link-qc-8-retest-fixed-bugs | Retests fixed bugs in the running application through playwright-cli, then closes or reopens them | Retesting | Azure DevOps only. The bug must already be in Azure DevOps |
| link-qc-9-check-spelling-and-grammar-arabic-english | Checks the interface text for spelling, grammar, punctuation and style in Arabic, English, or both, from the code first and from the running site when the code has no text; also lists translation gaps | Content review: spelling and terminology, localization | Findings are judgment. No SEO checks. Read-only on the code |
| link-qc-10-audit-implementation-vs-requirement | Checks the code against the requirement | White-box review | Needs access to the code |
| link-qc-11-find-undocumented-business-rules | Lists rules the code enforces but the specification omits | Requirement gaps | Needs access to the code. Its findings need product owner approval |
| link-qc-15-setup-azure-devops-self-hosted-agent | Turns a Windows machine into a build agent | Pipeline setup | Windows only |
| link-qc-16-create-azure-classic-playwright-pipeline | Creates the classic pipeline that runs the Playwright suite | Regression in CI, with a gate before Production | Azure DevOps only |
| Link QC Workbench (an application, not a skill) | Shows test cases, run reports, and bugs as pages; publishes test cases to Azure DevOps, places them in a Test Plan suite, and uploads bugs | Test case publishing and defect reporting | Azure DevOps only. Run by a person, not by a skill |

`link-qc-12-adhd-friendly-chat-output` and `link-qc-14-visualize-plan-as-html` only format chat and plan pages, so they are not planned as testing capabilities.

No skill publishes test results to a test plan. Plan it as a manual activity, or as a gap.

## 2. Files the suite already wrote (read-only)

Paths come from `Testing/qa-manifest.json`; the ones below are the defaults. A file that does not exist is not a gap. Never edit any of them. Content rule 1 in `SKILL.md` applies to all of them: bugs, potential bugs, test case statuses and test results in these files are never rating evidence, a risk, or a number in the documents.

| Written by | Files | Use in the strategy |
|---|---|---|
| Setup (skill 0) | `docs/steering/` L1, L2, L3 and its `README.md` | The project's testing standards (SKILL.md step 1) |
| Skill 2 | `Testing/Requirements/[SPEC-{name}/]US-{id}-{name}/REQ-{id}-{name}.md`, `US-{id}-review.md`, and a specification's `SPEC-REVIEW-SUMMARY.md` | Requirement and acceptance-criteria IDs, in the form every later skill uses. Review findings are evidence of unclear or risky requirements (a likelihood driver). Its open questions are cited, not asked again |
| Skill 11 | `US-{id}-code-rules.md` beside the requirement file | Rules the specification omits: a complexity driver and a requirement gap |
| Skill 10 | `Testing/White_Box_Testing/.project-profile.md` and its analysis reports | Architecture and integrations when there is no architecture design; its findings are not used |
| Skills 3L and 5.1 | `Testing/Manual_Test/TestCases/[SPEC-{name}/]US-{id}-{name}/TEST-CASES-{feature}.md` and `TEST-DATA-{feature}.md` | Existing coverage to reuse (Plan 5.3). Data IDs are per story, so cite them as `{story} D{n}`. Match by requirement and content, never by result |
| Skills 5.2, 13, and 8 | `Testing/Automation/reports/[SPEC-{name}/]US-{id}-{name}/TEST-RUN-REPORT-{feature}.md` | Recorded run times only (a basis for the estimates in Plan 9.4). Do not read `BUG-REPORT-{feature}.md` or `ADO-BUG-MAP.md` |
| Skill 6 | `Testing/UI-Testing/Coverage-Index.md` and its reports | Which screens were already audited, not their bugs |

## 3. Rules

1. List the organization plugins and versions visible in this session (for example, from the skill list or a plugin search tool). Use the newest version, and never mix versions of the same skill. In a project that holds copies of the skills, the installed skills are the folders under `.claude/skills/`.
2. Record each relevant skill as **Installed** (its instructions were read), **Available** (in the library, not installed), or **Not verified** (known only from this file). When no plugin information is visible in the session, use Not verified and say so.
3. Mark a skill that is not installed as Proposed and ask the user to enable it. Do not install it.
4. Prefer a suite skill that covers the objective over a project, user, or external one. Record the reason for any exception. The suite has one skill per job, so never plan two for the same responsibility.
5. If an input or the user states that the project uses Jira or another tool instead of Azure DevOps (the default), record a gap for publishing test cases, uploading bugs, and retesting, because the Workbench application and skill 8 work with Azure DevOps only.
6. Record a gap when a Required testing type has no suite skill. None is dedicated to performance, load, security, accessibility conformance, SEO, UAT documents, or publishing results to a test plan. Accessibility is covered only partly, by skill 6; content review by skill 9 (spelling and grammar, not SEO).
7. Record a gap in Strategy 15, not a project risk, for each Required activity whose skill is missing, not installed, or does not work with the project's test management tool.
8. Other organization plugins visible in the session (for example, ones that generate requirement IDs or keep a clarification register) are candidates when requirement IDs or a clarification register are missing. They are Not verified until their instructions are read.
9. In the run sheet (plan section 8.1), write a skill's name exactly as this session lists it.

## 4. Commonly used tools

The organization's Test Strategy Template names these as examples. They are not mandatory. Include one only when a TA row needs it, and mark it Proposed until the user authorizes it.

| Tool | Typical use |
|---|---|
| AppScan | Security testing |
| Lighthouse | Performance testing |
| JMeter | Load testing |

## 5. Deprecated tools

Never recommend, plan, or mention these in any output, including the rejected options in Appendix A. This holds even when the template or a project document names them. If an activity is left without a tool, use a suite skill that covers it (spelling: skill 9), plan it manually, or record a gap; do not pick a replacement without checking its fit.

- Screaming Frog
