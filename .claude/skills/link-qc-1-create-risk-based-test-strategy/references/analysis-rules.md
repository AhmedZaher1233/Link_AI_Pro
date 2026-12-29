# Analysis rules

Work through these in order during step 4 of `SKILL.md`. Risk-Based Testing drives every part: part 2 rates the risk, and parts 3 to 12 turn the rating into depth, effort, order, and visibility. Each part names its output and the document that holds it: **Strategy** (`test-strategy.md`) or **Plan** (`detailed-testing-plan.md`). Questions (Q) and assumptions (A) are written only in `questions-and-assumptions.md`. Section numbers match the templates.

**Contents:** 1 Testing types · 2 Risk analysis and prioritization · 3 Levels, approach, and test depth · 4 End-to-end scenarios · 5 Effort optimization · 6 Manual and automation strategy · 7 QC and Development responsibilities · 8 Environments and test data · 9 Tools and skills · 10 Project risks and dependencies · 11 Coverage, traceability, and risk visibility · 12 Execution sequence and activities · 13 Entry and exit criteria

## 1. Testing types (what to test)

Do not choose tools, levels, or techniques yet.

| Group | Testing type | Covers |
|---|---|---|
| Static | Static review | Requirements and design review for testability, ambiguity, and consistency; design against requirements; re-review after customer comments |
| Functional | Functional | Business rules, validations, positive and negative scenarios, boundaries, calculations, workflows, permissions, state transitions |
| Functional | UI and user experience | Behavior, forms, rendering, layout, navigation, visual consistency |
| Functional | API | Endpoint behavior, request and response validation, authentication, authorization, error handling |
| Functional | Integration | Service communication, data mapping, external systems, failure handling |
| Functional | End-to-end | Critical journeys, cross-module workflows, multi-role approvals, send-back and resubmission |
| Functional | Regression | Existing functionality affected by changes, shared components, critical journeys |
| Functional | Data integrity | Persistence, consistency, relationships, calculations |
| Functional | Localization | Languages, right-to-left layout, translations, resource files, date, number, and currency formats |
| Functional | Content review | Spelling, terminology, resource files, and SEO for public portals |
| Functional | Exploratory | Complex interactions and areas that need human investigation |
| Functional | Acceptance | UAT preparation and run on staging; verification and regression on live |
| Non-functional | Security | Authentication, authorization, input validation, sensitive data, applicable vulnerability risks |
| Non-functional | Performance | Response time, load, stress, scalability, reliability, against defined targets |
| Non-functional | Accessibility | Conformance to WCAG Level AA, or to the standard an input states, and assistive technology |
| Non-functional | Compatibility | Supported browsers, devices, operating systems, viewports, responsive behavior |

For each scope and candidate type, decide **Required**, **Recommended**, **Not Applicable**, or **Needs Clarification**. Judge by business criticality, complexity, user exposure, integrations, data sensitivity, explicit requirements, and the impact of failure. Do not apply every type to every scope.

- Give every Not Applicable decision a one-line reason.
- Always state an explicit decision for performance, security, and accessibility.
- A type can be Required while its target is missing. For example, performance is Required for a high-traffic portal, but the response time target is an open question. Do not invent targets, standards, or thresholds.
- Accessibility is measured against WCAG Level AA unless an input or the user states another standard. A missing standard is never a reason for Needs Clarification. Choose Not Applicable only when the scope has no user interface or an input excludes accessibility.

**Outputs**

- **Strategy 11.3 and 11.4:** one decision per testing type for the whole project (functional types in 11.3, non-functional in 11.4), with the reason. No requirement IDs here.
- **Plan 1, Testing Requirements Matrix:** grouped by scope. Every in-scope acceptance criterion appears in at least one row, or is listed as a gap. Combine criteria that share a testing objective into one row instead of writing a row per criterion. The Priority cell is filled from part 2.

| ID | Specification / Scope | Requirement IDs | Testing Type | Applicability | Expected Coverage | Priority | Source / Confidence |
|---|---|---|---|---|---|---|---|

## 2. Risk analysis and prioritization

This part rates testing requirements and scenarios. Project risks use their own scale (part 10).

Rate every Required or Recommended TR row, and later every E2E scenario, on three factors. Each rating cites its evidence (constraint 6 in `SKILL.md`). Ratings derived by you from cited facts are labelled with one shared `A-###` per basis; ratings with no evidence at all are "To be rated" with a Q-ID.

