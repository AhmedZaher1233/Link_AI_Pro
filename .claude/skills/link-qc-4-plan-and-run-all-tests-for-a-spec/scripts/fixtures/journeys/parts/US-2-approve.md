# Journey steps — US-2 Approve a request
**Story:** US-2 — Approve a request
**Spec:** docs/specs/approve.md — sha256 {hash}
**Requirement IDs:** REQ-20
**TC document:** Testing/Manual_Test/TestCases/US-2-approve/TEST-CASES-approve.md
**Ledger:** Testing/Test-Execution/US-2-approve/TC-LEDGER-approve.md
**Reports:** Testing/Automation/reports/US-2-approve
**Implemented:** yes
**Base URL:** https://qa.example.test
**Locale:** en

## Accounts
| Role | Username | Note |
|---|---|---|
| Approver | approver.user | — |

## Data
| ID | Data item | Must look like | Best way to get it |
|---|---|---|---|

## E2E-001 · step 2
**Main step:** the approver approves it
**Role:** Approver
**Requirement IDs:** REQ-20
**Precondition:** —
**Checkpoint:** The request shows as "Approved".
**Reuses:** —
**Steps:**
1. Sign in as Approver [A2] in a second browser window — confirm the new request of the Requester shows in "To approve" with the status "New".
2. Open the request and click "Approve" — confirm the status "Approved" shows.
