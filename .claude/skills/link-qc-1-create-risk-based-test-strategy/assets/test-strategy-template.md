# Test Strategy – {Project name}

<!-- Fill using references/section-rules.md. Remove these comments and all {braces} from the final document. Sections 11, 13, 14, and 15 extend the organization template. Detailed, actionable content (per-item priorities and justifications, allocations, data, scenarios, optimizations, sequence, residual risks) goes in the companion detailed-testing-plan.md, never here. Questions and assumptions go in questions-and-assumptions.md, never here: no Q-IDs, no question counts. Missing information reads "To be confirmed by {role}". -->

## 0. Documentation Updates

| Version No. | Date | Description | Modified by |
|---|---|---|---|

<!-- While Draft, leave the table without rows and keep the line below. At QC Lead approval, add 00.01 "Approved by QC Lead {name}, {date}." and delete the line. After approval, every change adds a row. -->
*Versioning starts at QC Lead approval.*

**Status:** {Draft / Approved / Revised – pending QCL approval}
**QC Lead approval:** {Pending / name, date}
**Product or derived from a product:** {Yes / No} (user, {date})
**Companion document:** `Testing/Test-Strategy/detailed-testing-plan.md`: requirements matrix, per-item priorities and justifications, level allocation, test data, coverage, end-to-end scenarios, effort optimization, execution sequence, risk visibility
**Questions and assumptions:** `Testing/Test-Strategy/questions-and-assumptions.md`

**Inputs used**

| Input | File | Version (sha256, first 12 characters) or date | Status and effect if not provided |
|---|---|---|---|
| Specification or RSD | | | |
| Steering documents (L1, L2, L3) | | | |
| Learning file | | | |
| Delivery timeline | | | {Provided / Not provided: planned by risk; estimates to validate in Plan 9.4} |
| Testing resources (number, availability) | | | {Provided / Not provided: planned by risk; estimates to validate in Plan 9.4} |

