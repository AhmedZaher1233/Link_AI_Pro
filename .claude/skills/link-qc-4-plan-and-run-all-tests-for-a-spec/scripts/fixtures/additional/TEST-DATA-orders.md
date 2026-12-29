# Test Data — orders
**Data items:** 1 — ready 0 · missing 1 · impossible 0 · unknown 0

## 0. Environment
| ID | What | Value | Status |
|---|---|---|---|
| E1 | Application base URL (the portal) | https://qa.example.test | READY |

## 1. Accounts
| ID | Role | Username | Status | Used by TCs | Note |
|---|---|---|---|---|---|
| A1 | Administrator | admin.user | READY | TC-014, TC-015 | Creates and cancels orders |

## 2. Test data at a glance
| # | Data item (plain name) | Must look like | Used by TCs | Status | Best way to get it |
|---|---|---|---|---|---|
| D5 | "Low stock item" | An item with 2 pieces in stock | TC-015 | MISSING | Create it through "Items" |

## 3. Data item details
### D5 — "Low stock item"
An item with exactly 2 pieces in stock.
