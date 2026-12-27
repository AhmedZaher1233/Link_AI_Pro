# Spelling and Grammar Report — sample-portal

- **Date:** 2026-12-23
- **Languages:** Arabic, English
- **Source:** Arabic — code (2 files, 148 strings) · English — code (2 files, 151 strings)
- **Scope:** whole project
- **Findings:** 5 (High 2 · Medium 2 · Low 1)
- **Translation gaps:** 2
- **Ignore list:** 3 entries (learning file)
- **English variant:** US (majority of the text)

## 1. Findings

| ID | Language | Wrong text | Correct text | Type | Severity | Priority | Confidence | Source | Element | Occurrences | Affected | Context |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SP-1 | ar | انشاء حساب | إنشاء حساب | Spelling | Major | High | clear | src/i18n/ar.json:12 (auth.register.title) | title | 3 | 2 | انشاء حساب جديد |
| SP-2 | en | Sucessfully | Successfully | Spelling | Major | High | clear | src/i18n/en.json:40 (common.saved) | message | 4 | 1 | Your changes were saved sucessfully, thank you. |
| SP-3 | ar | المنتجات , الطلبات | المنتجات، الطلبات | Punctuation | Minor | Medium | clear | src/i18n/ar.json:55 (home.intro) | body | 1 | 1 | تصفح المنتجات , الطلبات والفواتير |
| SP-4 | en | He said "ok" \| done | He said "OK" \| done | Style | Trivial | Low | needs review | src/app/help/help.component.html:18 | body | 1 | 1 | Line one<br>Line two |
| SP-5 | en | Their is no data | There is no data | Grammar | Minor | Medium | clear | src/i18n/en.json:77 (table.empty) | message | 2 | 1 | Their is no data to show. |

## 2. Translation gaps

| ID | Key | Gap | Arabic value | English value | Source | Priority |
|---|---|---|---|---|---|---|
| TG-1 | orders.export | missing in Arabic |  | Export orders | src/i18n/en.json:91 | Medium |
| TG-2 | auth.login.button | not translated | Login | Login | src/i18n/ar.json:8 | High |

## 3. Coverage

| Language | Source | Read | Strings checked |
|---|---|---|---|
| Arabic | code | 2 files | 148 |
| English | code | 2 files | 151 |

## 4. Not reached

none

## 5. Limitations

- Judgment-based, not rule-based: a triage list for a human reviewer.
