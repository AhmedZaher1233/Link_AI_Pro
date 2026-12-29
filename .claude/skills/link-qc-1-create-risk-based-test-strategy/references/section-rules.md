# Section rules

How to fill each section of the templates. The content rules in `SKILL.md` apply to all of them. Section numbers match `assets/test-strategy-template.md` (Strategy) and `assets/detailed-testing-plan-template.md` (Plan). "Questions file" means `questions-and-assumptions.md`, from `assets/questions-and-assumptions-template.md`. Analysis parts are in `analysis-rules.md`.

## One home per topic

Each topic is written in full in exactly one place. Everywhere else, refer to it by section number or ID, in a few words. Check this table before saving.

| Topic | Home | Elsewhere, only a reference |
|---|---|---|
| Status, version, approval, inputs used, label and ID meanings | Strategy 0 | Plan header points to Strategy 0 |
| Terms and acronyms (both documents) | Strategy 2 | — |
| Project description and testing focus | Strategy 3 | — |
| Project risks, order and parallel constraints, recommendations | Strategy 4 | Other sections cite R-, C-, and RC-IDs only |
| Questions (open and answered, blocking or not) and assumptions | Questions file | Strategy cites A-IDs only, never Q-IDs; Plan cites Q- and A-IDs only |
| Roles and names | Strategy 5 | — |
| Dates | Strategy 6 | Plan 8 and 9 refer to Strategy 6 for milestones; with no timeline, Strategy 6 says Not provided |
| In-scope and out-of-scope features | Strategy 7 | Strategy 3 gives the one-paragraph summary only |
| Languages, browsers, devices | Strategy 8, 9 | Plan rows say "per Strategy 9" |
| Tools | Strategy 10 | T-IDs |
| Risk-based testing philosophy, risk method, depth per priority, protected controls, sequencing principles | Strategy 11.1 | Plan sections apply it without restating it |
| High-level priorities by area | Strategy 11.2 | — |
| Priority value of an item | Plan 1 (TR), Plan 6 (E2E); TA inherits it | Plan 2 and 5 show the same value next to its justification or trace, never a different one |
| Priority justification per item (impact, likelihood, consequence, evidence) | Plan 2 | Nowhere else |
| Testing type decisions (whole project) | Strategy 11.3, 11.4 | Plan 1 rows carry the per-scope applicability |
| Test levels, black-box or white-box | Strategy 11.5 | Plan 3 carries the level per row |
| End-to-end approach | Strategy 11.6 | — |
| End-to-end scenario detail | Plan 6 | Strategy 11.6 links to Plan 6 |
| Manual and automation strategy, coverage target | Strategy 11.7, 11.8 | — |
| Development-owned scope | Strategy 11.9 | TA rows name the owner only |
| Environments | Strategy 11.10 | Plan rows name the environment only |
| Testing requirements, level allocation | Plan 1, 3 | Strategy handoff describes them in words |
| Test data items | Plan 4 | Strategy 14 summarizes what must be prepared |
| Coverage, traceability, existing test assets | Plan 5 | — |
| Customization classes and their impact on product functionality (product-based projects) | Plan 5.4 | Strategy 3 and 7 summarize; Plan 1 carries the class per row |
| Effort reductions, reuse, removals | Plan 7 | Strategy 14 and the report summarize them in words |
| Specifications that cannot run in parallel or must be tested first | Strategy 4.2 | Plan 8 schedules around them and cites the C-ID |
| Execution waves and parallel work | Plan 8 | Strategy 11.1 states the principles only |
| Run sheet: which skill runs what, in which order | Plan 8.1 | Strategy 14.2 points to it |
| Activity details, validations with TA links | Plan 9.1 to 9.3 | Strategy 12 lists activities in one line each |
| Effort and duration estimates (EST), and which ones await validation | Plan 9.4 | Strategy 5, 6, and 12 point to it; the report summarizes it |
| Testing gaps, agreed dependencies of test work, residual risks | Plan 10 | An unconfirmed dependency is a risk in Strategy 4.1 only, not in Plan 10.2 |
| Entry and exit criteria | Strategy 13 | — |
| Handoff to later stages | Strategy 14 | — |
| Skills and gaps | Strategy 15 | S-IDs |

**Three tables are contracts.** Other skills read Plan 5.1 (Traceability) to get a requirement's priority, skill 4 reads Plan 6 (End-to-End Scenarios) as the list of journeys it builds and runs, and Plan 8.1 (Run sheet) is written for a run-control skill. Keep their columns exactly as the template has them, in the same order, in every run and every update. Changing them breaks the skills that read them. Skill 4 also checks its run plan against Plan 1, 3, 4, 6, 7, 8.1 and 10.1, and writes the updates a tester approved into them, found by section number, row ID and column heading: keep those too. Skill 3L also designs test cases from Plan 1 and 4, found by column heading: keep those headings, and write Expected Coverage as named scenarios it can turn into test cases.