**Business impact**: what is lost if this fails in production.

| Rating | Evidence that supports it |
|---|---|
| High | The feature is the core purpose of the release; decisions, money, legal obligations, or restricted data depend on it; senior or many users rely on it; no workaround |
| Medium | Important, but a workaround exists or few users or a secondary flow are affected |
| Low | Cosmetic, rarely used, or convenience only |

**Failure likelihood**: how likely a defect is. Look for these drivers in the inputs:

- complexity: many rules, calculations, states, roles, or combinations;
- change: new or customized (vs inherited and unchanged);
- integrations and dependencies on other services, teams, or data;
- requirement clarity: open questions, contradictions, late changes;
- new technology or platform for the team;
- schedule pressure on the build.

Existing bugs and test results are not drivers (content rule 1 in `SKILL.md`).

High: several drivers apply, or one applies strongly (for example a multi-role state machine with send-back). Medium: one or two drivers apply moderately. Low: no driver applies and the area is simple, unchanged, or already well covered.

**Consequence of failure**: how bad a failure is when it happens.

- **Severe:** data corruption or loss; security or privacy breach; wrong data given to decision makers; legal or financial error; a critical business workflow blocked with no workaround.
- **Moderate:** wrong but detectable result, or degraded workflow with a workaround.
- **Minor:** cosmetic or easily noticed and corrected.

**Risk exposure → priority**

| Impact \ Likelihood | High | Medium | Low |
|---|---|---|---|
| **High** | Critical | High | Medium |
| **Medium** | High | Medium | Low |
| **Low** | Medium | Low | Low |

Overrides, applied after the matrix:

- **Consequence floor:** a Severe consequence makes the item at least High.
- **Release blocker:** an item the specification or the user calls release-blocking is Critical.
- **Protected areas:** access control on restricted data, and data integrity of data used for decisions, are at least High.

A TA row takes the highest priority of its linked TR rows. An E2E scenario is rated on its own, as a journey. A test level is prioritized through its TA rows. Do not justify TA priorities separately.

**Outputs**

- **Plan 2, Risk-Based Prioritization:** one row per TR and per E2E.

| Item (TR / E2E) | Business impact | Failure likelihood (drivers) | Consequence | Exposure | Override | Priority | Justification | Evidence |
|---|---|---|---|---|---|---|---|---|

  The justification is one or two sentences linking the ratings to the business effect. Evidence cites spec IDs, review findings, user statements, code, or R-IDs.
- **Strategy 11.1:** the method above in summary (factors, matrix, overrides). No per-item ratings.
- **Strategy 11.2:** the high-level priorities: which areas are Critical, High, Medium, and Low, by area name, without per-item justification.

## 3. Levels, approach, and test depth (how to test)

Every Required or Recommended TR row maps to at least one TA row. For each, ask:

- What exactly must be proven, and which level proves it reliably?
- Can it be proven without opening the UI?
- Can an existing test, skill, agent, or utility do it?
- Can CLI or MCP do it without a new script? Would a new script pay back its maintenance?
- Does it need integration or a complete end-to-end run? Is manual exploration better?
- In which environment and project phase must it run?

Use the lowest level that reliably proves the requirement. Prefer API over UI automation when both give the same evidence, and keep UI automation for UI behavior and selected journeys. CLI, MCP, and AI agents are not automatically better than reusable scripts. When two approaches give equal evidence, choose lower maintenance, then shorter run time.

Group the rows under the organization's four test levels. State which levels are in scope, with a reason for any that is not.

| Test level | What belongs here | Black-box or white-box | Recommended owner |
|---|---|---|---|
| Unit | Isolated business logic, calculations, components | White-box | Development |
| Integration / API | Endpoints, service communication, data mapping, database checks | Black-box through the interface; white-box where code or database structure is used | QC, or Development where assigned |
| System | UI, end-to-end, regression, compatibility, localization, performance, security, accessibility on the integrated build | Black-box | QC |
| UAT support | UAT scope and document, a run on staging before delivery, support for customer testing, retesting | Black-box | QC supports; the customer accepts |

- List static review separately, before these levels, as its own group with the level "Static". Black-box and white-box do not apply to it.
- Record black-box or white-box in the Testing Approach column of every other TA row.
- Plan white-box work only where the code is accessible, and name who does it. If the code is not accessible, say that QC testing is black-box only and record the effect as a gap in Plan 10.1.

