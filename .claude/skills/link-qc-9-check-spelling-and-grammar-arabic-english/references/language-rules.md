# Checking the text — Arabic, English, and what is never flagged (steps 6 and 7)

You read each string as a fluent, careful reader of formal product text and flag **genuine** mistakes. This
is judgment, not a rule engine: there are no rule IDs, and the report says so. Two disciplines make the
judgment useful:

- **Flag what a careful editor would correct, not what you would have written differently.** A correct
  sentence in another style is not a finding.
- **When you are not sure, say so.** `Confidence` is `clear` only when the mistake is not arguable; a case
  that depends on context you cannot see (who is addressed, what the term means in this product, a possible
  name) is `needs review`.

## 1. The four types

| Type | What it is |
|---|---|
| `Spelling` | a word written wrongly: missing, extra, swapped or wrong letters; a wrong word form that is a writing error |
| `Grammar` | agreement, case, tense, word order, a missing or doubled word, a wrong preposition or article |
| `Punctuation` | wrong, missing or doubled marks, the wrong mark for the language, spacing around marks, typography |
| `Style` | inconsistent terminology or casing, mixed variants, awkward wording that is not an error |

One mistake = one type. A string with two different mistakes gives two findings.

## 2. Arabic

Formal written Arabic (Modern Standard) is the reference, unless the learning file says the product writes
in a colloquial voice. Diacritics are optional and never required.

**Spelling**
- Hamza on alef: `انشاء` → `إنشاء`, `الى` → `إلى`, `اضافة` → `إضافة`, `الغاء` → `إلغاء`, `أسم` → `اسم`,
  `إستخدام` → `استخدام` (no hamza on the alef of these verbal nouns).
- Taa marbuta and haa: `المدرسه` → `المدرسة`, `كلمه المرور` → `كلمة المرور`; and the reverse (`لة` → `له`).
- Alef maqsura and yaa: `علي` → `على` when it is the preposition, `الي` → `إلى`, `مستشفي` → `مستشفى`.
- Hamza seat in the middle and at the end: `مسؤول`, `شؤون`, `قراءة`, `شيء`, `إجراءات`.
- Missing, extra or swapped letters.
- `ان شاء الله` / `إنشاء الله` → `إن شاء الله`.

**Grammar**
- Gender and number agreement between noun and adjective, subject and verb, number and counted noun.
- Definiteness in a noun–adjective pair and in the construct (`الصفحة رئيسية` → `الصفحة الرئيسية`).
- Case endings that show in writing: the sound masculine plural and the dual (`المستخدمون` / `المستخدمين`),
  the five nouns, `كان` and `إنّ` sentences.
- Wrong preposition with a verb; a broken sentence left by an edit.

**Punctuation and typography**
- The Arabic marks in Arabic text: `،` not `,` · `؛` not `;` · `؟` not `?`.
- No space before a mark, one space after it; no space inside brackets; no doubled spaces.
- `و` joined to its word: `و الطلبات` → `والطلبات`.
- Tatweel (`ـ`) used to stretch a word in running text → remove (Style when it is only decoration in a
  heading).
- A sentence that ends without a full stop is NOT a finding in labels, buttons, headings and menu items.

**Style**
- One term for one thing: `تسجيل الدخول` and `الدخول` and `ولوج` for the same action → one finding that
  names every variant and the most used one.
- Digits: Western (`123`) and Arabic-Indic (`١٢٣`) mixed in one product → one finding, not one per string.
- A literal translation that an Arabic reader would not say → `needs review`, with a suggestion.
- Latin words inside Arabic text are checked as English words only when *English* is also selected.

## 3. English

**Spelling**
- Misspelt words (`Sucessfully` → `Successfully`, `Recieve` → `Receive`); a wrong word that is a writing
  error (`Loose your changes` → `Lose`). `Their is` → `There is` and a doubled word (`the the`) are
  Grammar.
- **One variant per product.** The learning file names it (US or UK); otherwise it is the majority of the
  text, and the report says which and that it was inferred; when no word of the text differs between the two,
  the report says `not determined`. A word in the other variant is `Style`, never `Spelling`.

**Grammar**
- Subject–verb agreement, tense, articles (`a` / `an` / missing `the`), plurals, prepositions.
- `its` / `it's`, `your` / `you're`, `there` / `their`, `then` / `than`, `affect` / `effect`.
- A sentence broken by an edit; a missing word.
- `Log in` (verb) and `Login` (noun / adjective): `Login to your account` → `Log in to your account`.

**Punctuation and typography**
- No space before `,` `.` `:` `;` `?` `!`; one space after; no doubled spaces or doubled marks.
- Apostrophes in possessives and contractions; none in plurals (`photo's` → `photos`).
- Quotes and brackets that open and never close.
- A missing full stop is NOT a finding in labels, buttons, headings and menu items. Inconsistent ending of
  the same kind of message (some with a full stop, some without) is one `Style` finding.

**Style**
- Capitalisation of the same kind of element: buttons in Title Case here and Sentence case there → one
  finding naming the majority form.
- One term for one thing (`Sign in` / `Log in` / `Login`; `E-mail` / `Email`).
- Wordy or awkward text that is still correct → at most `needs review`, Low.

## 4. Never flagged

- Every term of the **ignore list** (learning file + this run's answer), in any form the list gives.
- Proper nouns: names of people, organisations, products, places, brands, programmes; abbreviations and codes.
- Placeholders and markup (`{0}`, `{{name}}`, `%s`, tags), keys, identifiers, file names, URLs, e-mail
  addresses, numbers, dates, units.
- Sample or test data that is clearly not interface text.
- Text in a language the tester did not select.
- A word you do not know. An unknown word in a place where a name is plausible is `needs review`, never
  `clear`; offer it for the ignore list in the final message.

## 5. Grouping, Severity and Priority (step 7)

**Group first.** All strings with the same (wrong text, type, element) are ONE finding:

- `Occurrences` — how many times the wrong text appears in total;
- `Affected` — how many distinct files (code) or pages (site) hold it;
- `Source` — the first place; when there are more, `+{n} more` after it (the full list of places follows the
  table in the report — `report.md`).

**Severity** — how bad the mistake itself is:

| Severity | When |
|---|---|
| `Major` | a Spelling or Grammar mistake in a title, heading, navigation item or button; or any mistake that changes the meaning or makes the text hard to understand |
| `Minor` | other Spelling and Grammar mistakes; Punctuation mistakes |
| `Trivial` | Style |

**Priority** — how soon to fix it. Weigh four signals:

| Signal | Direction |
|---|---|
| Where | title / heading / navigation / button above label / placeholder / message / validation above body |
| What kind | Spelling > Grammar > Punctuation > Style |
| How widespread | many occurrences or many files / pages (shared header, footer, template) → higher: one fix clears many places |
| Depth | the home page, the login and other first screens above deep screens (site: link depth from the start URL; code: shared or entry modules) |

- `High` — Major, or widespread (5 or more occurrences) Spelling / Grammar anywhere.
- `Medium` — Minor that is not widespread.
- `Low` — Trivial, and every `needs review` finding that is not Major.

Lean towards High for a mistake in a title, heading, navigation item or button that repeats across the
product.

**Context** — the full string when it is short, otherwise the sentence around the mistake (about 80
characters), exactly as written. Never a paraphrase.
