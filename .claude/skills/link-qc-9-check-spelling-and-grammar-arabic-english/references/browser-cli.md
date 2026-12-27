# The running site through playwright-cli — the fallback source (step 5)

Used only for a language the code could not serve, or when the tester asked for `--source live` / `both`.
`playwright-cli` (npm `@playwright/cli`) drives a real browser from the command line: one Bash call per
action, a named session that keeps the login between calls. Every command is pre-approved only as
`playwright-cli …` or `npx --no-install playwright-cli …`. `--help [command]` is the reference when a flag
below does not exist in the installed version — never guess a flag.

The crawl is **read-only**: it follows links and reads text. It never submits a form, never clicks a control
that saves, sends, deletes or pays, never changes a setting other than the display language.

## 1. Probe — before anything opens

1. `playwright-cli --version`; not found → `npx --no-install playwright-cli --version`. Keep the working
   prefix as `{pw}`.
2. Neither works → no browser part: every language that needed it is `NOT_RUN — playwright-cli is not
   installed (run /sync-skills --tools)`. Never an `npm` command from you, never the Playwright MCP server.
3. A missing browser executable at the first `open` → the same `NOT_RUN` with the same hint.

## 2. One session, inside the machine's capacity

- Name: `qa9-{scope}`. One session for the whole crawl — both languages use it, one after the other.
- **One hold BEFORE `open`.** A playwright-cli browser counts against the machine's worker ceiling. Skill
  5.2's script, called by path (never copied):
  `node .claude/skills/link-qc-5.2-automate-and-run-playwright-tests-lite/scripts/capacity.mjs hold acquire --run-id {runId} --session qa9-{scope} --label "playwright-cli qa9-{scope}" --wait 600000 --strict`
  — `{runId}` = `skill9-{scope}-{yyyymmddThhmmZ}` (UTC), one per invocation.
  - Exit 0 → keep the payload's `token`, `open`, then once `capacity.mjs hold track --token {token}`.
  - Exit 1 after the wait (the machine is at its ceiling) → never open the browser anyway: the browser part
    is `NOT_RUN — machine at its worker ceiling`. Exit 2 → `NOT_RUN` with the payload's `error`.
  - No `capacity.mjs` at that path → `NOT_RUN — machine coordination unavailable (install
    link-qc-5.2-automate-and-run-playwright-tests-lite with /sync-skills)`. Never a browser outside the ceiling.
  - After `close`: `capacity.mjs hold release --token {token} --wait 30000 --strict` — exit 0 = confirmed
    closed; exit 1 = the session still runs: `close` it again and release again; still 1 → name it in the
    final message. Never `--force`, `sweep` or `reclaim`, never edit the ledger, never set `QA_LEDGER` /
    `QA_MAX_WORKERS` to get a browser.
- Open: `{pw} -s=qa9-{scope} open {base URL}` — add `--headed` for an attended login.
- Never `--persistent`, `--profile`, `state-save` / `state-load`, `attach`, cookie or storage writes,
  `route` mocks, tracing or video.
- **Close the session you opened** — at the end and before any BLOCKED return — then `{pw} list`. Never
  `close-all` / `kill-all`: other work on the machine may own sessions.

## 3. Login — only when the pages need it; never a password from you

Public pages need no login. For pages behind a login the opening question chose one method:

- **Attended:** the session is opened `--headed`; ONE question: "A browser window is open. Log in there
  yourself, then answer *done*." Then check that a post-login element is there (`find "<its text>"`).
- **Secrets file:** the user ran skill 0's `set-playwright-secrets` script once. You type only the secret
  NAMES the user confirmed: `fill <username field> {NAME}_USER`, then `fill <password field>
  {NAME}_PASSWORD --submit`. A name the file does not hold is a login failure — report it, never guess another.

Login failed twice → the browser part is `NOT_RUN — login failed`; the public pages already read stay in the
report. No password in chat, a file or a command line — every command is logged.

## 4. Reading a page — one command, never the page tree

The skill ships the reader `assets/page-text.js`. It returns only text and links — the snapshot files the
CLI writes on `open` / `goto` are never read.