**Test depth per priority.** Effort follows risk. Apply this depth to every TA row by its priority; a lighter depth for a Critical or High item is a reduction (part 5) and needs equivalent evidence.

| Aspect | Critical | High | Medium | Low |
|---|---|---|---|---|
| Test design | Positive, negative, boundary, state transitions, role combinations | Positive, key negatives, boundaries | Positive and main negative | Positive or smoke, or an exploratory charter |
| Levels | Lowest reliable level plus a system or end-to-end confirmation | Lowest reliable level plus a system check | One level | One level |
| Browsers and devices | All confirmed ones | Primary plus those with known rendering risk | Primary | Primary |
| Regression | Every build or test cycle | Every release candidate | When the area or its dependencies change | Sampled |
| Retest after a fix | Fix plus the surrounding scenario | Fix plus related checks | Fix | Fix |
| Automation | First candidates | Next | When stable and cheap | Rarely |
| Order | First | After Critical | After High passes | Last, time-boxed |

**Outputs**

- **Strategy 11.1:** the depth table (philosophy); **Strategy 11.5:** the level table above, filled for this project.
- **Plan 3, Test Level Allocation:**

| ID | Testing requirement | Requirement IDs | Test Level | Testing Approach | Tool / Framework | Environment | Priority | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|

- Tool / Framework names the tool or the skill ID (`S-###`) for every automated, CLI, MCP, or agent row.
- Status is **Ready** only when none of its linked open questions is blocking. Otherwise it is **Needs Clarification**, with the Q-ID. Later stages act only on Ready rows. When only part of a row can start, split it into two rows, so that Ready always means the whole row.
- Unit rows use "Development build" as the environment.
- When the owner is not known, write "To be assigned" with the Q-ID.
- A TA row of an end-to-end testing requirement names its E2E IDs in the Testing requirement cell.

## 4. End-to-end scenarios

Select end-to-end tests only for high-value journeys, multi-step approvals, cross-module operations, and important integrations. Large end-to-end suites are slow and fragile. Every Critical business workflow is covered by at least one scenario.

**Strategy 11.6, End-to-end testing approach (high level, no scenarios):** which kinds of journeys are covered and why, the roles and systems they cross, the environment, manual or automated and when, and how scenarios are kept few. Link to Plan 6.

**Plan 6, Detailed End-to-End Scenarios:** one row per journey. Its priority and justification are in Plan 2.

| ID | Scenario | Roles in order | Journey (main steps and checkpoints) | Requirement IDs | Test data (Plan 4 items) | Priority | Linked TA | Status |
|---|---|---|---|---|---|---|---|---|

- Steps are business steps and checkpoints ("the approver approves the request → the report shows the data"), not UI clicks. Test cases are written later from them.
- **This table is a contract:** skill 4 reads it as the project's only list of journeys. Keep the columns. Number the main steps (`1. … 2. …`), each with its checkpoint, and name every requirement ID the path passes through, written as in the source: skill 4 finds the specs of a journey, and decides that it is complete, from these IDs.
- Cover each state transition and send-back path the specification names at least once across the scenarios; record any path left out, with the reason, in Plan 10.
- Design scenarios so one run also produces data other checks need, where that is safe; record this as an OPT row.
- Status follows the linked TA rows: Ready or Needs Clarification with the Q-ID.

## 5. Effort optimization

Remove effort that does not reduce risk. Look for:

| Type | What to look for | Keep |
|---|---|---|
| Redundant | The same evidence produced at two levels or by two TCs | The lowest reliable level plus one confirmation where the priority needs it |
| Reusable | Existing test cases, automation, product or earlier-release coverage of inherited, unchanged items | Reuse, with a check that it still matches the requirement |
| Merge | Checks that share data or steps | One run or data set covering them |
| Low value | Activities whose risk is Low or whose type is Not Applicable (for example full cross-browser runs of Low items, SEO for an internal portal) | Drop or time-box |
| Defer | Low items not needed for the release decision | Move after release, only with approval |

**Protected quality controls.** Never reduce, remove, or defer these for speed:

- any Critical item below its required depth;
- access control and security checks on restricted data;
- data integrity checks on Critical or High data;
- at least one executed check for every in-scope acceptance criterion, unless the owner accepts a documented deviation;
- regression of Critical journeys before release;
- retest of every fixed Critical or High defect;
- the staging acceptance run before customer delivery.

