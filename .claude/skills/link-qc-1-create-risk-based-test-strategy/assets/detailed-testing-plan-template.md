# Detailed Testing Plan – {Project name}

<!-- Fill using references/section-rules.md ("Detailed Testing Plan"). Remove these comments and all {braces}. Actionable detail only: the risk method, project risks, recommendations, tools, and skills are defined in the Test Strategy, and questions and assumptions in questions-and-assumptions.md; cite them here by ID. No existing bugs or test case statuses. -->

**Companion to:** `Testing/Test-Strategy/test-strategy.md`
**Status and version:** see Test Strategy section 0.
**Labels, IDs, and risk method:** as defined in Test Strategy sections 0 and 11.1.
**Questions (Q) and assumptions (A):** `Testing/Test-Strategy/questions-and-assumptions.md`

## 1. Testing Requirements Matrix

| ID | Specification / Scope | Requirement IDs | Testing Type | Applicability | Expected Coverage | Priority | Source / Confidence |
|---|---|---|---|---|---|---|---|

## 2. Risk-Based Prioritization

<!-- One row per Required or Recommended TR and per E2E, Critical first. No evidence → "To be rated (Q-###)". -->

| Item (TR / E2E) | Business impact | Failure likelihood (drivers) | Consequence | Exposure | Override | Priority | Justification | Evidence |
|---|---|---|---|---|---|---|---|---|

## 3. Test Level Allocation

<!-- One table per test level, Static first; sort each by Owner. -->

| ID | Testing requirement | Requirement IDs | Test Level | Testing Approach | Tool / Framework | Environment | Priority | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|

## 4. Test Data Requirements

### 4.1 Accounts by role

<!-- Sort by Owner. -->

| Role | Environment | Needed for | Source | Owner | Status |
|---|---|---|---|---|---|

### 4.2 Data items

<!-- Sort by Owner. -->

| ID | Data item | What it proves | Environment | Source | Owner | Priority | Status | Linked TA / E2E |
|---|---|---|---|---|---|---|---|---|

## 5. Coverage and Traceability

### 5.1 Traceability

<!-- Contract table: other skills read the Priority of a requirement here. Keep these columns, in this order. Each requirement ID exactly as its source writes it, comma-separated, never a range. -->

| Requirement IDs | TR | Priority | TA | E2E | Existing test cases | Gap |
|---|---|---|---|---|---|---|

### 5.2 Coverage summary

| Coverage area | Expected result | Status | Linked IDs |
|---|---|---|---|

### 5.3 Existing test assets

<!-- What they cover and whether they match the requirements. Never their results. -->

### 5.4 Customization impact map

<!-- Product-based projects only (references/product-based-projects.md); remove this section otherwise. One row per established impact; Unclassified items with their Q-ID. -->

| Project item (ref) | Class | Product area affected (product spec ref) | Impact path | Evidence | Regression TR | Priority |
|---|---|---|---|---|---|---|

## 6. Detailed End-to-End Scenarios

| ID | Scenario | Roles in order | Journey (main steps and checkpoints) | Requirement IDs | Test data | Priority | Linked TA | Status |
|---|---|---|---|---|---|---|---|---|

Paths not covered by a scenario: section 10.1.

## 7. Effort Optimization

| ID | Optimization | Type | Affected items | Evidence it is safe | Effort saved | Residual risk (RR) | Approval needed from |
|---|---|---|---|---|---|---|---|

## 8. Execution Sequence and Parallel Work

Milestone dates: Test Strategy section 6. Specifications that cannot run in parallel or must be tested first: Test Strategy section 4.2, cited here by C-ID. {If no timeline was provided: "No timeline provided; waves have start conditions, not dates."}

| Wave | Activities | Priorities covered | Start condition | Runs in parallel with | Linked TA / E2E |
|---|---|---|---|---|---|

### 8.1 Run sheet

<!-- Contract table: one row per skill run, read by whoever starts the skills. Keep these columns, in this order. Skill = a suite skill as the session lists it, or "manual — no skill". Ready = yes, or no (Q-###). -->

| Order | Wave | Skill | Scope | Priority | Runs after | Parallel with | Ready | Linked TA / E2E |
|---|---|---|---|---|---|---|---|---|

## 9. Testing Activities in Detail

### 9.1 Initiation Phase

| Validations | Status | Linked IDs |
|---|---|---|
| Review RSD | | |
| Review RSD after applying customer's review comments | | |
| Review design against RSD | | |
| Review design after applying customer's review comments | | |

### 9.2 Implementation Phase

#### 9.2.1 Test cases design

| Validations | Linked IDs |
|---|---|
| Create Test Plan on Azure DevOps | |
| Create test cases on Azure DevOps, linked to related User Stories | |
| Apply test cases review comments | |

**Linking rule:**

#### 9.2.2 Testing

| Validations | Linked TA IDs |
|---|---|
| Run all test cases through the Azure DevOps Test Plan on the testing server | |
| Test browsers compatibility | |
| Review the implementation against the design | |
| Run form validations and user interface checklists | |
| Test permissions per role | |
| Run end-to-end scenarios (section 6) | |
| Regression and retesting bugs | |

##### Content review

| Validations | Linked TA IDs |
|---|---|
| Review spelling and terminology | |
| Review the resources files | |

##### Responsive testing

##### Performance testing

| Validations | Linked TA IDs |
|---|---|

##### Security testing

| Validations | Linked TA IDs |
|---|---|

##### Accessibility testing

<!-- Standard: Test Strategy section 11.4. -->

| Validations | Linked TA IDs |
|---|---|

### 9.3 Delivery Phase

#### 9.3.1 Staging Acceptance

| Validations | Linked IDs |
|---|---|
| Prepare UAT document | |
| Execute UAT document test cases on the staging environment prior to delivering it to the customer | |

**UAT scope (TR IDs):**

#### 9.3.2 Live Acceptance

| Validations | Linked TA IDs |
|---|---|
| Run regression testing on Live environment | |

### 9.4 Effort and Duration Estimates

<!-- Analysis-rules part 12. Relative sizes from cited drivers. No date, duration, tester count, availability, or rate that the inputs do not state. Every row that needs the timeline, resources, or availability reads "To be validated". -->

| ID | Activity or wave | Relative size | Basis (cited drivers) | Duration or time budget | Needs for validation | Status | Validated by (role) |
|---|---|---|---|---|---|---|---|

**Critical path:**

**Parallel tracks (if more testers are available):**

## 10. Risk Visibility

### 10.1 Testing gaps

| Item | Gap | Cause (Q / R / OPT) | Effect on quality | Action |
|---|---|---|---|---|

### 10.2 Dependencies of test work

<!-- Agreed deliveries from another party only. An unconfirmed one is a risk in Test Strategy 4.1, not here. -->

| Test work | Depends on | Provided by | Agreed date and source | Effect if late | Fallback |
|---|---|---|---|---|---|

### 10.3 Residual risks

| ID | Area | Residual risk after planned testing | Source | Likelihood | Impact | Accepted by (role) | Linked IDs |
|---|---|---|---|---|---|---|---|
