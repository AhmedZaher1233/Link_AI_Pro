# Journey steps — US-3 Close a request
**Story:** US-3 — Close a request
**Spec:** docs/specs/close.md — sha256 {hash}
**Requirement IDs:** REQ-30
**TC document:** Testing/Manual_Test/TestCases/US-3-close/TEST-CASES-close.md
**Ledger:** Testing/Test-Execution/US-3-close/TC-LEDGER-close.md
**Reports:** Testing/Automation/reports/US-3-close
**Implemented:** yes
**Base URL:** https://qa.example.test
**Locale:** en

## Accounts
| Role | Username | Note |
|---|---|---|
| Requester | requester.user | — |

## Data
| ID | Data item | Must look like | Best way to get it |
|---|---|---|---|

## E2E-001 · step 3
**Main step:** the requester closes it
**Role:** Requester
**Requirement IDs:** REQ-30
**Precondition:** —
**Checkpoint:** The request ends as "Closed" and leaves the open list.
**Reuses:** —
**Steps:**
1. Go back to the window of Requester [A1] and refresh "My requests" — confirm the request shows as "Approved".
2. Open it and click "Close" — confirm the status "Closed" shows.