A High item may be reduced only by reusing equivalent evidence. Every optimization cites the evidence that makes it safe; without evidence, do not make it.

**Plan 7, Effort Optimization:**

| ID | Optimization | Type | Affected items | Evidence it is safe | Effort saved | Residual risk (RR) | Approval needed from |
|---|---|---|---|---|---|---|---|

Effort saved is described in words (for example "removes 3 browser runs of 12 Low checks"), not in invented hours.

## 6. Manual and automation strategy

- **Automate** checks that are stable, repeatable, and run often: Critical and High regression, critical journeys, API checks, data-driven validations.
- **Keep manual** exploratory testing, usability and visual judgment, features still changing, one-time checks, and UAT support.
- State what is automated, what stays manual and why, when automation starts, and which suite runs when (for example, smoke of Critical paths on each build, regression before release). Automation that cannot pay back inside the release window is scheduled after it. **Strategy 11.7**, at project level; name scopes only where they differ.

**Automation coverage** = automated test cases ÷ test cases marked as automation candidates, reported by priority and test level. Take the target from the project's steering documents or organization standards. If none is stated, use 80% and label it as an assumption. Use no other number unless a document or the user states it. Automate Critical candidates first. List the kinds of automation candidates that will not be automated, with the reason. **Strategy 11.8.**

## 7. QC and Development responsibilities

Every TA row has one accountable owner. Unit testing belongs to Development. QC identifies the business logic that needs unit coverage, maps rules and boundaries to it, and checks the evidence (CI results or coverage reports) without repeating the same tests. Unit evidence for a rule can justify a lighter system-level check (an OPT row).

Recommend assigning other scope to Development when one of these applies:

- The check needs access to code, internal components, or infrastructure that QC does not have.
- A unit or component test proves the requirement more reliably than a QC-level test.
- The behavior cannot be observed through the UI, an API, or the database, such as internal jobs.
- The project plan or the user assigns it to Development.

**Strategy 11.9:**

| Scope assigned to Development | Reason | Expected coverage | Evidence QC receives | Due before | Linked TA IDs |
|---|---|---|---|---|---|

Confirm each assignment with the user. Until then, it is a recommendation (`RC-###`). Missing evidence is a coverage gap (Plan 10.1). Development also fixes defects and supports the environments; QC logs, retests, and reports defects. Record any project-specific difference.

## 8. Environments and test data

Use only environments that a document or the user names. Ask about unknowns.

**Strategy 11.10, Test environments:**

| Environment | Purpose | Availability | Restrictions |
|---|---|---|---|

**Plan 4, Test Data Requirements:** needs come from the analysis (roles, record states, boundary values, end-to-end journeys). Prepare data for Critical items first.

| ID | Data item | What it proves | Environment | Source | Owner | Priority | Status | Linked TA / E2E |
|---|---|---|---|---|---|---|---|---|

- ID: a data item that already exists in a story's TEST-DATA file is cited as `{story} D{n}` (those IDs are per story, so the story is part of the ID). A new item gets `TD-###`.
- Source is "existing", "to be created", or "to be assigned". Status uses the TEST-DATA words: `READY`, `MISSING`, `UNKNOWN`, or `NOT CREATABLE` (with the evidence that the state cannot exist). Priority is the highest priority of the items it serves.
- Accounts are listed by role only, never with usernames or passwords.

## 9. Tools and skills

Search in this order: organization plugin skills, project capabilities, commonly used organization tools, then external sources. Search externally only when an objective has no suitable capability. The commonly used tools listed in `organization-skills.md` are not external, so they need no register entry, but say that their license was not checked. Never select a deprecated tool listed there. Stay vendor-neutral: choose by fit, not by name. Prefer capabilities that shorten Critical and High testing.

| Decision | Meaning |
|---|---|
| REUSE | An existing capability fits |
| EXTEND | An existing capability needs an enhancement |
| ADOPT | An external solution has a justified advantage |
| COMBINE | Several capabilities are needed |
| BUILD | A new capability is genuinely necessary |
| REJECT | Too little value or needless complexity |

For external candidates, check the actual documentation for coverage, reliability, integration, cost, license, token use, speed, maintenance, adoption effort, security, and support. Record the date when pricing and license were checked. Do not assume a tool is free because its code is public. If research is not possible in this session, say so instead of claiming that no solution exists.

**Outputs** (all in the Strategy)

