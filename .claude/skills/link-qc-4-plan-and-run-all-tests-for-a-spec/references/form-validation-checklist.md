# Form validation checklist — the points and the test level of each

Loaded by the analysis worker (step 2) only when the spec has a form element; read by `forms` in
`run-control.mjs`. The IDs are the ones developers use for their unit and integration tests — never
renumber one. The rules for using the list are in `risk-and-sequences.md` §6. Examples and limits here
are only examples: the real ones come from the spec.

Levels:

| Level | Meaning |
|---|---|
| Unit (frontend) | component or unit test of the frontend, in every language the application supports |
| Unit (backend) | unit test of the service validator or business rule, no external system |
| Integration | API or data-store test against real infrastructure started for the test run |
| Review | cannot be proven by an automated unit or integration test; listed for the human reviewer |

## TXT — Text field accepting strings

| ID | Point | Type | Level |
|---|---|---|---|
| TXT-1 | Accepts a normal expected string value | Positive | Unit (frontend + backend) |
| TXT-2 | Has a maximum length; a long value with spaces up to the limit does not break submission | Positive | Unit (frontend + backend) |
| TXT-3 | Does not parse a script: `<script>alert('test')</script>` is never run | Negative | Unit (frontend) + Integration |
| TXT-4 | If mandatory, does not accept only spaces | Negative | Unit (frontend + backend) |
| TXT-5 | Spaces before a value are trimmed | Negative | Unit (frontend + backend) |
| TXT-6 | If uniqueness is required, the same text in another letter case is rejected | Negative | Integration |
| TXT-7 | An invalid text pasted into the field is detected as invalid | Negative | Unit (frontend) |

## MOB — Text field requiring a mobile number

| ID | Point | Type | Level |
|---|---|---|---|
| MOB-1 | Has a mask (placeholder) or an example under the field | Positive | Unit (frontend) |
| MOB-2 | If the number must belong to one country, the mask keeps the country prefix and the user enters only the rest | Positive | Unit (frontend) |

## EML — Text field requiring an email address

| ID | Point | Type | Level |
|---|---|---|---|
| EML-1 | Has a mask (placeholder) or an example under the field showing an email | Positive | Unit (frontend) |

## TXA — Text area

| ID | Point | Type | Level |
|---|---|---|---|
| TXA-1 | If a character count is required, a counter counts down with each letter | Positive | Unit (frontend) |
| TXA-2 | If new lines are accepted, the view form shows the text with the same new lines after saving | Positive | Integration |

## RTX — Rich text area

| ID | Point | Type | Level |
|---|---|---|---|
| RTX-1 | A paragraph is saved in the same format: numbering, bullets, words in bold / italic / underline / colour, one word with all of them, a link and an image, changed alignment | Positive | Integration |

## NUM — Numeric field

| ID | Point | Type | Level |
|---|---|---|---|
| NUM-1 | If a maximum exists, the maximum is accepted | Positive | Unit (frontend + backend) |
| NUM-2 | If a maximum exists, the maximum plus one is rejected | Negative | Unit (frontend + backend) |
| NUM-3 | If a minimum exists, the minimum is accepted | Positive | Unit (frontend + backend) |
| NUM-4 | If a minimum exists, a value below it is rejected | Negative | Unit (frontend + backend) |
| NUM-5 | If a number of digits is required, exactly that number is accepted | Positive | Unit (frontend + backend) |
| NUM-6 | If a number of digits is required, one digit more is rejected | Negative | Unit (frontend + backend) |
| NUM-7 | If a number of digits is required, one digit fewer is rejected | Negative | Unit (frontend + backend) |
| NUM-8 | A character in the middle is rejected | Negative | Unit (frontend + backend) |
| NUM-9 | A dot, slash or dash in the middle is rejected | Negative | Unit (frontend + backend) |
| NUM-10 | Spaces at the beginning and at the end are not validated as part of the value and not saved | Negative | Unit (frontend + backend) |
| NUM-11 | An invalid text pasted into the field is detected as invalid | Negative | Unit (frontend) |

