# Detailed Testing Plan – Sample application

**Companion to:** `Testing/Test-Strategy/test-strategy.md`

## 1. Testing Requirements Matrix

| ID | Specification / Scope | Requirement IDs | Testing Type | Applicability | Expected Coverage | Priority | Source / Confidence |
|---|---|---|---|---|---|---|---|
| TR-001 | Orders list | REQ-1, REQ-6, REQ-8 | Functional | Required | The list shows, filters and opens an order | High | Confirmed |
| TR-002 | New order | REQ-2, REQ-3 | Functional | Required | Save an order; quantity limits | Medium | Confirmed |
| TR-003 | Order changes | REQ-5, REQ-7, REQ-9 | Functional | Required | Cancel, delete, confirmation email | High | Confirmed |
| TR-004 | Roles | REQ-4 | Access control | Required | A Viewer cannot create an order | Critical | Confirmed |
| TR-005 | New order | REQ-2 | Performance | Not Applicable | — | — | No target; internal use |
| TR-006 | Profile | REQ-40 | Functional | Required | Change the phone number | Low | Confirmed |

## 2. Risk-Based Prioritization

| Item (TR / E2E) | Business impact | Failure likelihood (drivers) | Consequence | Exposure | Override | Priority | Justification | Evidence |
|---|---|---|---|---|---|---|---|---|
| TR-004 | High | Medium (roles) | Severe | High | Protected area | Critical | A Viewer must not create orders. | REQ-4 |
| TR-001 | High | Medium (many filters) | Moderate | High | — | High | The list is the entry to all work. | REQ-1 |
| TR-003 | High | Medium (states) | Moderate | High | — | High | A wrong state blocks delivery. | REQ-5 |
| TR-002 | Medium | Medium (limits) | Moderate | Medium | — | Medium | A wrong order can be corrected. | REQ-2 |
| TR-006 | Low | Low | Minor | Low | — | Low | Rarely used. | REQ-40 |

## 3. Test Level Allocation

### System

| ID | Testing requirement | Requirement IDs | Test Level | Testing Approach | Tool / Framework | Environment | Priority | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| TA-001 | List and details | REQ-1, REQ-6, REQ-8 | System | Black-box, UI | Playwright | QC | High | QC team | Ready |
| TA-002 | Save and limits | REQ-2, REQ-3 | System | Black-box, UI | Playwright | QC | Medium | QC team | Ready |
| TA-003 | Cancel, delete, email | REQ-5, REQ-7, REQ-9 | System | Black-box, UI | playwright-cli | QC | High | QC team | Ready |
| TA-004 | Role access | REQ-4 | System | Black-box, UI | Playwright | QC | Critical | QC team | Ready |
| TA-006 | Profile | REQ-40 | System | Black-box, UI | playwright-cli | QC | Low | QC team | Ready |

## 4. Test Data Requirements

### 4.1 Accounts by role

| Role | Environment | Needed for | Source | Owner | Status |
|---|---|---|---|---|---|
| Administrator | QC | TA-001, TA-002, TA-003 | Team | QC team | Available |
| Viewer | QC | TA-004 | Team | QC team | Available |

### 4.2 Data items

| ID | Data item | What it proves | Environment | Source | Owner | Priority | Status | Linked TA / E2E |
|---|---|---|---|---|---|---|---|---|
| TD-001 | An archived order | It is read-only | QC | Unknown | QC team | High | Missing | TA-001 |

## 5. Coverage and Traceability

### 5.1 Traceability

| Requirement IDs | TR | Priority | TA | E2E | Existing test cases | Gap |
|---|---|---|---|---|---|---|
| REQ-1, REQ-6, REQ-8 | TR-001 | High | TA-001 | — | TC-001, TC-002, TC-007, TC-009 | — |
| REQ-2, REQ-3 | TR-002 | Medium | TA-002 | — | TC-003, TC-005 | Stock limit |
| REQ-5, REQ-7, REQ-9 | TR-003 | High | TA-003 | — | TC-006, TC-008, TC-011 | — |
| REQ-4 | TR-004 | Critical | TA-004 | — | TC-004, TC-013 | — |
| REQ-40 | TR-006 | Low | TA-006 | — | — | — |

## 6. Detailed End-to-End Scenarios

| ID | Scenario | Roles in order | Journey (main steps and checkpoints) | Requirement IDs | Test data | Priority | Linked TA | Status |
|---|---|---|---|---|---|---|---|---|

## 7. Effort Optimization

| ID | Optimization | Type | Affected items | Evidence it is safe | Effort saved | Residual risk (RR) | Approval needed from |
|---|---|---|---|---|---|---|---|
| OPT-001 | One browser for the filter checks | Low value | TA-001 | No browser-specific code | Two browser runs | — | QC Lead |

## 8. Execution Sequence and Parallel Work

### 8.1 Run sheet

| Order | Wave | Skill | Scope | Priority | Runs after | Parallel with | Ready | Linked TA / E2E |
|---|---|---|---|---|---|---|---|---|
| RS-001 | 2 | 13-run-manual-tests-with-playwright-cli | Orders: roles | Critical | — | — | yes | TA-004 |
| RS-002 | 4 | 5.2-automate-and-run-playwright-tests-lite | Orders: new order | Medium | RS-001 | — | yes | TA-002 |

## 10. Risk Visibility

### 10.1 Testing gaps

| Item | Gap | Cause (Q / R / OPT) | Effect on quality | Action |
|---|---|---|---|---|
| REQ-7 email | No test mailbox | Q-003 | The email is checked by a person | Ask for a mailbox |
