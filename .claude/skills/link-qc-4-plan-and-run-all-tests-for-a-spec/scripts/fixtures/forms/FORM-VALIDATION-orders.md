# Form Validation Coverage — orders
**Spec:** docs/specs/orders.md
**Code commit:** c0ffee1
**Developer tests:** read, not run

## Points
| Check | Field | Point | Level | Status | Test | Requirement | Test case | Rated | Raised by | Priority | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| NUM-3 | Quantity | The minimum 1 is accepted | — | covered | FE: src/order-form.test.ts › accepts quantity 1; BE: src/order-rules.test.ts › quantity 1 is valid | REQ-3 | TC-005 | Medium | — | — | — |
| NUM-4 | Quantity | 0 is rejected | — | covered | FE: src/order-form.test.ts › rejects quantity 0; BE: src/order-rules.test.ts › quantity 0 is invalid | REQ-3 | TC-005 | Medium | — | — | — |
| TXT-4 | Item | Only spaces is rejected | — | partly | FE: src/order-form.test.ts › rejects only spaces | REQ-2 | TC-010 | Medium | — | — | — |
| NUM-2 | Quantity | 100 is rejected | — | not covered | — | REQ-3 | — | Medium | quantity | — | — |
| TXT-2 | Item | 50 characters at most | — | wrong | FE: src/order-form.test.ts › limits the item to 40 characters | REQ-2 | — | Low | — | — | — |
| GEN-8 | — | The empty form shows every message | — | covered | FE: src/order-form.test.ts › shows all required messages | REQ-1 | TC-001 | High | — | — | — |
| GEN-6 | — | No spelling mistakes | — | review | — | REQ-1 | — | — | — | — | — |