## DTP — Date field with date picker

| ID | Point | Type | Level |
|---|---|---|---|
| DTP-1 | Date format is dd/mm/yyyy, the same in the whole site, unless the spec requires another format | Positive | Unit (frontend) |
| DTP-2 | The picker gives easy navigation to previous years and months | Positive | Review |
| DTP-3 | If the field is not mandatory, the input can be deleted with delete or backspace | Negative | Unit (frontend) |
| DTP-4 | The picked date cannot be edited by hand; otherwise a value that meets the field conditions is kept | Negative | Unit (frontend) |
| DTP-5 | If maximum and minimum limits exist, the dates outside them are dimmed in the calendar | Negative | Unit (frontend) |
| DTP-6 | Today's date is marked in the calendar (preferred) | — | Review |
| DTP-7 | With Date From and Date To, a Date To before Date From is rejected | Negative | Unit (frontend + backend) |

## DTF — Date field as free text input

| ID | Point | Type | Level |
|---|---|---|---|
| DTF-1 | Has an example below the field or a field mask | Positive | Unit (frontend) |
| DTF-2 | The date format is validated | Positive | Unit (frontend + backend) |
| DTF-3 | A date that does not exist is rejected (29, 30, 31 February) | Negative | Unit (frontend + backend) |
| DTF-4 | A value that is not a date is rejected; spaces are detected | Negative | Unit (frontend + backend) |
| DTF-5 | If a maximum exists, the maximum plus one day is rejected | Negative | Unit (frontend + backend) |
| DTF-6 | If a minimum exists, the minimum minus one day is rejected | Negative | Unit (frontend + backend) |
| DTF-7 | A date equal to the maximum is handled as the spec says | Negative | Unit (frontend + backend) |
| DTF-8 | A date equal to the minimum is handled as the spec says | Negative | Unit (frontend + backend) |

## FLD — Listing page filters: Date From and Date To

| ID | Point | Type | Level |
|---|---|---|---|
| FLD-1 | From before To: the results are the records dated on these two dates or between them | Positive | Integration |
| FLD-2 | Only From: the results are the records dated on that date or after it | Negative | Integration |
| FLD-3 | Only To: the results are the records dated on that date or before it | Negative | Integration |
| FLD-4 | From after To: validation fires | Negative | Unit (frontend + backend) |
| FLD-5 | From equal to To: the results are the records of that date only | Negative | Integration |
| FLD-6 | The selected dates can be cleared with backspace | — | Unit (frontend) |

## FLT — Listing page filters: text search by name

| ID | Point | Type | Level |
|---|---|---|---|
| FLT-1 | A space at the start of the text still returns results (the text is trimmed before search) | — | Integration |
| FLT-2 | A space at the end of the text still returns results | — | Integration |
| FLT-3 | Two words where one matches still return results (search by any of the words) | — | Integration |
| FLT-4 | A part of a word that has a matching record returns results | — | Integration |
| FLT-5 | In Arabic, searching by احمد returns the same results as أحمد | — | Integration |

## FLG — Listing page filters: general

| ID | Point | Type | Level |
|---|---|---|---|
| FLG-1 | With all filters filled, the results match every criterion | — | Integration |
| FLG-3 | "Clear Filters" exists; it clears the filter fields and returns the results table to its initial state | — | Unit (frontend) |

## UPL — Upload control