- Section 10, Testing Tools: `ID (T-###) | Tool | Use | Decision | Linked TA IDs`. Mark tools that are not authorized as Proposed.
- Section 15, Skills Usage: `ID (S-###) | Skill / agent | Location | Responsibility | Used for | Stage | Decision | Required inputs | Limitations or gaps`. Assign one skill per responsibility. When no skill covers a Required activity, record a gap with an EXTEND or BUILD recommendation, and do not create the skill now.
- Appendix A, Tool Recommendation Register (only for external tools): tool and version, source link, capability, fit, pricing and license with the date checked, integration, advantages and limitations, adoption effort, recommendation.

## 10. Project risks and dependencies

**Strategy 4.1, risk register:** project-level risks only: conditions that could stop the team from testing the agreed scope, on time, and getting acceptance. The steps and the rating scale here apply to the register only. How likely a feature is to fail, and what that would cost, is rated in Plan 2 with part 2.

### Step 1: Collect project facts

Ask the user about these before writing any risk, in the step 3 message of `SKILL.md`. Skip only what an input already answers, and cite that input. For each confirmed fact, ask for its source (document, email, plan entry) and whether there is slack: a confirmation with no written source is verbal.

| Project fact | Home once confirmed |
|---|---|
| Environments, access, and connections to external systems | Strategy 11.10 |
| Test data | Plan 4 |
| Timeline, go-live date, and fixed business dates near it | Strategy 6 |
| Team size and allocation, including shared testers | Strategy 5 |
| Written customer approval of the current requirements version | Strategy 0, inputs used |
| Scope exclusions, and who covers each one | Strategy 7.2 |
| UAT and sign-off: who, when, and on what criteria | Strategy 6 and 13.2 |

Use the RSD only for project facts: version and approval status, fixed dates, scope exclusions, and external systems. Do not derive risks from its features or business rules.

### Step 2: Sort each item by who would fix it

| The fix is... | Put it in |
|---|---|
| Clarify a requirement | Requirements review log: questions file, section 1 |
| Test more deeply or fix a defect | Test priorities by module: Plan 2, summarized in Strategy 11.2 |
| Track an agreed delivery from another party | Dependencies: Plan 10.2 |
| Change the plan, people, dates, environment, or an agreement | Risk register: Strategy 4.1 |

If a dependency is unconfirmed and could affect testing, go-live, or acceptance, it is a risk. Do not list it in both places.

Issues the QC team fixes itself (tool setup, an unstable script) go in Plan 10.1, and skill gaps in Strategy 15. Existing bugs and test results go nowhere (content rule 1).

### Step 3: Decide if it is a risk

Include it only if all three are true:

1. A project condition is unconfirmed, missing, not agreed, or not achievable.
2. There is evidence. "Asked {date}, not confirmed" counts as evidence.
3. It could affect testing, go-live, or customer acceptance.

Do not drop a risk because it is unconfirmed: add it with status Open. Leave out any condition confirmed with evidence. A verbal confirmation lowers the likelihood but does not close the risk.

### Step 4: Shared testers (for example Performance, Security)

They belong to the testing team but join at a planned phase. Joining late is not a risk. Check that:

- the phase, dates, and people are agreed;
- the build, environment, and targets will be ready when they join;
- there is time to fix and retest after they finish.

All true: no risk. Record it in the resources and schedule sections (Strategy 5 and 6). Any false: add a risk with the specific gap in its Evidence, and combine it with a general team or timeline risk that has the same cause. Results missing because their phase has not started are not a risk.

### Step 5: Rate

| | High | Medium | Low |
|---|---|---|---|
| **Likelihood** | Unconfirmed and needed for test start, or already known to be not achievable | Unconfirmed but needed later, confirmed only verbally, or confirmed with no slack | Confirmed in writing, with slack |
| **Impact** | Blocks test start, exit, go-live, or acceptance | Needs less scope or more effort | Absorbed in the plan |

High × High is Critical. Do not rate by business value or feature complexity. The Evidence cell supports the rating, so it needs no `A-###` and is never "To be rated".

### Step 6: Write the register

| ID | Risk | Evidence | Likelihood | Impact | Mitigation | Owner | Status | Closed when |
|---|---|---|---|---|---|---|---|---|

