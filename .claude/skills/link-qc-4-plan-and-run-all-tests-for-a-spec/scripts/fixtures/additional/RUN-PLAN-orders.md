# Run Plan — orders
**Feature:** orders
**Story:** US-7 — Orders
**Run:** 1
**Scope:** everything
**Strategy:** used
**Same account in two browsers:** not proven

## Tasks
| # | Task | Skill | Test cases | Starts after |
|---|---|---|---|---|
| 1 | Add 2 additional test cases to TEST-CASES-orders.md (status stays APPROVED) | 4 (designed by 3L) | TC-014, TC-015 | your approval |
| 2 | Update the detailed testing plan: 3 changes (U-1, U-2, U-3) | 4 | — | 1 |
| 3 | Prepare test data: D2 — UI journey "New order"; D5 — UI journey "Items" | 4 (data worker) | — | 2 |
| 4 | Run the existing automated tests again — smoke | 4 (no worker) | TC-002 | 2 |
| 5 | Run in the browser, step by step — smoke first | 13 run-manual-tests | TC-001, TC-005, TC-006, TC-008, TC-010, TC-014 | 3, 4 |
| 6 | Smoke gate: stop when more than 30 % of the smoke cases fail | 4 | — | 4, 5 |
| 7 | Run in the browser, step by step | 13 run-manual-tests | TC-013 | 6 |
| 8 | Validate live, then automate and run | 5.1 validate-live, then 5.2 automate-and-run | TC-003, TC-004, TC-007, TC-015 | 3, 6, 7 |
| 9 | Automate and run | 5.2 automate-and-run | TC-011 | 6, 8 |
| 10 | Check the results and write one report | 4 (page by 13) | — | all |

## Additional test cases
| TC-ID | Title | Requirement | Type | Priority | Found by | Code evidence | Expected result from |
|---|---|---|---|---|---|---|---|
| TC-014 | A double click on "Save" creates one order | REQ-2 | edge-case | Critical | sequence | src/orders/save.ts:41 — the button stays active while saving | spec REQ-2 (derived) |
| TC-015 | A quantity above the stock is rejected | REQ-3 | negative | High | form validation | src/orders/rules.ts:18 — the stock is read, no test covers it | spec REQ-3 |

### TC-014 — A double click on "Save" creates one order
- **Preconditions:**
  1. The application is running.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", enter "Pens" in "Item" and "4" in "Quantity", then double-click "Save" — confirm "Order saved" shows.
  3. Open the list — confirm only one new order for "Pens" shows.
- **Expected Result:** One order is saved.
- **Data effect:** creates

### TC-015 — A quantity above the stock is rejected
- **Preconditions:**
  1. The item "Low stock item" [D5] has 2 pieces in stock.
- **Steps:**
  1. Open the portal [E1] and sign in as Administrator [A1] — confirm the heading "Orders" shows.
  2. Click "New order", choose "Low stock item" [D5], enter "3" in "Quantity", then click "Save" — confirm "Not enough stock" shows.
- **Expected Result:** The order is not saved.
- **Data effect:** read-only

## Strategy check
| Strategy row | What it asks for this spec | In this plan | Result |
|---|---|---|---|
| TR-001, TA-001 | List, filter, open an order; UI | TC-001, TC-002, TC-007 | followed |
| TR-002, TA-002, RS-002 | Save an order, quantity limits; automate after the roles | TC-003, TC-005, TC-010, TC-014, TC-015 | differs → U-1, U-2, U-3 |
| TR-003, TA-003 | Cancel, delete, email | TC-006, TC-008, TC-011 | followed |
| TR-004, TA-004, RS-001 | A Viewer cannot create an order; roles first | TC-004, TC-013 | followed |
| 4.1 Administrator, 4.1 Viewer | Two accounts | A1, A2 | followed |
| TD-001 | An archived order | TC-009 is not run | not covered: no known way to create an archived order |
| OPT-001 | One browser for the filter checks | Chrome only | followed |
| 10.1 REQ-7 email | No test mailbox | TC-008 stops at the person's step | followed |
| Strategy 8, Strategy 9 | English; Chrome and Edge | English, Chrome | not covered: Edge — skill 13 and 5.2 run one browser |