1. Once per language pass, say what to read (kept in memory on the session's page):
   `{pw} -s=qa9-{scope} --raw run-code "async page => { page.__qc9 = { lang: 'ar', seen: new Map(), links: new Set() }; return 'ok' }"`
   — `lang` is `'ar'`, `'en'` or `'both'` (*Both* on a site that shows one language at a time = two passes,
   `'ar'` then `'en'`, each after switching the language — §5).
2. On every page:
   `{pw} -s=qa9-{scope} --raw run-code --filename=.claude/skills/link-qc-9-check-spelling-and-grammar-arabic-english/assets/page-text.js`

What comes back:

| Field | Meaning |
|---|---|
| `new` | `[id, kind, script, text]` — strings not returned before in this pass. **These are checked** (step 6). |
| `again` | ids of strings from earlier pages that are on this page too — only for the counts (occurrences, affected pages) |
| `links` | same-origin page links not returned before — the crawl queue |
| `other` | how many strings were in the script not asked for — a note for the report, never findings |
| `truncated` | the page had more new strings than the reader returns — list the page under Not reached as "partly read" |
| `url`, `title`, `lang`, `dir` | the page; `lang` / `dir` show which language the site is displaying |

`kind` is the element: `title`, `heading`, `navigation`, `button`, `link`, `label`, `placeholder`,
`message`, `validation`, `body`. Keep per string: its id, kind, text, and the pages it was seen on (first
page + every `again`).

- Content that appears after an action (a menu that opens, a tab, an accordion) may be opened with `click`
  when the control only reveals content; then run the reader again — it returns only what is new.
- A page that is still loading (the reader returns almost nothing) → wait once with
  `run-code "async page => { await page.waitForLoadState('networkidle'); return 'ok' }"`, read again; still
  empty → the page is listed under Not reached, the crawl goes on.
- The reader file is never edited, and no other script is run in the page.

## 5. Language on the site

- The page's `lang` / `dir` must match the language of the pass. Wrong language shown → switch it the way
  the learning file or the tester said: the site's own control (`click`), or the language URL (`/ar/…`,
  `/en/…`, `?lang=ar`) when the site uses one.
- After a switch, read the same page again; start the crawl queue of that pass from the start URL.
- The switch could not be found → ask nothing more: that language is `NOT_RUN — language switch not found`,
  and the final message says how to give it next time.

## 6. The crawl

1. Start at the base URL (or the section URL the tester gave). Queue = its `links`, breadth-first; keep the
   link depth of every page (start = 0).
2. For each queued URL: `{pw} -s=… --raw goto <url>`, then the reader. One progress line per ten pages.
3. Stay inside the scope: same origin (the reader already filters), and under the section path when the
   tester gave one. Skip logout links and links that carry an action in the URL (`delete`, `remove`,
   `logout`, `signout`, `export`, `download`).
4. Stop at `--max-pages` (default 40) or when the queue is empty. Pages left in the queue are counted and
   listed under Not reached — the first twenty by name, the rest as a number.
5. A page that fails to load (error page, timeout) → one retry, then Not reached with the reason.
6. Pages only reachable without a link (orphans), behind a form, or behind a role the session does not
   have are not found by a crawl — say so in Limitations.

A large site is checked in parts: tell the tester in the final message that more pages are left and that a
second run with a section URL or a higher `--max-pages` continues the work.

## 7. Hygiene

- `{pw} -s=qa9-{scope} close`, `{pw} list`, release the hold (§2).
- Delete the `.playwright-cli/` files this run created (snapshots and console logs) — under the normal
  permission flow; say "snapshot files removed" in the final message.
- `.gitignore` without a `.playwright-cli/` line → one warning in the final message
  ("`/sync-skills --tools` adds the line").
- No screenshot is taken: a finding is text, and its page and element are its evidence.

## 8. Tool failure mid-crawl

"No session", a crashed browser or a daemon that is gone → open the session once more (same name — the hold
is reused), log in again if needed, set the reader state again (§4.1 — strings will be returned as new
again; drop the ones you already hold), continue with the next URL. A second tool failure → stop the crawl,
keep what was read, list the rest under Not reached, close and release.