| ID | Point | Type | Level |
|---|---|---|---|
| UPL-1 | An open upload control (no required extensions) rejects executable files (.exe, .bat, .cmd, .dll, .msi, .vbs, .asp, .config and the like) | Negative | Unit (frontend + backend) |
| UPL-2 | Each file type the requirements allow is accepted | Positive | Unit (frontend + backend) |
| UPL-3 | A file type the requirements do not allow is rejected with a validation message | Negative | Unit (frontend + backend) |
| UPL-4 | A file of the allowed size is accepted | Positive | Unit (frontend + backend) |
| UPL-5 | A file larger than the allowed size is rejected with a validation message | Negative | Unit (frontend + backend) |
| UPL-6 | A picture library allows only image extensions | Positive | Unit (frontend + backend) |
| UPL-7 | A document library allows only document extensions | Positive | Unit (frontend + backend) |
| UPL-8 | A video / audio library allows only video / audio extensions | Positive | Unit (frontend + backend) |
| UPL-9 | A file with special characters in its name is saved and opens correctly after submission | Negative | Integration |
| UPL-10 | A file with an Arabic name is saved and opens correctly after submission | Negative | Integration |
| UPL-11 | A file with the extension in capital letters ("test.MP4") is saved and opens correctly | — | Integration |
| UPL-12 | A file with the name in capital letters ("TEST.docx") is saved and opens correctly | — | Integration |
| UPL-13 | With several upload controls, a file uploaded before is handled correctly: accepted and shown, or rejected with a validation when name uniqueness is required | Negative | Integration |
| UPL-14 | An uploaded file can be replaced with another one | Positive | Unit (frontend) |
| UPL-15 | An uploaded file can be removed when the upload is not mandatory | Positive | Unit (frontend) |
| UPL-16 | After submission, every screen that retrieves the attachments downloads and opens them correctly | — | Integration |

## SEL — Single selection list

| ID | Point | Type | Level |
|---|---|---|---|
| SEL-1 | Has a default value (e.g. "--Select--") | Positive | Unit (frontend) |
| SEL-2 | Values are sorted logically: alphabetically unless the spec says otherwise | Positive | Unit (frontend) |
| SEL-3 | In the other language, the list is sorted by that language's alphabet | Positive | Unit (frontend) |
| SEL-4 | An item can be selected with the mouse or with the Up and Down arrow keys | Positive | Unit (frontend), custom control only |
| SEL-5 | With focus on the closed list, Enter, Spacebar and the arrow keys open it and focus the first item | Positive | Unit (frontend), custom control only |
| SEL-6 | With focus on the list, pressing a letter selects the first item starting with it | Positive | Unit (frontend), custom control only |
| SEL-7 | Fields shown or hidden by the selection work: the shown field keeps its submitted value; after the selection changes and the form is submitted again, the field is hidden and its value removed | Positive | Unit (frontend) + Integration |

## GEN — General

| ID | Point | Type | Level |
|---|---|---|---|
| GEN-1 | Tab moves through all form fields in order | — | Unit (frontend) |
| GEN-2 | All form fields of the spec exist | — | Unit (frontend) |
| GEN-3 | Fields are ordered exactly as in the spec | — | Unit (frontend) |
| GEN-4 | Fields are named exactly as in the spec | — | Unit (frontend) |
| GEN-5 | In Arabic, fields and validations are named properly, not machine translated | — | Review |
| GEN-6 | No spelling mistakes, English and Arabic | — | Review |
| GEN-7 | Validation messages follow one pattern ("Please enter" + field name, "Please select" + list name) | — | Unit (frontend) |
| GEN-8 | Submitting the empty form shows every required validation message | — | Unit (frontend) |
| GEN-9 | Validation messages have no spelling mistakes | — | Review |
| GEN-10 | Each message disappears once its field is filled correctly | — | Unit (frontend) |
| GEN-11 | Filling only the required fields submits successfully | — | Unit (frontend) + Integration |
| GEN-12 | With all fields correct, making one field incorrect at a time fires its validation | — | Unit (frontend + backend) |

## SEC — Information security

| ID | Point | Type | Level |
|---|---|---|---|
| SEC-1 | Critical business validations are enforced on the server as well as in the UI: a request sent without the UI with a changed critical value (e.g. a quota) is rejected with a validation message | Negative | Integration |
