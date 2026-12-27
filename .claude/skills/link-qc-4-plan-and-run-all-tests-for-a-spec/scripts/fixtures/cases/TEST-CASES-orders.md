# Test Cases — orders
**Status:** APPROVED
**Scope:** The Orders screens of the sample application: list, details, new order, cancel, delete.
**Generated:** 2026-01-10
**Source version:** pasted text — not versioned
**Spec-folder copy:** docs/specs/orders/test-cases/
**Review page language:** English — no review page (lite)
**Entry case:** fresh design
**Implementation status:** Cannot be validated — not yet checked live
**Requirement IDs covered:** REQ-1, REQ-2, REQ-3, REQ-4, REQ-5, REQ-6, REQ-7, REQ-8, REQ-9
**Total test cases:** 13 (8/3/2; 0 with a language pass)
**Run-stage mapping:** happy-path + edge-case → @positive · rejection/guard assertions → @negative
**Patterns applied / skipped:** Languages: primary en, no second language.
**MCP validation:** 0 validated / 0 enhanced / 0 inferred / 0 discrepancy / 0 not-implemented / 13 draft — not app-validated (optional: link-qc-5.1-validate-test-cases-live-in-app-lite)
**App validation progress:** 0/13 TCs observed live (0%)
**Smoke TCs:** 2
**Automation candidates:** 9 of 13
**Requirement coverage (weighted):** 100% — Full 9 / Partial 0 / None 0 of 9 acceptance criteria
**Manual-only scenarios:** 4 (High 1 · Medium 2 · Low 1)
**Tag convention:** —

## Summary
| ID | Type | Locale | Requirement | Stage | Smoke | Automation Candidate | Data effect | Shared data | Tags | Validation | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-001 | happy-path | en | REQ-1 | @positive | YES | YES | read-only | — | — | draft — not app-validated | The Orders list shows after sign-in |
| TC-002 | happy-path | en | REQ-1 | @positive | YES | YES | read-only | — | — | draft — not app-validated | The order details open from the list |
| TC-003 | happy-path | en | REQ-2 | @positive | NO | YES | creates | — | — | draft — not app-validated | A new order is saved and listed |
| TC-004 | negative | en | REQ-4 | @negative | NO | YES | read-only | — | derived | draft — not app-validated | A Viewer cannot open "New order" |
| TC-005 | negative | en | REQ-3 | @negative | NO | YES | read-only | — | — | draft — not app-validated | Quantity 0 is rejected |
| TC-006 | edge-case | en | REQ-5 | @positive | NO | NO | modifies | — | — | draft — not app-validated | Cancelling an order twice keeps one cancellation |
| TC-007 | happy-path | en | REQ-6 | @positive | NO | YES | read-only | — | — | draft — not app-validated | The list filters by status |
| TC-008 | happy-path | en | REQ-7 | @positive | NO | NO | creates | — | — | draft — not app-validated | The customer gets the confirmation email |
| TC-009 | edge-case | en | REQ-8 | @positive | NO | YES | read-only | — | — | draft — not app-validated | An archived order shows as read-only |
| TC-010 | edge-case | en | REQ-2 | @positive | NO | NO | read-only | — | — | draft — not app-validated | The total updates when the quantity changes |
| TC-011 | happy-path | en | REQ-9 | @positive | NO | YES | deletes | — | — | draft — not app-validated | A draft order can be deleted |
| TC-012 | happy-path | en | REQ-2 | @positive | NO | YES | read-only | — | — | draft — not app-validated | The order is stored with the status New |
| TC-013 | happy-path | en | REQ-4 | @positive | NO | NO | read-only | — | — | draft — not app-validated | A Viewer sees the Orders list |

## Test Cases
### TC-001 — The Orders list shows after sign-in
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-1
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Look at the list — confirm "Order 1001" [D1] shows.
- **Expected Result:** The Orders list shows after sign-in.
- **Data Oracle:** —
- **Smoke:** YES
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-002 — The order details open from the list
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-1
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "Order 1001" [D1] — confirm the heading "Order details" shows.
- **Expected Result:** The order details open from the list.
- **Data Oracle:** —
- **Smoke:** YES
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-003 — A new order is saved and listed
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-2
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order" — confirm the heading "New order" shows.
  3. Enter "Paper" in "Item" and "3" in "Quantity", then click "Save" — confirm "Order saved" shows.
