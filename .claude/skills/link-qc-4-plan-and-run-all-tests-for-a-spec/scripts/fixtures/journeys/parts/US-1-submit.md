# Journey steps — US-1 Submit a request
**Story:** US-1 — Submit a request
**Spec:** docs/specs/submit.md — sha256 {hash}
**Requirement IDs:** REQ-1, REQ-2
**TC document:** Testing/Manual_Test/TestCases/US-1-submit/TEST-CASES-submit.md
**Ledger:** Testing/Test-Execution/US-1-submit/TC-LEDGER-submit.md
**Reports:** Testing/Automation/reports/US-1-submit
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
| D11 | A category | any active category | UI: "Categories" |

## E2E-001 · step 1
**Main step:** The requester submits a request
**Role:** Requester
**Requirement IDs:** REQ-1, REQ-2
**Precondition:** The application is running.
**Checkpoint:** The request shows as "New" for the approver.
**Reuses:** —
**Steps:**
1. Open the portal [E1] and sign in as Requester [A1] — confirm "My requests" shows.
2. Click "New request", enter a unique title and choose the category [D11] — confirm the title shows.
3. Click "Submit" — confirm the status "New" shows.