Inside one document, the same rule applies: no table repeats another table's rows. For example, the handoff does not list TA rows again.

## Sorting by Owner

Sort the rows of every table that has an Owner column by Owner, so that each owner's items are together. Today these are Strategy 4.1, 4.2, and 11.5, and Plan 3, 4.1, and 4.2.

- Owners go in alphabetical order, ignoring case. A cell that names several owners sorts by the first one. "To be assigned" comes after all named owners, then retired rows with no owner (only items from an approved version; others are removed, see "Items that no longer apply" in `SKILL.md`).
- Within one owner, Critical first where the table has a Priority column (in Strategy 4.1, High × High rows first), then by ID, or in the template's order when there are no IDs.
- Where a section is split into groups (Plan 3 by test level), sort inside each group.
- Sorting moves whole rows only. It never changes an ID, an owner, or any other cell. Write each owner's name the same way throughout a table. Execution order comes from Plan 8, not from row order.

## Test Strategy

**0 Documentation Updates.** Version History table with the template columns. Follow "Document status and versioning" in `SKILL.md`: empty while Draft, with the note "Versioning starts at QC Lead approval."; the first row is written at QCL approval; each change after approval adds a row naming the changed sections and IDs in both documents. A row written by skill 4 (run control) names the run plan a tester approved; it leaves the status unchanged. Modified by = the agent, plus the requesting user when known. Below the table, state the status, the QC Lead approval (Pending, or name and date), the product answer, the paths of the plan and the questions file, and the inputs used (file, its version as `sha256` plus the first 12 characters of the hash or the date the document states, and any optional input that was not provided, with its effect). The steering documents and the learning file are inputs too, one row each. Recorded mismatches between the user and a document go here once. The inputs table always has rows for the delivery timeline and the testing resources; when one is missing, its effect reads "Not provided: planned by risk; estimates to validate in Plan 9.4".

**1 Introduction.** Keep the template text unchanged.

**2 Terms and Definitions.** Fill this last. List only acronyms and terms that appear in either document. Take domain definitions from the specification or glossary. A domain term with no source reads "Definition to be confirmed by the Business Analyst".

**3 Project Scope Overview.** One short paragraph: what the project is and the testing focus, with references. For a product-based project, summarize what is new, customized, configured, and integrated, and the regression focus (`product-based-projects.md` part 6). The feature list belongs in 7.

**4 Risks & Dependencies.**
- 4.1 Risk register: follow analysis-rules part 10, steps 1 to 6, in order. No row is written before the project facts have been asked for. Per-item risk ratings are in Plan 2.
- 4.2 Specification dependencies and conflicts: specifications that cannot be tested in parallel, or must be tested before others (analysis-rules parts 10 and 12). They are constraints with C-IDs, not risks.
- 4.3 Recommendations. A recommendation never restates a business requirement question.
- Agreed deliveries from another party are dependencies, listed in Plan 10.2. Unconfirmed ones are risks in 4.1. Never list one in both.

**5 Project Team.** Keep the template roles in order, then add further roles the inputs name. Every owner role used in any of the documents, including roles that accept residual risks, must appear here. Fill a name only when an input assigns that person to that role; writing a document is not an assignment. Unfilled names read `[To be confirmed by PM]`. The number and availability of testers come only from the inputs; when still not known after asking (analysis-rules part 10, step 1), the QCE team row reads "Not provided: see Plan 9.4". For shared testers, such as Performance or Security, state the phase they join and whether the people are agreed.

**6 Project Timeline.** One table per release with the template rows. Take dates only from the timeline. Check the sequence: testing ends before UAT starts, and UAT ends before Go Live. A conflict goes through analysis-rules part 10 as a condition that is not achievable; do not correct the dates yourself. Below the table, add the fixed business dates near go-live, the phases of shared testers, and who signs off UAT and when, as far as they are confirmed. When there is still no timeline after asking, keep the table with "Not provided" in its cells and one line below it: "No delivery timeline provided. Testing is sequenced by risk (Plan 8); estimates that need the timeline are in Plan 9.4." A date the timeline leaves open also reads "Not provided". The strategy shows no Q-ID; the question is in the questions file.

**7 Project Scope.** One headline per module or feature with its specification IDs, at most two levels deep. List in 7.2 what is out of scope, and anything built but not tested by this team, with the reason and the source of each. The reason also names who covers the area, once confirmed; if no one is confirmed, apply analysis-rules part 10.
- *Source of an exclusion:* write it as readable text: the document or person, then a very brief description of what it says, in about 15 words or fewer. Never use an ID, section number, or prefix alone; one may follow in brackets. Write "Requirements document, scope chapter: report printing is planned for the next release (3.2)", not "RSD 3.2" or "Q-013".
- For a product-based project, group items by class in 7.1 and list unchanged out-of-the-box functionality in 7.2 once per product module (`product-based-projects.md` part 6).