- **Risk** is one plain sentence, 30 words at most, saying what may go wrong for testing, go-live, or acceptance. Start with what is affected, not the cause. Do not start with "Because", "Since", or "Due to".
- **Evidence** is the only place for the cause; do not repeat it in full in Risk. It names the source in words: an input, a user answer with its date, or "Asked {date}, not confirmed". Never a Q-ID (content rule 7).
- **Mitigation** is one or two short sentences, each starting with an action verb (Assign, Agree, Confirm, Get). It is a project action, not "clarify" or "test more". Add a fallback if the action may not be possible. Do not name the owner or repeat the "Closed when" text.
- Owner is a role from the inputs, or "To be assigned". Never invent names.
- Status is Open until the "Closed when" condition is met with written evidence. Then record the fact in its home, and treat the row as an item that no longer applies (`SKILL.md`): remove it if it was never approved; otherwise keep the whole row and set its status to "Closed in {version}".
- Use one row per cause and merge overlaps. Do not add risks to fill a category. If nothing passes step 3, say so in one line.

**Wording example** (no team is confirmed to cover regression of the strategy system):

- Risk, not this: Because no team is confirmed to cover regression of the strategy system, problems there may surface only during acceptance or after go-live, causing late rework or a delayed release.
- Risk, write this: Defects in the strategy system may be found during acceptance.
- Evidence: Asked {date}: no team is confirmed to cover regression of the strategy system.
- Mitigation: Assign a team to cover it, or get the customer's written agreement that it will not be tested.

**Valid conditions** (the cause, so they go in Evidence, not in Risk):

- Environment dates and external connections are not confirmed
- The current requirements version has no written customer approval
- No agreed timeline shows that go-live meets a fixed business date
- An area is out of scope and no other team is confirmed to cover it
- Performance testers are needed in a set phase but are not determined

**Not valid as risks:**

- A workflow could stall or skip an approver
- Users could decide on wrong figures
- An action could change the wrong records
- Security results are not available because their phase has not started
- Two requirements contradict each other (step 2: requirements review log)

### Specification dependencies and conflicts

**Strategy 4.2** lists the order and parallel limits between specifications. They come from the RSD's rules and are handled by scheduling, so they are constraints (`C-###`), not risks: never rate them or list them in 4.1. Find them with part 12. Name the features in words, say what the constraint does to the schedule or coverage, and give the scheduling response. Group constraints that share a cause.

`ID (C-###) | Type (Cannot run in parallel / Must be tested first) | Specifications | Reason and evidence | Effect on the project | Scheduling response | Owner | Linked IDs`

If a constraint means that the agreed dates cannot be met, the dates are the risk: add it to 4.1 through steps 2 to 6.

### Capacity check

- **Only when both the timeline and the resources are provided:** compare the testing window and resources (Strategy 6, 5) with the Critical and High work at its required depth, using the Plan 9.4 estimates. If it does not fit, add a risk (condition not achievable), propose reductions in Medium and Low first (Plan 7), then escalate with a recommendation (more time, people, or agreed deferrals). Never solve it by cutting a protected quality control. If the estimates have no basis in the inputs, state the check qualitatively and mark the verdict "To be validated" in Plan 9.4.
- **When either is missing:** do not run or imply a capacity verdict. The missing fact goes through steps 2 to 6 like any other, with "Asked {date}, not confirmed" as its evidence and the specific effect named. Use one row when both have the same cause.

## 11. Coverage, traceability, and risk visibility

If the project has test cases or automation, map them to current requirement IDs. Identify what is reusable, outdated, redundant, or missing, and recommend additions only for gaps.

**Plan 5, Coverage and Traceability:**