## Proposed strategy updates
| ID | Section | Row | Column | Now | Proposed | Why (evidence) |
|---|---|---|---|---|---|---|
| U-1 | 1 | TR-002 | Priority | Medium | High | src/orders/save.ts:41 and rules.ts:18: a second save and the stock are not guarded |
| U-2 | 1 | TR-002 | Expected Coverage | Save an order; quantity limits | Save an order; quantity limits; double save; stock limit | the code has both paths, the strategy names neither |
| U-3 | 5.1 | TR-002 | Gap | Stock limit | — | closed by TC-015 |

## Groups
| Group | Doc | Skill | Model | Lane | Runs after | TCs | Time limit | Reason |
|---|---|---|---|---|---|---|---|---|
| L | main | lead | — | B | — | TC-002 | 5 min | automated smoke, TC unchanged — the lead re-runs it first |
| A | main | 13 | session | B | L | TC-001, TC-005, TC-006, TC-008, TC-010, TC-014 | 15 min | smoke by CLI, a changing area, one risk sequence, one human step, one one-time check |
| C | main | 13 | sonnet | D | — | TC-013 | 9 min | not an automation candidate |
| B | main | 5.1>5.2 | sonnet | A | A, C | TC-003, TC-004, TC-007, TC-015 | 25 min | stable and worth repeating |
| D | main | 5.2 | sonnet | A | B | TC-011 | 13 min | its draft order exists once — straight to 5.2 |

## Routing
| Doc | TC-ID | Data | Implemented | Automated | Helper | Area changing | Core regression | Special | Consumes | Rule | Skill | Group | Reason |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| main | TC-001 | ready | yes | none | no | no | no | — | no | 11 | 13 | A | smoke, no automated test (TC) |
| main | TC-002 | ready | yes | same | no | no | no | — | no | 5 | lead | L | tests/orders.spec.ts holds it, hash unchanged (automation map) |
| main | TC-003 | ready | yes | none | no | no | no | — | no | 14 | 5.1>5.2 | B | candidate, stable area (TC + strategy) |
| main | TC-004 | ready | yes | none | no | no | no | — | no | 14 | 5.1>5.2 | B | candidate, stable area (TC + strategy) |
| main | TC-005 | ready | yes | none | no | yes | no | — | no | 9 | 13 | A | the quantity rule changed in the last commits (code) |
| main | TC-006 | prepare | yes | none | no | no | no | risk | no | 13 | 13 | A | cancel twice with Back — a risk sequence (TC + code) |
| main | TC-007 | ready | yes | none | no | no | no | — | no | 14 | 5.1>5.2 | B | candidate, stable area (TC + strategy) |
| main | TC-008 | ready | yes | none | no | no | no | — | no | 4 | 13 | A | [HUMAN] step (TC) |
| main | TC-009 | missing | yes | none | no | no | no | — | no | 1 | not-run | — | D4 has no known way (TC + data look) |
| main | TC-010 | ready | yes | none | no | no | no | one-time | no | 13 | 13 | A | one-time check (TC + code) |
| main | TC-011 | ready | yes | none | no | no | no | — | once | 14 | 5.2 | D | candidate; its data cannot be prepared again (TC + data look) |
| main | TC-012 | ready | yes | none | no | no | no | — | no | 8 | listed | — | [DB] step and no helper (TC + code) |
| main | TC-013 | ready | yes | none | no | no | no | — | no | 15 | 13 | C | not an automation candidate (TC) |
| main | TC-014 | ready | yes | none | no | no | no | risk | no | 13 | 13 | A | double save — a risk sequence (TC + code) |
| main | TC-015 | prepare | yes | none | no | no | no | — | no | 14 | 5.1>5.2 | B | candidate, stable area (TC + strategy) |

## Not run
| Doc | TC-ID | Why | Needs |
|---|---|---|---|
| main | TC-009 | data missing: D4 has no known way to create it | an archived order from the team |
| main | TC-012 | [DB] step and the project has no DB helper | a person, or a DB helper in the automation project |

## Data
| Doc | Item | State | Way | Records |
|---|---|---|---|---|
| main | D1 | ready | — | 1 |
| main | D2 | prepare | UI journey "New order" | 1 |
| main | D3 | ready | — | 1 |
| main | D5 | prepare | UI journey "Items" | 1 |
