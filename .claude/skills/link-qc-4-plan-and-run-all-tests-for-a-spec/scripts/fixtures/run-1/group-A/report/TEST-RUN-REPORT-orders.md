# Test Run Report — orders

**User Story:** US-7 — Orders
**Feature:** orders
**Latest phase:** 1
**Status:** FAILURES
**Latest results:** 2 passed · 2 failed · 0 incomplete · 0 skipped · 0 not run · 1 partial of 5 TCs

## Run history

| Phase | Date | Outcome | Passed | Failed | Incomplete | Skipped | Not run | Total | Duration | Bugs |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2026-01-12 | FAILURES | 2 | 2 | 0 | 0 | 0 | 5 | 00:05:00 | — |

## Phase 1 — 2026-01-12

### Run
- **Outcome:** FAILURES
- **Environment:** test
- **Run command:** manual run — playwright-cli 0.1.21 (skill 5b)

### Results

| TC-ID | REQ | Name | Status | Group | Duration | Classification | Evidence |
|---|---|---|---|---|---|---|---|
| TC-001 | REQ-1 | The Orders list shows after sign-in | PASS | smoke | 00:00:09 | — | [attempt-1.png](screenshots/phase-1/TC-001/manual-cli--none--r0/attempt-1.png) |
| TC-005 | REQ-3 | Quantity 0 is rejected | FAIL | negative | 00:00:14 | app_bug | [attempt-1.png](screenshots/phase-1/TC-005/manual-cli--none--r0/attempt-1.png) |
| TC-006 | REQ-5 | Cancelling an order twice keeps one cancellation | FAIL | positive | 00:00:21 | app_bug | [attempt-1.png](screenshots/phase-1/TC-006/manual-cli--none--r0/attempt-1.png) |
| TC-008 | REQ-7 | The customer gets the confirmation email | PARTIAL — human step pending | positive | 00:00:12 | human step: 3 | [attempt-1.png](screenshots/phase-1/TC-008/manual-cli--none--r0/attempt-1.png) |
| TC-010 | REQ-2 | The total updates when the quantity changes | PASS | positive | 00:00:08 | — | [attempt-1.png](screenshots/phase-1/TC-010/manual-cli--none--r0/attempt-1.png) |

### Skips and residual failures

| TC-ID | Status | Reason |
|---|---|---|
| TC-008 | PARTIAL | step 3 needs a person: the customer mailbox is outside the browser |

### Test-data readiness

**Verdict:** READY

| Gap | TCs | Decision | Source | Provisioning | Identifiers / names | Effective stamped values | Verified on | Cleanup |
|---|---|---|---|---|---|---|---|---|
| D2 | TC-006 | READY | prepared by the run plan | — | Order 1002 | — | Orders list | — |

### Deviations

- Unattended run — answers file Testing/Test-Execution/US-7-orders/run-1/group-A/ANSWERS.md; defaults applied: none
- TC-005 re-check: reproduced (executed once more, alone; image recheck-1.png); status stays FAIL