- Traceability (5.1): `Requirement IDs | TR | Priority | TA | E2E | Existing test cases | Gap`. One row per requirement group, in the same grouping as Plan 1. **This table is the lookup the other skills read** (test design, validation, automation, manual runs, retesting take a requirement's priority from it), so its columns are frozen, every in-scope requirement ID appears in exactly one row, and each ID is written exactly as the requirement source writes it (the form skill 2's requirement files and the test cases' `Requirement` field use), separated by commas, never as a range.
- Coverage summary: `Coverage area | Expected result | Status | Linked IDs`. Areas: acceptance criteria, business rules, integrations, critical journeys, security, performance, regression, compatibility, localization and content, accessibility, acceptance, static review. Status is Covered (planned), Gap, or Clarification. Do not claim full coverage without evidence.
- Existing test assets: what is reusable, outdated, or missing, one line each.

**Plan 10, Risk Visibility:** what testing will not fully cover, and what that leaves.

- 10.1 Testing gaps: `Item | Gap | Cause (Q / R / OPT) | Effect on quality | Action`. Every Needs Clarification row, uncovered criterion, left-out end-to-end path, and limitation from a missing input or access.
- 10.2 Dependencies of test work: `Test work | Depends on | Provided by | Agreed date and source | Effect if late | Fallback`. Agreed deliveries from another party only. An unconfirmed one that could affect testing, go-live, or acceptance is a risk in Strategy 4.1 instead, never in both (part 10, step 2). The order between specifications is in Strategy 4.2, not here.
- 10.3 Residual risks: `ID (RR-###) | Area | Residual risk after planned testing | Source (gap / OPT / reduced depth / unclear requirement) | Likelihood | Impact | Accepted by (role) | Linked IDs`. Every OPT row and every gap that leaves risk has one. Areas where reduced effort could affect quality are listed here with source "OPT" or "reduced depth".

## 12. Execution sequence and activities

Order work so the most serious risks are found first, and run independent work at the same time.

**Order and parallel constraints.** Find these before building the waves:

| Type | What to look for |
|---|---|
| Cannot run in parallel | Two features or specifications that need opposite values of a shared setting or mode (for example, Mode A and Mode B), change the same records or state, or need exclusive use of an environment, account, or external system |
| Must be tested first | A specification that creates the data, state, configuration, or approval another one needs, or a shared component the other one builds on |

Record each constraint as a `C-###` row in Strategy 4.2, with the specification or other input that shows it. If the inputs suggest a constraint but do not show it, ask; do not add it as a fact. If there are none, say so in one line there.

Then schedule by them. A constraint overrides priority order:

- Put specifications that cannot run in parallel in separate slots or separate environments (only environments that exist), and plan the switch and data reset between them.
- Test the prerequisite first, even when its own priority is lower, by moving it into the wave of the item that needs it or an earlier one. If it fails, hold the dependent work and continue with independent work.
- Never offer both sides of a "Cannot run in parallel" row as parallel tracks unless each has its own environment.

**Waves** (adapt to the project; drop a wave that has no work):

| Wave | Content | Start condition |
|---|---|---|
| 0 Before the build | Static review, test data and accounts (Critical first), test case updates, environment and tool readiness, Development unit tests | Inputs available |
| 1 Build gate | Smoke of Critical paths | Build deployed |
| 2 Critical | Critical end-to-end journeys, data integrity, security, integrations, complex calculations | Gate passed |
| 3 High | High items; compatibility of Critical items on the other browsers | Critical run complete, blockers raised |
| 4 Medium | Medium items, exploratory sessions | High run complete |
| 5 Low and closure | Low items (time-boxed), regression, retests | Fixes delivered |
| 6 Acceptance | Staging acceptance | Exit of wave 5 |

- **Parallel work:** run what has no dependency on each other at the same time: Development unit tests, data preparation, test design, database or API checks while the UI is blocked, unattended automation runs, and waiting time inside multi-role workflows (start a long approval chain, then test other items while it waits). With few testers, or when the number is unknown, parallel work comes from other roles, tools, and waiting time, not from splitting one person. Name the tracks that additional testers could take, without assuming they exist.
- Start data-producing journeys early, because other checks reuse their data.
- Run checks with the longest fix turnaround (integrations, data integrity) before cosmetic ones.

**Outputs**

- **Plan 8, Execution Sequence and Parallel Work:** `Wave | Activities | Priorities covered | Start condition | Runs in parallel with | Linked TA / E2E`. Start conditions cite the Strategy 4.2 C-IDs that apply.
- **Plan 8.1, Run sheet:** the same sequence as one row per skill run, for whoever starts the skills (a person today, a run-control skill later). Build it from Plan 3 (which TA rows a skill covers), Plan 8 (the wave), and Strategy 15 (the skill).

  `Order | Wave | Skill | Scope | Priority | Runs after | Parallel with | Ready | Linked TA / E2E`

  - Order is `RS-###`, never renumbered. A row that no longer applies is removed if it was never approved; otherwise its Ready cell reads "Retired in {version}" ("Items that no longer apply" in `SKILL.md`).
  - Skill is one suite skill, named exactly as this session lists it, or `manual — no skill` for an activity no skill covers (a gap in Strategy 15).
  - Scope names what that run covers: the stories, requirement IDs, or screens.
  - Priority is the highest priority of the linked TA rows. Runs after and Parallel with cite other `RS-###` rows, or "—", and respect every Strategy 4.2 constraint: a prerequisite is in Runs after, and two rows that cannot run in parallel never cite each other in Parallel with.
  - Ready is `yes` only when every linked TA row is Ready; otherwise `no` with the Q-ID.
  - One row per skill and scope: do not repeat a row per test case. The columns are frozen.
- **Plan 9, Testing Activities in Detail:** the template's validation tables per phase (Initiation, Implementation, Delivery) with their linked TA IDs, and 9.4 Effort and duration estimates (below). Give every Required or Recommended testing type an activity; drop Not Applicable types. Take dates only from the timeline; with no timeline, the activities and waves have no dates.
- **Strategy 11.1:** the sequencing principles in two or three lines. **Strategy 12:** one table per phase, one line per activity, `Activity | Status or applicability | Details`, where Details points to Plan 9. No TA lists, dependencies, or estimates there.

**Effort and duration estimates (Plan 9.4).** Built from scope, complexity, risk priority, and dependencies, so the plan is useful with or without a timeline and resources (SKILL.md "Timeline and testing resources").

- **Relative size** per wave and per major area: S, M, L, or XL, relative to the other rows of this plan. Base it only on cited drivers: priority and its required depth (part 3), number of acceptance criteria and business rules, roles × workflow states, integrations, calculations, data setup, browsers in scope, automation to build. Reusable coverage (part 11) lowers it. Write the drivers in the Basis cell.
- **Critical path:** the chain of dependent work that sets the minimum duration whatever the head count (for example, data setup → multi-role approval journey → report check), including the Strategy 4.2 constraints: prerequisites and work that cannot run in parallel add up one after the other. Also name the work that more testers could run alongside it.
- **With the timeline and resources:** capacity = testers × days in the testing window, using working days only if the project calendar is stated and availability only as stated. Split it across the waves in proportion to size, Critical and High first. Give a duration in days only when a basis in the inputs supports it (QC lead or user estimates, recorded run times, historical rates). Without such a basis, the split is a time budget, not a measured need: mark it "To be validated" by the QC lead.
- **Without the timeline, the resources, or the availability:** give the order, the relative sizes, the critical path, and the parallel tracks; write "Not estimated: needs {timeline / resources / availability}" in the Duration cell; status "To be validated".
- Never write a date, duration, tester count, availability, or rate that is not in the inputs.

`ID (EST-###) | Activity or wave | Relative size | Basis (cited drivers) | Duration or time budget | Needs for validation (timeline / resources / availability / basis) | Status (To be validated / Validated / Revised) | Validated by (role)`

## 13. Entry and exit criteria

Define the criteria once, for the whole project, not per test level. Use the project's own criteria where they exist (the steering documents first, then the other inputs). Otherwise use these defaults and label them as an assumption. Write them in **Strategy 13**.

**Project entry criteria:** testing starts when

- the build is deployed to the testing environment named in 11.10, is stable, and is reachable by every test role;
- the build passes the smoke of Critical paths (wave 1);
- the testing tools in section 10 are available and accessible to the team: test management tool, automation framework, and any database or API access a TA row needs;
- test accounts for every role and the Ready data for Critical and High items (Plan 4) are prepared;
- the specification version under test is agreed, and every plan row in this cycle is Ready;
- test cases for the Ready TA rows are approved in the test management tool;
- unit testing evidence agreed in 11.9 is received, where Development owns unit scope.

**Project exit criteria:** testing is complete when

- every in-scope specification acceptance criterion has mapped coverage and has passed, or has an agreed, documented deviation;
- all Critical and High checks have run at their required depth and passed, or have an approved disposition;
- Medium and Low checks have run, or their reduction or deferral is recorded with an accepted residual risk (Plan 7, Plan 10.3);
- acceptance testing on the staging environment (Strategy 12, Delivery) is complete and the customer decision is recorded;
- no critical or high-severity defect is open without an approved disposition;
- applicable security and performance checks are done against their agreed targets, and accessibility checks against WCAG Level AA or the standard an input states;
- regression results meet the agreed threshold. If no threshold is stated, write "threshold to be confirmed by the QC lead";
- residual risks (Plan 10.3) are accepted by the named roles, and every row still Needs Clarification is listed in Plan 10.1.
