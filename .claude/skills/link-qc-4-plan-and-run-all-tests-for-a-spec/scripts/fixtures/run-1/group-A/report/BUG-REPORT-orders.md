# Bug Report — orders

**User Story:** US-7 — Orders
**Latest phase:** 1
**Bugs:** 2 open · 0 resolved · 0 not checked this run of 2

## Bugs

### BUG-1 — The system doesn't reject a quantity of 0 when the user saves an order
- **TC-ID:** TC-005
- **Requirement:** REQ-3
- **Severity:** High
- **Environment:** test
- **Browser:** Chromium (playwright-cli)
- **Language:** en
- **Build:** unknown
- **Found in phase:** 1
- **Status:** open
- **Root cause:** —
- **Steps to reproduce:**
  1. Sign in as Administrator [A1]
  2. Click "New order"
  3. Enter "Paper" in "Item" and "0" in "Quantity"
  4. Click "Save"
- **Expected:** "Quantity must be greater than 0" shows and nothing is saved.
- **Actual:** "Order saved" shows and the order is listed with the quantity 0.
- **Screenshot:** [attempt-1-failed.png](screenshots/phase-1/TC-005/manual-cli--none--r0/attempt-1-failed.png)
- **Evidence:** "Order saved" shows and the order is listed with the quantity 0.
- **History:**
  - phase 1 — FAIL: seen in the run

### BUG-2 — The system doesn't stop a second cancellation when the user goes Back and cancels again
- **TC-ID:** TC-006
- **Requirement:** REQ-5
- **Severity:** Medium
- **Environment:** test
- **Browser:** Chromium (playwright-cli)
- **Language:** en
- **Build:** unknown
- **Found in phase:** 1
- **Status:** open
- **Root cause:** —
- **Steps to reproduce:**
  1. Sign in as Administrator [A1]
  2. Open "Order 1002" and click "Cancel order"
  3. Press the browser Back button
  4. Click "Cancel order" again
- **Expected:** "This order is already cancelled" shows.
- **Actual:** "Order cancelled" shows again and the history holds two cancellations.
- **Screenshot:** [attempt-1-failed.png](screenshots/phase-1/TC-006/manual-cli--none--r0/attempt-1-failed.png)
- **Evidence:** "Order cancelled" shows again and the history holds two cancellations.
- **History:**
  - phase 1 — FAIL: seen in the run
