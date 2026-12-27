# Coordination — the environment lease and the machine's worker ceiling (steps 3, 4, 8)

Loaded by SKILL.md step 3. A retest drives an application environment and opens browsers on this machine, so it
takes part in the suite's coordination: one retest per environment, and every browser inside the machine's worker
ceiling. Skill 8 calls the suite's script by path and never copies, imports or edits it:

```text
.claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs   the environment lease and the session holds
```

Script absent → no coordination is possible: **BLOCKED** for every bug ("environment coordination
unavailable — install link-qc-5.2-automate-and-run-playwright-tests-lite with /sync-skills"). Nothing is executed, no report changes,
Azure is untouched.

## 1. Run id

One id per invocation, `skill8-{US-leaf or source}-{yyyymmddThhmmZ}` (UTC) = `{runId}`, used by every lease and
hold of the run. Never phase N's `run_id`: that run is its producer's, and its lease is not skill 8's to take over.

## 2. The lease — before anything touches the environment

After the combined ask (step 3) confirmed the environment and before any login, data preparation or playwright-cli
`open`, once per environment of the run:

```text
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs lease acquire
  --env {base URL (E1)}[,{every other host of TEST-DATA ## 0. Environment}] --test-data {TEST-DATA md}
  [--aliases {a=b,…} from the learning file's [type: env] lines]
  --run-file {results_root}/.runs/phase-{N}.json --run-id {runId} --wait 600000 --strict
```

- No story run file (a UI bug only, or a report without phases): `--run-id {runId}` without `--run-file`.
- Exit 0 (`ok: true`) → record the payload's `envId`; it is held through every retest, data preparation, clean-up
  and the questions in between — a long pause never releases it.
- Exit 1 (`code: held`, after the 10-minute wait) → **BLOCKED** for every bug on that environment, first line of the
  reply: "the environment is leased by run {heldBy.runId} ({heldBy.runFile}) — another retest or run is using it;
  retest after it finishes". A lease whose run is known to be gone is the user's to release
  (`capacity.mjs lease release --env-id {envId} --run-id {heldBy.runId}`) — never yours.
- Exit 2 (no owner process found, an unreadable ledger, a coordination directory that is not writable) → **BLOCKED**
  with the payload's `error`. Never a retest without the lease.

## 3. One session hold per open browser

A playwright-cli browser counts against the machine's worker ceiling — the same holds skill 5b takes. Before
the `open` of each session (browser-cli.md §3):

```text
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs hold acquire
  [--run-file {results_root}/.runs/phase-{N}.json] --run-id {runId} --session {session} --workers 1
  --label "playwright-cli {session}" --wait 600000 --strict
```

- `{session}` = the `-s=` name (`qa8-{storyId}-{accountId}`). Exit 0 → keep the payload's `token`, `open`, then once
  `capacity.mjs hold track --token {token}`. Acquiring the same session again (a re-`open`) reuses its hold — never
  counted twice. Two sessions open side by side (two roles) = two holds.
- After that session's `close`: `capacity.mjs hold release --token {token} --wait 30000 --strict` — exit 0 = confirmed
  closed; exit 1 = the session still runs: `close` it again and release again; still 1 → name it in the final message
  (the hold stays until a process table shows the session gone).
- Exit 1 after the wait (the machine is at its ceiling — other browsers or test runs are using it) → that session's
  bugs are `NOT_RUN (not started: machine at its worker ceiling)`; never open the browser anyway.
- With `QA_LEDGER=off` the hold is exclusive: granted only when nothing else runs, and nothing else starts while it
  is held — release it as soon as the session closes.
- The hold belongs to the Claude Code process. If that process dies while the browser still runs, the hold stays
  (orphaned) until a process table shows the session gone; a hold whose session was closed without a release is freed
  after a short grace.

## 4. Release — at the end and on every stop after the acquire

Step 8, and every BLOCKED / stop after step 3: close every playwright-cli session, then

```text
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs hold release --run-id {runId} --wait 30000 --strict
node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs lease release --env-id {envId} --run-id {runId} [--quiet-ms {ms}]
```

The hold release exits 1 while a session of the run still runs — close it and release again. `--quiet-ms` only when this run created or changed data whose background effects (mails, jobs, indexing) are still
pending — the learning file's quiet period for that environment, if recorded. The final message carries one line:
`Coordination: lease {envId} held {from} – {to} · {n} session hold(s) · released` (or the BLOCKED reason).

## 5. Never

- Never edit `ledger.json`, `config.json` or a lease by hand; never `--force`, never `reclaim` or `sweep` (user-run).
- Never set `QA_LEDGER`, `QA_MAX_WORKERS` or a capacity config to make a retest start — report what blocks it.
- Never retest on an environment this run does not hold, and never by another tool because coordination refused.
- The lease and the ceiling see only what goes through `capacity.mjs` on this machine: retests and the
  playwright-cli browsers of skill 5b. A lite validation (skill 5.1) or a lite automation run (skill 5.2) on this machine, and an Azure
  Pipelines agent service (skill 15) running the automation pipeline (skill 16), are outside both: tell the user not
  to run either against the environment being retested, and name a known overlap in the final message.
