# Run Plan — orders
**Feature:** orders
**Story:** US-7 — Orders
**Run:** 1
**Scope:** everything
**Strategy:** not used
**Same account in two browsers:** not proven

## Tasks
| # | Task | Skill | Test cases | Starts after |
|---|---|---|---|---|
| 1 | Prepare test data: D2 — UI journey "New order" | 4 (data worker) | — | your approval |
| 2 | Run the existing automated tests again — smoke | 4 (no worker) | TC-002 | your approval |
| 3 | Run in the browser, step by step — smoke first | 13 run-manual-tests | TC-001, TC-005, TC-006, TC-008, TC-010 | 1, 2 |
| 4 | Smoke gate: stop when more than 30 % of the smoke cases fail | 4 | — | 2, 3 |
| 5 | Run in the browser, step by step | 13 run-manual-tests | TC-013 | 4 |
| 6 | Validate live, then automate and run | 5.1 validate-live, then 5.2 automate-and-run | TC-003, TC-004, TC-007 | 4, 5 |
| 7 | Automate and run | 5.2 automate-and-run | TC-011 | 4, 6 |
| 8 | Check the results and write one report | 4 (page by 13) | — | all |

## Groups
| Group | Doc | Skill | Model | Lane | Runs after | TCs | Time limit | Reason |
|---|---|---|---|---|---|---|---|---|
| L | main | lead | — | B | — | TC-002 | 5 min | automated smoke, TC unchanged — the lead re-runs it first |
| A | main | 13 | session | B | L | TC-001, TC-005, TC-006, TC-008, TC-010 | 15 min | smoke by CLI, a changing area, one risk sequence, one human step, one one-time check |
| C | main | 13 | sonnet | D | — | TC-013 | 9 min | not an automation candidate |
| B | main | 5.1>5.2 | sonnet | A | A, C | TC-003, TC-004, TC-007 | 25 min | stable and worth repeating |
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
