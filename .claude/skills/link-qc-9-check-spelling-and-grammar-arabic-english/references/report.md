# The report — fixed shape, checked by the script (step 9)

One Markdown file, written by you: `SPELLING-REPORT-{scope}.md`. The CSV copy is made from it by
`scripts/report-to-csv.mjs` — the script reads the header and the two tables below, so their shape is a
contract: same headings, same column names in the same order, same vocabulary.

## 1. The shape

```markdown
# Spelling and Grammar Report — {scope}

- **Date:** YYYY-MM-DD
- **Languages:** Arabic, English
- **Source:** Arabic — code ({n} files, {m} strings) · English — live ({p} pages, {m} strings)
- **Scope:** {whole project | the folder / module | the section URL}
- **Findings:** {n} (High {a} · Medium {b} · Low {c})
- **Translation gaps:** {n}
- **Ignore list:** {n} entries ({learning file | this run | none})
- **English variant:** {US | UK | not determined} ({learning file | majority of the text | no word differs})

## 1. Findings

| ID | Language | Wrong text | Correct text | Type | Severity | Priority | Confidence | Source | Element | Occurrences | Affected | Context |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SP-1 | ar | … | … | Spelling | Major | High | clear | src/i18n/ar.json:12 (auth.register.title) | title | 3 | 2 | … |

### All places

- **SP-1:** src/i18n/ar.json:12 (auth.register.title) · src/i18n/ar.json:48 (profile.title) · …

## 2. Translation gaps

| ID | Key | Gap | Arabic value | English value | Source | Priority |
|---|---|---|---|---|---|---|
| TG-1 | orders.export | missing in Arabic |  | Export orders | src/i18n/en.json:91 | Medium |

## 3. Coverage

| Language | Source | Read | Strings checked |
|---|---|---|---|
| Arabic | code | 2 files | 148 |
| English | live | 31 pages | 420 |

## 4. Not reached

- …

## 5. Limitations

- …
```

## 2. Header rules

- **Languages** — exactly what the tester chose: `Arabic`, `English` or `Arabic, English`.
- **Source** — one part per language: `code ({n} files, {m} strings)` · `live ({p} pages, {m} strings)` ·
  `code + live (…)` · `NOT_RUN — {reason}`. When a fallback happened, add its reason:
  `live (12 pages, 96 strings) — fallback: no text for this language`.
- **Findings** — the number of rows of the Findings table and its split by Priority. They must be equal to
  the table: count the rows once more before saving. A language that is `NOT_RUN` adds no rows — and the
  final message never calls it clean.
- **Translation gaps** — the number of rows of that table, or `— (not checked — {reason})` when the check
  did not apply (one language chosen · a language came from the site · a language is NOT_RUN). Never `0` for
  a check that did not run.
- **English variant** — only when English was checked; otherwise leave the line out. **Ignore list** — always.

## 3. Findings table

One row per grouped finding (`language-rules.md` §5), sorted High → Medium → Low, then by Occurrences
(highest first), then Arabic before English, then in file or crawl order; IDs `SP-1`, `SP-2`, … in that
order, no gap.

| Column | Value |
|---|---|
| ID | `SP-{n}` |
| Language | `ar` or `en` |
| Wrong text | the wrong part exactly as written — the word or the few words, not the whole string |
| Correct text | the correction; for a consistency finding, the form to use everywhere |
| Type | `Spelling` · `Grammar` · `Punctuation` · `Style` |
| Severity | `Major` · `Minor` · `Trivial` |
| Priority | `High` · `Medium` · `Low` |
| Confidence | `clear` · `needs review` |
| Source | code: `{project-relative file}:{line} ({key})` — the key part left out for hard-coded text; site: the page URL path (`/about`), never a full address with a query that carries data. More places → `+{n} more` at the end |
| Element | `title` · `heading` · `navigation` · `button` · `link` · `label` · `placeholder` · `message` · `validation` · `body` · `unknown` |
| Occurrences | a whole number ≥ 1 |
| Affected | distinct files (code) or pages (site), a whole number ≥ 1 |
| Context | the string, or the sentence around the mistake, exactly as written |

Writing a cell:

- a `|` inside a cell is written `\|`; a line break inside a cell is written `<br>`;
- no backticks, bold or other formatting around the text — the cell holds the text itself;
- Arabic text is written as it is; no direction marks are added.

No findings at all → the line `none — no mistakes found in the text that was checked` instead of the table,
and the header says `0 (High 0 · Medium 0 · Low 0)`.

`### All places` lists every place of each finding that has more than one — one bullet per finding. It is
for the person who fixes the text; the script does not read it. No finding has more than one place → leave
the heading out.

## 4. Translation gaps table

One row per gap (`text-from-code.md` §6), IDs `TG-1`, `TG-2`, …; `Gap` is one of `missing in Arabic` ·
`missing in English` · `not translated` · `same text in both` · `placeholder mismatch`; the value of the
side that is missing stays empty; rows sorted High → Medium → Low, then in file order. Not checked → the same `— (not checked — {reason})` text as the header,
and no table. Checked and none found → the line `none`, and the header says `0`.

## 5. Coverage, Not reached, Limitations

- **Coverage** — what was really read: files or pages, and the number of strings checked per language
  (distinct values judged).
- **Not reached** — everything in scope that was NOT checked, each with its reason: files read in part,
  hard-coded English not swept, content managed outside the repository, pages left in the queue at the page
  limit, pages that failed to load or were partly read, a language that is `NOT_RUN`. Nothing → `none`.
- **Limitations** — always these, in plain words:
  - judgment-based, not rule-based: a triage list for a human reviewer — it can flag a correct text or
    miss a mistake, most of all in dense formal Arabic; there are no rule IDs;
  - no fixed rule set: two runs may differ slightly; a rule-based checker is the tool when strict
    repeatability is needed;
  - (site) only pages reachable by links were found; (code) text that only exists outside the repository
    was not seen.

## 6. The CSV

```bash
node .claude/skills/link-qc-9-check-spelling-and-grammar-arabic-english/scripts/report-to-csv.mjs --report <report md> --write --strict --pretty
```

- Writes `SPELLING-REPORT-{scope}.csv` (columns `bug_id, language, wrong_text, correct_text, mistake_type,
  severity, priority, confidence, source, element, occurrences, affected, context`) and, when there are gap
  rows, `TRANSLATION-GAPS-{scope}.csv` — UTF-8 with a BOM, so Excel shows the Arabic correctly.
- `status: MISMATCH` (exit 1): `mismatches[]` names each problem (a count that differs from the table, an ID
  out of order, a word outside the vocabulary, a row with the wrong number of cells — usually an unescaped
  `|`). Fix the REPORT, run again. Never edit a CSV by hand and never deliver one from a report that did
  not pass.
- Without `--write` it only checks.