**8 Languages.** For each language: text direction, whether it is the default, and whether users can switch. More than one language, or any right-to-left language, makes localization testing Required. A single left-to-right language makes it Not Applicable, with that reason. If resource files suggest a language the documents do not mention, ask; do not add it until confirmed.

**9 Browsers Compatibility.** List browsers, versions, and operating systems as stated, or from a cited standard (the project's steering documents first). If there is no source, ask which apply; do not supply a list. Name the primary browser if the inputs give one; otherwise ask, because test depth per priority uses it. Responsive testing is Required when the designs include mobile or tablet layouts or the specification mentions responsiveness; otherwise Not Applicable, with the reason. Use one compatibility TA row per browser group, not per page.

**10 Testing Tools.** One row per tool that a TA row references. No deprecated tools (`organization-skills.md`). The Use column says what it validates in this project. Do not add the template's example tools by default. Always include the test management tool: Azure DevOps, with no A-ID and no "To be confirmed" (content rule 9). If an input or the user names another tool, use that one here and wherever the templates say Azure DevOps. Whether its MCP server is connected is a separate matter, recorded as Proposed when it is not.

**11 Test Approach.** High level only.
- 11.1 Risk-based testing approach: the objective (shortest reasonable testing time without letting Critical or High defects reach production), the risk factors and exposure matrix with overrides (analysis-rules part 2), the depth per priority table (part 3), the protected quality controls (part 5), how effort and time follow priority, and the sequencing principles (part 12) in two or three lines. State it as this project's approach; no per-item ratings.
- 11.2 High-level testing priorities: `Priority | Areas | What it means for effort`. Areas by name (for example "role access and entity isolation"). No IDs lists and no per-item justifications; end with "Per-item priorities and justifications: Plan 2."
- 11.3 Functional scope and 11.4 Non-functional scope: one row per testing type, `Testing type | Decision | Reason`. Every type in analysis-rules part 1 appears in exactly one of the two tables. Performance, security, and accessibility always appear in 11.4. The accessibility row names WCAG Level AA with its A-ID, or the standard an input states with its source. Where a decision waits on an answer, the Reason says what is to be confirmed and by whom.
- 11.5 Test levels.
- 11.6 End-to-end testing approach: a few sentences or bullets per analysis-rules part 4. Name the journey types, not the scenarios, and end with "Scenarios: Plan 6."
- 11.7 to 11.10 as in the template.
- No requirement matrix, allocation rows, test data items, optimization rows, or coverage tables here; those are in the Plan.

**12 Planned Testing Activities During the Project Phases.** Concise: one table per phase (Initiation, Implementation, Delivery). One line per activity, using the template's validation names: `Activity | Status or applicability | Details`. Details is a Plan 9 reference, or a one-line Not Applicable reason.
- *RSD and design review:* mark a review Done only when an input shows it happened, otherwise Planned. Judge the RSD and the design separately: keep each re-review line only when the inputs show a customer review cycle for that document, otherwise Not Applicable with the reason.
- *Testing plan:* "Prepare test activities estimates" and "Assign resources" point to Plan 9.4. Mark them Done only when the inputs show the estimates or the assignment; otherwise Planned, with "estimates to validate: Plan 9.4".
- *Content review:* include the SEO report only for a public portal (the specification describes anonymous or public access). If unclear, keep the line as "To be confirmed by the Business Analyst".
- *Responsive testing:* one line, Required or the Not Applicable reason.
- *Staging acceptance:* name the UAT scope in words (for example "all Critical journeys plus access and export checks"); the TR list is in Plan 9.3.
- *Live acceptance:* one line; the safe read-only subset is in Plan 9.3.

**13 Entry and Exit Criteria.** Project-level only, from analysis-rules part 13: one list of entry criteria and one list of exit criteria. Do not split them by test level.

**14 Downstream Handoff.** Written for a reader who does not know the ID scheme. Use plain sentences and tables whose cells describe the item and its purpose. IDs may follow in brackets as a trace, never alone and never as ranges such as "TR-001 – TR-024".
- 14.1 Status and scope: one sentence each.
- 14.2 What later stages receive: `Handoff item | What it is and why it matters | Next stage (skill) | Where to find it | Ready to start?`. The skill column uses the suite's current skill names (`organization-skills.md` part 1). The first row is the run sheet itself (Plan 8.1): it tells whoever starts the skills what runs, in which order. Typical items: the Critical and High test work that starts first, the remaining test work by area, the end-to-end journeys, the test data to prepare (Critical first), the existing test cases to update or reuse, the effort reductions later stages must respect, the automation candidates in priority order, the Development unit-test evidence.
- 14.3 Changes in this run: added, changed, re-prioritized, and retired items in words, IDs in brackets. List a retired item only if an approved version contained it; an item removed before approval is not mentioned. No Q-IDs: describe the change an answer caused, not the question.

**15 Skills Usage.** One row per skill or agent that a TA row or planned activity uses, grouped by stage. Then list the gaps, each with an EXTEND or BUILD recommendation. A Required activity with no skill and no manual owner is a gap.

**Appendix A.** Only when external tools or skills are recommended. Otherwise omit it.

## Detailed Testing Plan

**Header.** Title, the companion strategy's path, and the line "Status and version: see Test Strategy section 0." The plan has no version table, no label legend, no risk method, and no risk, question, or assumption definitions of its own; it cites their IDs. Questions and assumptions are in the questions file.

**1 Testing Requirements Matrix.** Analysis-rules part 1, grouped by scope, including Not Applicable rows with their reason. Priority from part 2.

**2 Risk-Based Prioritization.** Analysis-rules part 2: one row per Required or Recommended TR and per E2E, with impact, likelihood and its drivers, consequence, exposure, override, priority, justification, and evidence. Items without evidence read "To be rated" with the Q-ID. Order rows Critical first.

**3 Test Level Allocation.** Analysis-rules part 3, grouped by test level, Static first; within a level, sorted by Owner.

**4 Test Data Requirements.** Analysis-rules part 8. Accounts by role first, then data items, each sorted by Owner. No credentials.

**5 Coverage and Traceability.** Analysis-rules part 11. 5.1 is a contract table (see "Three tables are contracts"): template columns only, each requirement ID written as its source writes it. 5.1 and 5.3 describe what existing test cases cover, never their results. 5.4 Customization impact map only for a product-based project (`product-based-projects.md` part 6); otherwise remove 5.4.

**6 Detailed End-to-End Scenarios.** Analysis-rules part 4; a contract table.

**7 Effort Optimization.** Analysis-rules part 5. If nothing can be safely reduced, say so in one line.

**8 Execution Sequence and Parallel Work.** Analysis-rules part 12. Build the waves around the constraints in Strategy 4.2 and cite their C-IDs; do not describe them again. With no timeline, the waves have start conditions but no dates. 8.1 Run sheet: one row per skill run, as analysis-rules part 12 defines it; a contract table.

**9 Testing Activities in Detail.** Analysis-rules part 12:
- 9.1 Initiation, 9.2 Implementation, 9.3 Delivery: the template validations with linked TA IDs, the test-case design linking rule (each test case references its requirement or acceptance-criteria IDs, and its TA ID where the format allows; the suite's test case design skill, `link-qc-3L-design-manual-test-cases-lite`, has no TA field, so there trace through the `Requirement` field of each test case), the performance and security checks that fit this project's risks (missing targets linked to Q-IDs), the accessibility checks against the standard in Strategy 11.4, the UAT scope as TR IDs (all Critical journeys plus the criteria the customer will verify; entry: build on staging and regression on the testing environment passed), and the live-acceptance subset (prefer read-only checks; exclude tests that create or change data unless the project approves them and defines cleanup).
- 9.4 Effort and duration estimates: the EST table from analysis-rules part 12, Critical work first, then the critical path in one line and the parallel tracks in one line. Every row that needs the timeline, resources, or availability reads "To be validated".

**10 Risk Visibility.** Analysis-rules part 11: testing gaps, dependencies of test work, and residual risks (including areas where reduced effort could affect quality). Every OPT row and every gap that leaves risk appears in 10.3.

## Questions and Assumptions

One file for everything unresolved or assumed. This is the only place where each question and assumption is described.

**Header.** Links to the other two documents and the number of open blocking questions.

**1 Business requirement questions.** The requirements review log. Unclear, missing, or contradictory rules, behavior, or expected results. They never appear in the strategy (content rule 4).

**2 Project and testing questions.** Everything else: environments, browsers, targets, access, names, ownership, and the project facts asked for in analysis-rules part 10, step 1 (timeline, team, test data, customer approval, coverage of exclusions, UAT and sign-off).

In both, "Affected section and IDs" names the rows a question blocks, including items left "To be rated". Blocking is Yes, No, or "Answered {date} ({source}): {answer}". Order open blocking questions first. Do not list a question that has an allowed default, and do not add questions the inputs already answer.

**3 Assumptions.** Only the five exceptions in `SKILL.md`, each with its reason. The test management tool is not one of them.