**How to read these documents:** items are Confirmed (from a document or the user), Recommendation (RC-###), or Assumption (A-###, described in the questions and assumptions file). Priorities are Critical, High, Medium, Low (11.1). TR = testing requirement, TA = how it is tested, E2E = end-to-end scenario, OPT = effort optimization, RR = residual risk, EST = effort or duration estimate, RS = run sheet row (all in the plan); R = project risk, C = order or parallel constraint, T = tool, S = skill.

## 1. Introduction

A Test Strategy is a plan for defining an approach to the Software Testing Life Cycle (STLC). It guides QC team to define test coverage and testing scope. It helps testers get a clear picture of the project testing scope and strategy at any instance. The possibility of missing any test activity is very low when there is a proper test strategy in place.

This document is also considered an agreement with the project stakeholders for the testing scope to be aligned about the testing activities needed in the scope of the project.

## 2. Terms and Definitions

| Term | Definition |
|---|---|
| Azure DevOps | Microsoft platform used to manage user stories, test plans, test cases, and bugs |
| QCL | QC Lead |
| RBT | Risk-Based Testing: testing depth, order, and effort set by risk exposure |
| Residual risk | Risk that remains after the planned testing |
| RSD | Requirements Specification Document |
| UAT | User acceptance testing |

## 3. Project Scope Overview

## 4. Risks & Dependencies

### 4.1 Risk register

<!-- Project-level risks only, per analysis-rules part 10: ask for the project facts first. Risk: one plain sentence, 30 words at most, starting with what is affected, never with "Because", "Since", or "Due to". Evidence: the cause, stated only here; may be "Asked {date}, not confirmed". Mitigation: one or two short sentences, each starting with an action verb (Assign, Agree, Confirm, Get), with a fallback if the action may not be possible; a project action, not "clarify" or "test more"; no owner name, no repeat of "Closed when". One row per cause. No product failures, bugs, or requirement questions. Sort by Owner, High × High first within an owner. -->

| ID | Risk | Evidence | Likelihood | Impact | Mitigation | Owner | Status | Closed when |
|---|---|---|---|---|---|---|---|---|

### 4.2 Specification dependencies and conflicts

<!-- Constraints (C-###), not risks: no ratings, never repeated in 4.1. Type: "Cannot run in parallel" or "Must be tested first". If there are none, say so in one line. Sort by Owner. -->

| ID | Type | Specifications | Reason and evidence | Effect on the project | Scheduling response | Owner | Linked IDs |
|---|---|---|---|---|---|---|---|

### 4.3 Recommendations

| ID | Recommendation | Reason and facts it rests on | Needs confirmation from | Linked IDs |
|---|---|---|---|---|

## 5. Project Team

| Role | Name |
|---|---|
| The Owner Region | |
| PM | |
| DM | |
| TL | |
| Frontend Lead | |
| Business Analyst | |
| QC lead | |
| QCE team | |

<!-- Tester names, number, and availability only as stated in the inputs. When still not known after asking: "Not provided: see Plan 9.4". For shared testers, state the phase they join. -->

## 6. Project Timeline

**Release 1 timeline:**

| | Start | End |
|---|---|---|
| Development and testing | | |
| Acceptance on staging or Live | | |
| Security Testing | | |
| UAT | | |
| Go Live | | |

**Notes:** The above dates are subject to be changed according to the changes at the plan.

<!-- Dates only from the timeline. Add fixed business dates, shared testers' phases, and UAT sign-off below the table when confirmed. With no timeline after asking: "Not provided" in every cell, and this line: "No delivery timeline provided. Testing is sequenced by risk (Plan 8); estimates that need the timeline are in Plan 9.4." No Q-ID. -->

## 7. Project Scope

### 7.1 In scope

### 7.2 Out of scope

<!-- Source: readable text plus a very brief description, never an ID or prefix alone. -->

| Out of scope | Reason | Source |
|---|---|---|

## 8. Languages

## 9. Browsers Compatibility

### 9.1 Browsers

### 9.2 Devices and viewports

## 10. Testing Tools

| ID | Tool | Use | Decision | Linked TA IDs |
|---|---|---|---|---|

## 11. Test Approach

### 11.1 Risk-based testing approach

<!-- Objective; risk factors; exposure matrix and overrides; depth per priority; protected quality controls; how effort follows priority; sequencing principles. No per-item ratings. -->

**Objective:**

**How risk is rated:**

| Impact \ Likelihood | High | Medium | Low |
|---|---|---|---|
| **High** | Critical | High | Medium |
| **Medium** | High | Medium | Low |
| **Low** | Medium | Low | Low |

**Test depth per priority:**

| Aspect | Critical | High | Medium | Low |
|---|---|---|---|---|

**Protected quality controls (never reduced for speed):**

**Effort and sequence:**

### 11.2 High-level testing priorities

| Priority | Areas | What it means for effort |
|---|---|---|
| Critical | | |
| High | | |
| Medium | | |
| Low | | |

Per-item priorities and justifications: Detailed Testing Plan, section 2.

### 11.3 Functional scope

| Testing type | Decision | Reason |
|---|---|---|

### 11.4 Non-functional scope

| Testing type | Decision | Reason |
|---|---|---|
| Security | | |
| Performance | | |
| Accessibility | | {WCAG Level AA (A-###) / standard stated in the inputs, with its source} |
| Compatibility | | |

### 11.5 Test levels and black-box or white-box scope

<!-- Sort by Owner. -->

| Test level | In scope | Covers in this project | Black-box or white-box | Owner |
|---|---|---|---|---|

### 11.6 End-to-end testing approach

<!-- High level: journey types and why, roles and systems crossed, environment, manual or automated and when. No scenario list. -->

Scenarios: Detailed Testing Plan, section 6.

### 11.7 Manual and automation strategy

### 11.8 Automation coverage expectations

### 11.9 QC and Development responsibilities

| Scope assigned to Development | Reason | Expected coverage | Evidence QC receives | Due before | Linked TA IDs |
|---|---|---|---|---|---|

### 11.10 Test environments

| Environment | Purpose | Availability | Restrictions |
|---|---|---|---|

Test data per environment: Detailed Testing Plan, section 4.

## 12. Planned Testing Activities During the Project Phases

Execution waves and parallel work: Detailed Testing Plan, section 8. Full activity details and linked test allocations: section 9. Effort and duration estimates, and those awaiting validation: section 9.4.

### 12.1 Initiation Phase

| Activity | Status or applicability | Details |
|---|---|---|
| Review RSD | | |
| Review RSD after applying customer's review comments | | |
| Review design against RSD | | |
| Review design after applying customer's review comments | | |
| Prepare test strategy document | | |
| Prepare test activities estimates | | |
| Assign resources | | |

### 12.2 Implementation Phase

| Activity | Status or applicability | Details |
|---|---|---|
| Create Test Plan and test cases on Azure DevOps, linked to related User Stories | | |
| Apply test cases review comments | | |
| Run all test cases through the Azure DevOps Test Plan on the testing server | | |
| Test browsers compatibility | | |
| Review the implementation against the design | | |
| Run form validations and user interface checklists | | |
| Test permissions per role | | |
| End-to-end journeys | | |
| Regression and retesting bugs | | |
| Content review (spelling, resource files) | | |
| Responsive testing | | |
| Performance testing | | |
| Security testing | | |
| Accessibility testing | | |

### 12.3 Delivery Phase

| Activity | Status or applicability | Details |
|---|---|---|
| Prepare UAT document | | |
| Execute UAT document test cases on the staging environment prior to delivering it to the customer | | |
| Run regression testing on Live environment | | |

## 13. Entry and Exit Criteria

### 13.1 Project entry criteria

### 13.2 Project exit criteria

## 14. Downstream Handoff

<!-- Plain language. IDs only in brackets after a description, never as bare ranges. -->

### 14.1 Status and scope

### 14.2 What later stages receive

| Handoff item | What it is and why it matters | Next stage (skill) | Where to find it | Ready to start? |
|---|---|---|---|---|

### 14.3 Changes in this run

## 15. Skills Usage

| ID | Skill / agent | Location | Responsibility | Used for | Stage | Decision | Required inputs | Limitations or gaps |
|---|---|---|---|---|---|---|---|---|

**Gaps**

| Activity | Gap | Recommendation |
|---|---|---|

## Appendix A. Tool Recommendation Register

<!-- Only when external tools or skills are recommended. Otherwise remove. -->
