# Test Run Report — orders

## Run 1

**User Story:** US-7 · **TC document:** Testing/Test-Execution/US-7-orders/run-1/group-B/TEST-CASES-orders.md (APPROVED) · **Date:** 2026-01-12
**Environment:** https://qa.example.test (test) · **Browser:** chromium · **Build:** unknown · **Workers:** 1 · **Run on:** this PC
**Checkpoint A:** PASS · **Checkpoint B:** PASS
**Result:** 2 PASS · 1 FAIL · 0 SKIP · 0 NOT_RUN · 0 MANUAL of 3 · **Smoke gate:** 0% — open
**Requirement coverage:** Full 2 / Partial 1 / Missing 0

## Results
| TC-ID | Stage | Status | Test | Classification | Note / bug |
|---|---|---|---|---|---|
| TC-003 | positive | PASS | tests/orders.spec.ts | — | — |
| TC-004 | negative | FAIL | tests/orders.spec.ts | app_bug | BUG-1. "New order" shows for a Viewer. Screenshot: screenshots/TC-004.png |
| TC-007 | positive | PASS | tests/orders.spec.ts | — | — |

## Manual and skipped
| TC-ID | Status | Reason |
|---|---|---|
| — | — | none |

## Deviations
- strategy: not used

## Data created / changed / left behind
none

## Result files
- Testing/Automation/qc-results/run-b1.json (positive)
- Testing/Automation/qc-results/run-b2.json (negative)
