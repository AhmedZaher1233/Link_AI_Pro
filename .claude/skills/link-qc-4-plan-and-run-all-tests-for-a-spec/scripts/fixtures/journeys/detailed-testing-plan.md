# Detailed Testing Plan — Sample application

## 5. Coverage and Traceability

### 5.1 Traceability

| Requirement IDs | TR | Priority | TA | E2E | Existing test cases | Gap |
|---|---|---|---|---|---|---|
| REQ-1, REQ-2 | TR-001 | Critical | TA-001 | E2E-001 | — | — |
| REQ-20 | TR-002 | High | TA-002 | E2E-001, E2E-002 | — | — |
| REQ-30 | TR-003 | High | TA-003 | E2E-001 | — | — |

## 6. Detailed End-to-End Scenarios

| ID | Scenario | Roles in order | Journey (main steps and checkpoints) | Requirement IDs | Test data | Priority | Linked TA | Status |
|---|---|---|---|---|---|---|---|---|
| E2E-001 | A request is approved and closed | Requester → Approver → Requester | The requester submits a request → the approver approves it → the requester closes it | REQ-1, REQ-2, REQ-20, REQ-30 | TD-001 | Critical | TA-001 | Ready |
| E2E-002 | A request is returned for changes | Requester → Approver | 1. The requester submits a request 2. The approver returns it | REQ-2, REQ-20, REQ-21 | — | High | TA-002 | Needs Clarification (Q-004) |

Paths not covered by a scenario: section 10.1.

## 7. Effort Optimization
