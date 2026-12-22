# tc-hash fixture

`TEST-CASES-hash-sample.md` + `TEST-DATA-hash-sample.md`: one test case (`TC-HASH-01`) that references
an account (`[A1]`), an environment row (`[E1]`) and a data item (`[D1]`), a quoted typed input with a
double space (`"Hardware  2026"`) and a quoted expected message. `selftest-tc-hash.mjs` asserts ONE
golden hash for this pair and the canonical-hash rules (formatting-only edits → same hash; a changed
quoted value, referenced-data shape, account role or `Shared data` → different hash; username, URL,
Validation, evidence stamp, Tags → same hash).

This is the only copy of the pair (the publish skill that mirrored it was removed). Regenerate the
constant only for a deliberate change of `tc-hash.mjs`
(`node scripts/tc-hash.mjs --tc scripts/fixtures/tc-hash/TEST-CASES-hash-sample.md --pretty`), bump
`HASH_VERSION` with it, and refresh the Link QC Workbench app's vendored copy.
