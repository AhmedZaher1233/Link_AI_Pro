# Text from the code — the default source (steps 2, 4 and 8)

The text a user reads usually sits in the repository: translation files, resource files, and sometimes
directly in the templates. Reading it there is faster and more complete than a crawl — every string is
seen once, with the exact file and line to fix, including messages a crawl would never trigger. Tools:
`Glob`, `Grep`, `Read` only. Nothing is run, nothing is edited.

## 1. Where to look

Start from the learning file's text locations and skill 10's `.project-profile.md` when they exist; they
replace the search. Otherwise `Glob` these, in this order, and stop at the first group that has hits for the
application in scope:

| Kind | Typical patterns | Language is told by |
|---|---|---|
| Translation JSON | `**/i18n/**/*.json`, `**/locales/**/*.json`, `**/lang/**/*.json`, `**/translations/**/*.json`, `**/assets/i18n/*.json` | file or folder name: `ar`, `ar-EG`, `ar_SA`, `en`, `en-US`, `en_GB` |
| .NET resources | `**/*.resx` | `Name.ar.resx` / `Name.en.resx`; a file with no culture (`Name.resx`) is the default language |
| Java / Spring | `**/messages*.properties`, `**/*_ar.properties`, `**/*_en.properties` | the suffix; no suffix = default language |
| gettext | `**/*.po` | folder (`ar/LC_MESSAGES`) or the `Language:` header |
| Flutter | `**/*.arb` | `app_ar.arb`, `app_en.arb` |
| Angular / XLIFF | `**/*.xlf`, `**/*.xliff` | `messages.ar.xlf`; `target-language` |
| Android / iOS | `**/values*/strings.xml`, `**/*.lproj/*.strings` | `values-ar`, `ar.lproj` |
| Script modules | `**/locales/*.{ts,js}`, `**/i18n/*.{ts,js}` | file name |

Never search or read: `node_modules`, `dist`, `build`, `out`, `bin`, `obj`, `.git`, `coverage`, `vendor`,
minified files (`*.min.*`), lock files, the `Testing/` tree, test fixtures and mock data.

**A default-language file** (no language in its name): read its first twenty values. Mostly Arabic letters →
Arabic; mostly Latin letters → English. Say in the report which one it was taken as.

**Hard-coded text** — text written in a template instead of a resource file:

- Arabic: one `Grep` for the Arabic letter range `[\u0600-\u06FF]` over the template and source types of
  the scope (`*.html`, `*.cshtml`, `*.razor`, `*.tsx`, `*.jsx`, `*.vue`, `*.ts`, `*.js`, `*.cs`, `*.java`,
  `*.dart`, `*.xml`), with line numbers. Every hit outside a comment is text to check. Always done when
  Arabic is selected — it is one cheap search.
- English: text between tags and in `placeholder`, `title`, `alt`, `aria-label` and `label` attributes of
  the templates. It cannot be found by one search, so:
  - the project HAS English resource files → the templates are not swept; write that under Not reached
    ("hard-coded English text in templates — not swept"), never as checked;
  - the project has NO English resource file (its English lives in the templates) → read the templates of
    the scope and take their visible text; that is then the English source.

## 2. The result of detection (step 2)

Per language, before any question:

- `code` — at least one resource file with strings for that language in scope, or hard-coded text hits in
  at least one template. Keep the file list; it is the Source line of the report.
- `no text in code` — with exactly one reason from the table in `SKILL.md` (Step 5).

Detection reads names and a few lines only. It is not the check.

**Text that is not in the repository.** Resource files can exist and still miss most of what the screens
show (articles, service descriptions, anything an editor types into a content system). Signs: the templates
bind content fields from a service, or the learning file says so. Then the language is still `code` for what
the files hold, and the report's Not reached section says "content managed outside the repository — not in
the code; run again with `--source both` to add the site". Only when the files hold nothing usable is the
reason `text not in the repository`.

## 3. Extracting the strings (step 4)

For every file of the selected language(s) in scope, take each **value** a user can see, with:

- `file:line` — project-relative path and the line of the value;
- `key` — the full key path (`auth.register.title`), the resx `name`, the property name, the `msgid`;
  hard-coded text has no key;
- `language` — `ar` or `en`;
- `element` — §4.

How to read:

- **Read the file itself**, in pages when it is long (`Read` with `offset` / `limit`), until its end. A file
  is either read whole or listed under Not reached with the lines that were read — never "checked" after a
  sample.
- Large projects: read the files one after another and check each page as you go (step 6), keeping only the
  findings — not the strings — in mind. One progress line per file.
