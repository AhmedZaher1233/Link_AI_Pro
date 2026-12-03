# Production safety

Production protection has two independent layers. Both must pass.

| Layer | Where | What it enforces |
|---|---|---|
| Conversation (this skill) | Before Claude creates/updates a Production-capable definition or triggers any Production run | Inspection of the exact branch + module, written assessment, explicit confirmation for this run |
| Pipeline (`production-gate.mjs`) | Every Production run, however it was queued | Manual queue only; scan must allow every selected test file; per-run confirmation phrase; audit record. The orchestrator independently refuses Production without a matching gate result (same module, commit and build id). |

Pipeline variables can never bypass either layer: the confirmation phrase is an *additional* requirement and is ignored unless the scan already allows the run.

## 1. When to assess

- The user selects Production, or asks for a Production definition, or asks Claude to queue a Production run.
- Again whenever the branch, the module, or the code changes (new commit on the branch since the last assessment). Compare the branch head commit id (`refs?filter=heads/<branch>`) with the one assessed; if different, reassess.
- A previous assessment or confirmation – in this or another conversation, or another pipeline run – never carries over.

## 2. Run the scan (on the exact branch and module)

Use a local copy of that branch with `npm ci` done so Playwright can list the exact tests:

```bash
node <ciDir>/production-safety-scan.mjs --modules <ciDir>/modules.json \
  --module "<module or All>" --approvals <ciDir>/production-safety-approvals.json --out scan.json --md scan.md
```

Run it from the folder that holds `package.json`. Each module is listed with its own config (from `modules.json`); `All` with `all.modules` scans every listed module.

If dependencies cannot be installed locally, or a config lists no tests, the scanner falls back to static discovery (marked in its output). In that case project/grep filters are not applied, so all test files under the module paths are treated as in scope – state this limitation. A config whose `playwright test --list` reports "No tests found" is broken (commonly a `testDir` left relative to an old config location); report it and keep that module out of `modules.json` until it is fixed.

The scan follows every relative and tsconfig-alias import from each test file (page objects, fixtures, helpers, pre-request/test-data builders, data files), plus every selected config, what it imports, and `globalSetup` / `globalTeardown`. Anything it cannot resolve makes the test **unverified**.

Patterns that commonly hide writes and are covered by the rules: HTTP verbs passed as strings to a generic helper (`call('DELETE', …)`, a `method: 'GET' | 'DELETE'` type union), bare helper functions (`removeFixtures(…)`, `createProduct(…)`), content-management operations (`unpublish`, a move to the recycle bin), and setup/cleanup **projects** (`*.setup.ts`, `99-cleanup*.spec.ts`) that create and delete fixtures around read-only tests. A read-only spec that depends on a data-creating setup project is **not** read-only for Production.

## 3. Review the findings yourself

The scan finds evidence; it cannot prove safety. Read the flagged lines and also skim each in-scope file and its fixtures/hooks for things patterns miss:

- `beforeAll/afterAll/beforeEach/afterEach` hooks and fixture teardown that create or clean up data.
- API helpers wrapping writes behind neutral names (`api.call('orders', body)`), GraphQL mutations, direct DB access.
- UI flows whose final click is generic (`Continue`, `OK`, `Yes`) after filling a form – treat as a submission.
- Test data files containing real customer identifiers, emails or phone numbers.
- Calls that send email/SMS/push, trigger webhooks, payments, refunds, exports to third parties, password resets, role/permission changes, feature-flag or configuration changes.
- `page.route(...)` mocks: note them as mitigation, but confirm the mock actually intercepts the write in every path.

Test names, tags (`@readonly`, `@smoke`) and the fact that tests passed in Testing/Staging are **not** evidence of safety.

## 4. Classify

| Class | Definition | Production |
|---|---|---|
| Safe | Read-only; every import inspected; no write signals | May proceed to confirmation |
| Potentially Unsafe | Creates/modifies data but could be controlled (dedicated test tenant/accounts, tagged records with approved cleanup, mocked endpoints) | Blocked until an approved isolation strategy exists and is recorded in `ci/production-safety-approvals.json` (hash-bound, PR-reviewed) |
| Unsafe | Deletes data, irreversible transactions, payments/refunds, notifications to real people, real customer data changes | Always blocked; cannot be approved |
| Unverified | Anything that could not be inspected (unresolved imports, dynamic code, child processes, scan errors) | Always blocked |

Do not edit tests to make them pass the scan. Do not add approvals yourself; the user (or their reviewer) supplies the strategy and approver, and the approval file change goes through their normal review. Offer to prepare the entry text with the current `contentHash` for them.

If some files are blocked, offer realistic options: run a narrower module that is entirely safe; ask the team to add a read-only module (folder/tag) – then extend `modules.json`; or run the blocked tests in Staging only.

## 5. Present the assessment

Use this structure:

```
Production safety assessment
Branch: <branch> @ <short commit>    Module: <module|All>    Tests: <n> in <m> files (<listing mode>)
Overall: SAFE | POTENTIALLY UNSAFE | UNSAFE | UNVERIFIED

Inspected: <m> test files + <k> imported/setup files
Operations found:
- <category> – <file:line> – <one-line plain-language impact>
Potential production impact: <who/what could be affected>
Blocked tests: <list or "none">
Limitations: <static discovery, unresolved imports, …>
Recommended actions: <…>
```

## 6. Explicit confirmation (every Production run)

Only after the assessment allows execution. Ask in a message on its own, for example:

> Production execution has been selected.
> - Environment: **Production** · Branch: **<branch>** (@<short commit>) · Module: **<module>** · Tests: **<n>**
> - Safety assessment: **<outcome>**; risks: <summary or "none identified">; limitations: <…>
>
> Do you explicitly authorize execution of these tests against the Production environment for this run? (yes / no)

Rules:
- Proceed only on an unambiguous yes in reply to that question. "OK", silence, or an earlier yes for another run/branch/module is not enough – ask again.
- On no: cancel, record "declined", do not queue.
- Immediately after the yes, re-check the branch head commit; if it moved, reassess before queueing.
- Queue with `ProductionConfirmation = AUTHORIZE PRODUCTION <module> <branch>` for that run only. Never store it as the definition's default.
- Never show or request production secret values during any of this.
- A pipeline approval/check is not a substitute for this confirmation unless the user explicitly says they want that mechanism instead – and even then the in-pipeline gate stays.

When a person queues the Production definition from the UI themselves, the gate tells them the exact phrase to type, and the scan still has to pass.

## 7. Audit

The gate writes `production-audit.json` (environment, branch, commit, module, requester, build reason, scan outcome per file with hashes, confirmation outcome, decision) and the scan markdown to the `Production-Audit` artifact. No secrets are included. In the final deliverable, also record the conversation-side outcome: assessment result, confirmation asked/answered, and whether a run was triggered.
