# Test Data — orders
**Story:** US-7 · **TC document:** TEST-CASES-orders.md (2026-01-10) · **Environment:** not checked
**Data items:** 4 — ready 3 · missing 1 · impossible 0 · unknown 0
**Accounts needed:** 2 accounts — 2 confirmed · 0 unknown
**Environment rows:** 1 — 1 ready · 0 unknown

## 0. Environment
| ID | What | Value | Status |
|---|---|---|---|
| E1 | Application base URL (the portal) | https://qa.example.test | READY |

## 1. Accounts
| ID | Role | Username | Status | Used by TCs | Note |
|---|---|---|---|---|---|
| A1 | Administrator | admin.user | READY | TC-001, TC-002, TC-003, TC-005, TC-006, TC-007, TC-008, TC-009, TC-010, TC-011, TC-012 | Creates and cancels orders |
| A2 | Viewer | viewer.user | READY | TC-004, TC-013 | Sees orders only |

## 2. Test data at a glance
| # | Data item (plain name) | Must look like | Used by TCs | Status | Best way to get it |
|---|---|---|---|---|---|
| D1 | "Order 1001" | An order with the status New | TC-001, TC-002, TC-013 | READY | Exists in the application |
| D2 | "Order 1002" | An order with the status New, not cancelled | TC-006 | READY | Create it through "New order" |
| D3 | "Draft order" | An order with the status Draft | TC-011 | READY | Exists once — a draft cannot be created again |
| D4 | "Archived order" | An order older than one year | TC-009 | MISSING | No way known to create it |

## 3. Data item details
### D1 — "Order 1001"
An order with the status New.

## 4. Problems — data that cannot be created or is unclear
| # | Data item | Problem | Why | What the QC / PO must decide |
|---|---|---|---|---|
| D4 | "Archived order" | No way to create it | Archiving runs once a year | Who can supply one |

## 5. How to prepare the missing data
D4 needs a person.

## 6. Open questions for the QC / PO
none