- **Expected Result:** A new order is saved and listed.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** creates
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-004 — A Viewer cannot open "New order"
- **Type:** negative
- **Locale:** en
- **Requirement:** REQ-4
- **Stage:** @negative
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Viewer [A2] — confirm the heading "Orders" shows.
  2. Look at the toolbar — confirm "New order" does not show.
- **Expected Result:** A Viewer cannot open "New order".
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** derived
- **Validation:** draft — not app-validated

### TC-005 — Quantity 0 is rejected
- **Type:** negative
- **Locale:** en
- **Requirement:** REQ-3
- **Stage:** @negative
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", enter "Paper" in "Item" and "0" in "Quantity", then click "Save" — confirm "Quantity must be greater than 0" shows.
- **Expected Result:** Quantity 0 is rejected.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-006 — Cancelling an order twice keeps one cancellation
- **Type:** edge-case
- **Locale:** en
- **Requirement:** REQ-5
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Open "Order 1002" [D2] and click "Cancel order" — confirm the status "Cancelled" shows.
  3. Press the browser Back button and click "Cancel order" again — confirm "This order is already cancelled" shows.
- **Expected Result:** Cancelling an order twice keeps one cancellation.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** NO
- **Data effect:** modifies
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-007 — The list filters by status
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-6
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Choose "Cancelled" in "Status" — confirm only cancelled orders show.
- **Expected Result:** The list filters by status.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-008 — The customer gets the confirmation email
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-7
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", enter "Ink" in "Item" and "1" in "Quantity", then click "Save" — confirm "Order saved" shows.
  3. [HUMAN] Open the customer mailbox — confirm the email "Your order is confirmed" arrived.
- **Expected Result:** The customer gets the confirmation email.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** NO
- **Data effect:** creates
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-009 — An archived order shows as read-only
- **Type:** edge-case
- **Locale:** en
- **Requirement:** REQ-8
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Open the "Archived order" [D4] — confirm "Save" does not show.
- **Expected Result:** An archived order shows as read-only.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-010 — The total updates when the quantity changes
- **Type:** edge-case
- **Locale:** en
- **Requirement:** REQ-2
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", enter "2" in "Quantity" — confirm "Total" shows 20.
- **Expected Result:** The total updates when the quantity changes.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** NO
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-011 — A draft order can be deleted
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-9
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Open the "Draft order" [D3] and click "Delete" — confirm "Order deleted" shows.
- **Expected Result:** A draft order can be deleted.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** deletes
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-012 — The order is stored with the status New
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-2
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. [DB] Read the order row saved by the last step — confirm its status is "New".
- **Expected Result:** The order is stored with the status New.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

### TC-013 — A Viewer sees the Orders list
- **Type:** happy-path
- **Locale:** en
- **Requirement:** REQ-4
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Viewer [A2] — confirm the heading "Orders" shows.
  2. Look at the list — confirm "Order 1001" [D1] shows.
- **Expected Result:** A Viewer sees the Orders list.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** NO
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** —
- **Validation:** draft — not app-validated

## Enhancement Log
| TC-ID | Validation | What changed | Why | Run |
|---|---|---|---|---|

empty until skill 5.1 runs

## Requirement Coverage Score
| AC | REQ-ID | TC-IDs | Status | What is missing |
|---|---|---|---|---|
| AC1 | REQ-1 | TC-001, TC-002 | Fully Covered | — |
| AC2 | REQ-2 | TC-003, TC-010, TC-012 | Fully Covered | — |
| AC3 | REQ-3 | TC-005 | Fully Covered | — |
| AC4 | REQ-4 | TC-004, TC-013 | Fully Covered | — |

## Manual-Only Scenarios
| Category | TC-ID | Scenario | Why manual | Priority |
|---|---|---|---|---|
| Sequence | TC-006 | Cancel twice with Back | one-time risk check | High |
| Out of browser | TC-008 | Confirmation email | mailbox outside the browser | Medium |
| Calculation | TC-010 | Total follows quantity | one-time check | Medium |
| Role | TC-013 | Viewer sees the list | low value to repeat | Low |

## Potential Bugs
none — written only by skill 5.1

## Open Questions
none

## Open Findings for the Human Reviewer
### Derived expectations — confirm at review
- TC-004 — B1 inverse of a rule — REQ-4 — only an Administrator creates orders — smoke: no — approval: pending
