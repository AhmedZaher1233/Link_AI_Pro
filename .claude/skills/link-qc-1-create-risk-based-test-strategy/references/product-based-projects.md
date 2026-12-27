# Product-based projects

Read this file only when the user answered **Yes** to "Is this project a product, or derived from a product?" **and** a Product Specification is provided. Otherwise skip it.

**Goal:** a strategy and plan that cover the project's customizations and their effect on existing product functionality, without expanding testing to standard out-of-the-box features. The project is what is tested; the product is read only to understand what the project changes and what those changes can break.

**Evidence rule:** a product feature is customized, configured, or impacted only when an input says so or shows it: the project specification, a gap or fit analysis, a change request, a configuration list, the architecture design, the code, or a user statement. Never infer it from a feature name, a similar-looking screen, or general product knowledge. When the customization scope or an impact cannot be established, record the gap and ask (part 5).

## 1. Read the Product Specification selectively

Do not read, process, or reproduce the whole Product Specification.

1. **Start from the project side.** Read the project specification (and any gap analysis, change request, or configuration list) first, and list what it customizes, extends, configures, integrates, or adds.
2. **Build a search list** from that: module, screen, and entity names, roles, business rule and requirement IDs, field names, integration and service names, configuration keys, and report names. Include synonyms the project specification uses for product terms.
3. **Navigate the product document by its structure.** Read its table of contents or headings, then open only the sections that match the search list. Use keyword search inside long sections instead of reading them end to end.
4. **Follow cross-references one hop**, and only when the target defines something an in-scope item depends on (a shared entity, rule, workflow state, permission, calculation, or component). Go further only when that hop shows a further dependency that matters to a Critical or High item.
5. **Keep only what decides scope, risk, requirements, or traceability:** the product section reference, a one-line summary of the behavior that matters, and the dependency it reveals. Do not copy descriptions of unchanged functionality into either document or into working notes.
6. If the product document has no headings or table of contents, use keyword search over it and still extract only the matches. Say in Strategy 0 that it could not be navigated by structure.

Always cite the product section (for example "Product spec §4.3") next to the project specification ID it relates to.

## 2. Classify each scope item

Give every in-scope item exactly one class, with its evidence:

| Class | Meaning | Typical evidence |
|---|---|---|
| New | Built only for this project; not in the product | Project specification, no matching product section |
| Customized | Product behavior modified or extended by code: changed rules, screens, workflow, calculations, data model, or an extension on top of a product feature | Project specification describes a difference from the product section; change request; code |
| Configured | Product behavior changed through settings, without code: parameters, workflow setup, lookups, roles, templates | Configuration list, project specification, user |
| Integration | New or changed connection between the product and another system | Project specification, architecture design |
| Inherited – impacted | Unchanged product functionality that a New, Customized, Configured, or Integration item can affect (part 3) | Product or project cross-reference, shared entity or component, architecture design, code |
| Inherited – unchanged | Standard product functionality with no project change and no established impact | The absence of any change or impact evidence after the part 1 search |
| Unclassified | The documents do not establish whether it is changed or impacted | Gap; gets a Q-ID (part 5) |

## 3. Find the impact on existing product functionality

For every New, Customized, Configured, and Integration item, look for product functionality it touches through:

- shared entities, tables, or reference data it writes or changes;
- shared screens, components, services, or APIs it modifies;
- workflows and state transitions that pass through it, before or after;
- roles and permissions it adds or changes;
- calculations, reports, dashboards, notifications, or exports that read its data;
- configuration settings with an effect beyond the item itself;
- integrations that carry its data in or out.

Record each impact only with its evidence and the path it travels (for example "the custom approval stage writes the plan status that the product dashboard reads, product spec §6.2"). An impact you suspect but cannot show is Unclassified with a Q-ID, not Inherited – impacted.

## 4. Turn the classes into scope and risk-based regression

| Class | What is tested | Priority and depth |
|---|---|---|
| New, Customized, Integration | Full testing requirements (analysis-rules part 1) | Rated by analysis-rules part 2; the change driver raises likelihood |
| Configured | The configured behavior and its effect on users, roles, and workflows; not the product engine behind it | Rated by part 2 |
| Inherited – impacted | **Regression only**, aimed at the impact path from part 3, not at the whole product feature | Rated by part 2: impact from the product feature's business role; likelihood from how tight the coupling is (a modified shared component is High; shared data read only is Medium; an indirect or configuration-only link is Low) |
| Inherited – unchanged | Not tested by this project | Listed once as out of scope, grouped by product module, not feature by feature |
| Unclassified | Not planned until answered | "To be rated" with its Q-ID |

Regression rules:

- Plan a regression TR row only for Inherited – impacted items. Its Requirement IDs cell names both the project item that causes the impact and the product section it affects.
- Depth follows priority (analysis-rules part 3): Critical and High impacted items get dedicated regression checks on the impact path; Medium get sampled checks; Low get no dedicated check, are covered by smoke or the journeys that pass through them, and leave a residual-risk row (RR).
- A Critical product journey that a customization passes through gets an end-to-end scenario or a regression path through it (analysis-rules part 4), not a full retest of the product module.
- Do not plan regression for product features with no evidence of impact, even if they are important.
- Existing product test assets for impacted items are "Reusable" in effort optimization (analysis-rules part 5), with a check that they still match the customized behavior.

## 5. Gaps to ask about

These are **blocking** questions, because they change what is tested:

- The documents do not list the project's customizations, configurations, or integrations, or describe them too vaguely to classify.
- A project item refers to product behavior but does not say whether it changes it.
- An impact is likely from the inputs (for example a shared entity is named) but cannot be confirmed.
- The product specification version does not match the product version the project is built on, or that version is not stated.

Ask each one with the product section and project ID it concerns. Keep the affected items Unclassified until answered; do not test them as unchanged and do not test them as customized.

## 6. Where it goes in the documents

- **Strategy 0:** the product specification file and version in the inputs table, and a note if it could not be navigated by structure.
- **Strategy 3:** one sentence each on what is new, customized, configured, and integrated, and on the regression focus. No feature list.
- **Strategy 7.1:** in-scope items by class, with project and product references. **7.2:** "Inherited – unchanged product functionality", one line per product module, with a readable source (for example "Product specification, reporting chapter: standard reports, not changed by this project"). Unclassified items appear in neither list; they are in `questions-and-assumptions.md`.
- **Strategy 11.2:** customization impact areas named among the high-level priorities when they rate Critical or High.
- **Plan 1:** the class in the Specification / Scope cell; both references in Source / Confidence.
- **Plan 2:** the change class and coupling cited as likelihood drivers.
- **Plan 5.4 Customization impact map** (the one home for it): `Project item (ref) | Class | Product area affected (product spec ref) | Impact path | Evidence | Regression TR | Priority`. One row per established impact; Unclassified items with their Q-ID.
- **Plan 7:** reuse of product test assets; **Plan 10:** product areas left without regression and their residual risk.
