# Test Cases — orders
**Status:** PENDING HUMAN REVIEW
**Scope:** Additional test cases for risk the code shows and no test case covers.
**Generated:** 2026-01-12
**Source version:** pasted text — not versioned
**Spec-folder copy:** —
**Requirement IDs covered:** REQ-2, REQ-3
**Total test cases:** 2 (0/1/1; 0 with a language pass)
**MCP validation:** 0 validated / 0 enhanced / 0 inferred / 0 discrepancy / 0 not-implemented / 2 draft — not app-validated
**App validation progress:** 0/2 TCs observed live (0%)
**Smoke TCs:** 0
**Automation candidates:** 1 of 2
**Manual-only scenarios:** 1 (High 1 · Medium 0 · Low 0)

## Summary
| ID | Type | Locale | Requirement | Stage | Smoke | Automation Candidate | Data effect | Shared data | Tags | Validation | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-014 | edge-case | en | REQ-2 | @positive | NO | NO | creates | — | derived, critical | draft — not app-validated | A double click on "Save" creates one order |
| TC-015 | negative | en | REQ-3 | @negative | NO | YES | read-only | — | high | draft — not app-validated | A quantity above the stock is rejected |

## Test Cases
### TC-014 — A double click on "Save" creates one order
- **Type:** edge-case
- **Locale:** en
- **Requirement:** REQ-2
- **Stage:** @positive
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", enter "Pens" in "Item" and "4" in "Quantity", then double-click "Save" — confirm "Order saved" shows.
  3. Open the list — confirm only one new order for "Pens" shows.
- **Expected Result:** One order is saved.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** NO
- **Data effect:** creates
- **Shared data:** —
- **Tags:** derived, critical
- **Validation:** draft — not app-validated

### TC-015 — A quantity above the stock is rejected
- **Type:** negative
- **Locale:** en
- **Requirement:** REQ-3
- **Stage:** @negative
- **Preconditions:**
  1. The item "Low stock item" [D5] has 2 pieces in stock.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", choose "Low stock item" [D5], enter "3" in "Quantity", then click "Save" — confirm "Not enough stock" shows.
- **Expected Result:** The order is not saved.
- **Data Oracle:** —
- **Smoke:** NO
- **Automation Candidate:** YES
- **Data effect:** read-only
- **Shared data:** —
- **Tags:** high
- **Validation:** draft — not app-validated

## Requirement Coverage Score
| AC | REQ-ID | TC-IDs | Status | What is missing |
|---|---|---|---|---|
| AC2 | REQ-2 | TC-014 | Fully Covered | — |
| AC3 | REQ-3 | TC-015 | Fully Covered | — |

## Manual-Only Scenarios
| Category | TC-ID | Scenario | Why manual | Priority |
|---|---|---|---|---|
| Sequence | TC-014 | Double click on Save | one-time risk check | High |

## Open Findings for the Human Reviewer
### Derived expectations — confirm at review
- TC-014 — B2 necessary consequence — REQ-2 — one save makes one order — smoke: no — approval: pending