- A value is taken exactly as written. Escapes are read as their character (`\n`, `\"`, `&amp;`, `\u0627`).
- **Not text:** keys, comments, `<!-- -->`, resx `<comment>` and type metadata, empty values, values that are
  only a placeholder, a number, a URL, a path, a colour, a date pattern or a CSS class.
- Placeholders inside a value stay in place and are never judged: `{0}`, `{name}`, `{{ value }}`, `%s`, `%d`,
  `%1$s`, `${count}`, `<b>…</b>` tags, ICU plural / select blocks (judge each branch text, not the syntax).
- The same value under several keys is read and judged once; every key that holds it is one of its places.
  Findings are then grouped by (wrong text, type, element) — `language-rules.md` §5 — so a value used as a
  title and as a button gives two findings, and the same value under three button keys gives one finding
  with three occurrences.
- **Strings checked** (the Coverage number) = the distinct values judged, per language.
- A value in the Arabic file that has no Arabic letter (plain Latin text) is not judged as Arabic or as
  English and is not counted: it is a translation gap (§6) when both languages were chosen, and one line
  under Not reached otherwise.

## 4. Element kind in code mode

The file does not say where a string is shown; the key and its use usually do. Look at the LAST parts of
the key as whole words (`common.saved` is not a button because it contains "save"), then at the text
itself, and choose the first row that fits:

| Element | Signs in the key or the template |
|---|---|
| `title` | `title`, `pageTitle`, `header.title`; used in `<title>` |
| `heading` | `heading`, `h1`…`h6`, `sectionTitle`, `subtitle`; used in a heading tag |
| `navigation` | `nav`, `menu`, `sidebar`, `breadcrumb`, `tab`, `footer.links` |
| `button` | `button`, `btn`, `action`, `submit`, `save`, `cancel`, `cta`; used in a button |
| `link` | `link`, `href`, `more`, `readMore` |
| `label` | `label`, `field`, `column`, `caption`, `legend` |
| `placeholder` | `placeholder`, `hint` |
| `validation` | `validation`, `error`, `required`, `invalid`, `mustBe`; validator messages |
| `message` | `message`, `success`, `warning`, `toast`, `alert`, `confirm`, `empty`, `notification`, e-mail and SMS templates |
| `body` | paragraphs, descriptions, help text, `intro`, `description`, `text` — and any full sentence whose key shows nothing else |
| `unknown` | a short text (a word or two) whose key shows nothing — never guessed |

`unknown` is weighed like `label` for Severity and Priority.

One `Grep` for a key in the templates settles a doubtful case that matters (a High candidate); do not trace
every key.

## 5. What "failed" means (the fallback of step 5)

After step 4 a language falls back to the browser when its strings count is zero or its files could not be
read (the four reasons in `SKILL.md`). A partial read is NOT a failure: the read part is reported, the rest
is listed under Not reached, and no browser is opened unless the tester asked for `--source both`.

## 6. Translation gaps (step 8)

Only when the tester chose *Both* and both languages came from code. Pair the files of the two languages
(same folder and base name, language part swapped) and compare by key:

| Gap | When | Priority |
|---|---|---|
| `missing in Arabic` | the key exists in English only | by element: title / heading / navigation / button → High; else Medium |
| `missing in English` | the key exists in Arabic only | the same |
| `not translated` | the Arabic value has no Arabic letter (it is Latin text), or the English value is Arabic text — and it is not an ignore-list term, a brand, a code, a unit, an e-mail or a URL | the same |
| `same text in both` | both values are identical and the text may be a name, a brand or a code that is not on the ignore list — you cannot tell whether it should be translated | Low |
| `placeholder mismatch` | the two values do not carry the same set of placeholders | High — the text breaks at run time |

- One key gives at most one gap; the first row of the table that fits wins (`not translated` before
  `same text in both`).
- `Source` names the side to fix: the file and line of the value that is wrong, or — for a missing key —
  the file and line of the value that exists. A placeholder mismatch names the Arabic file unless the
  English value is the one that lost a placeholder.
- Rows are sorted High → Medium → Low, then in file order.
- Hard-coded text in a template has no key and no partner: it is not compared. One line under Not reached
  says so ("hard-coded {language} text in {n} template places has no translation key — not compared").
- A gap is not a spelling finding: it goes to `## 2. Translation gaps` with `TG-{n}` and its own count, and
  never into the Findings table or its counts.
- A key that is empty in both, or a file with no partner in the other language, is listed once under Not
  reached ("{file} has no {language} partner") — not as hundreds of gaps.
- One language from the site, or only one language chosen → `— (not checked — {reason})` in the header and
  the section; never "0".
