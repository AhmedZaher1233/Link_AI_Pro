#!/usr/bin/env node
// report-to-csv.mjs — skill 9 (link-qc-9-check-spelling-and-grammar-arabic-english)
//
// Reads SPELLING-REPORT-{scope}.md (the shape in references/report.md), checks that its header counts agree
// with its tables, and writes the CSV copy for Excel / Azure DevOps import:
//   SPELLING-REPORT-{scope}.csv     one row per finding of "## 1. Findings"
//   TRANSLATION-GAPS-{scope}.csv    one row per gap of "## 2. Translation gaps" — only when that table has rows
// UTF-8 with a BOM (Excel then shows Arabic correctly), CRLF line ends, RFC 4180 quoting.
//
// Zero dependencies, self-contained (never imports another skill's file). Dry-run by default: it writes only
// behind --write, and never when the report has a mismatch. The result is a JSON payload (--pretty for people).
// Exit code: always 0, except with --strict: PASS 0 · MISMATCH 1 · BLOCKED 2.
//
// Usage:
//   node report-to-csv.mjs --report <SPELLING-REPORT-{scope}.md> [--out <findings csv>] [--write] [--strict] [--pretty]

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const FINDING_COLUMNS = ['ID', 'Language', 'Wrong text', 'Correct text', 'Type', 'Severity', 'Priority', 'Confidence', 'Source', 'Element', 'Occurrences', 'Affected', 'Context'];
export const FINDING_CSV_HEADER = ['bug_id', 'language', 'wrong_text', 'correct_text', 'mistake_type', 'severity', 'priority', 'confidence', 'source', 'element', 'occurrences', 'affected', 'context'];
export const GAP_COLUMNS = ['ID', 'Key', 'Gap', 'Arabic value', 'English value', 'Source', 'Priority'];
export const GAP_CSV_HEADER = ['gap_id', 'key', 'gap', 'arabic_value', 'english_value', 'source', 'priority'];

export const LANGUAGES = { ar: 'Arabic', en: 'English' };
export const TYPES = ['Spelling', 'Grammar', 'Punctuation', 'Style'];
export const SEVERITIES = ['Major', 'Minor', 'Trivial'];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const CONFIDENCES = ['clear', 'needs review'];
export const ELEMENTS = ['title', 'heading', 'navigation', 'button', 'link', 'label', 'placeholder', 'message', 'validation', 'body', 'unknown'];
export const GAP_KINDS = ['missing in Arabic', 'missing in English', 'not translated', 'same text in both', 'placeholder mismatch'];

const BOM = '\uFEFF';

/** `--name value` and bare `--flag` arguments; a repeated name keeps the last value. */
export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[a.slice(2)] = true;
    else { out[a.slice(2)] = next; i++; }
  }
  return out;
}

/** One markdown table row → its cells. `\|` is a literal bar, `<br>` a line break inside the cell. */
export function splitRow(line) {
  const cells = [];
  let cur = '';
  const s = line.trim();
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if (c === '|') { cells.push(cur); cur = ''; continue; }
    cur += c;
  }
  cells.push(cur);
  if (s.startsWith('|')) cells.shift();
  if (s.endsWith('|') && !s.endsWith('\\|')) cells.pop();
  return cells.map((x) => x.trim().replace(/<br\s*\/?>/gi, '\n'));
}

const isSeparator = (line) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);

/** The lines of a `## {n}. {title}` section (up to the next `## ` heading), or null when the heading is absent. */
export function sectionLines(lines, title) {
  const re = new RegExp('^##\\s+\\d+\\.\\s+' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i');
  const start = lines.findIndex((l) => re.test(l));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) if (/^##\s+/.test(lines[i])) { end = i; break; }
  return lines.slice(start + 1, end);
}

/** The first table of a section → { header, rows } (rows as arrays), or null when the section has no table. */
export function firstTable(lines) {
  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].trim().startsWith('|') && isSeparator(lines[i + 1])) {
      const header = splitRow(lines[i]);
      const rows = [];
      for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j++) rows.push(splitRow(lines[j]));
      return { header, rows };
    }
  }
  return null;
}

const headerValue = (lines, label) => {
  const re = new RegExp('^-\\s+\\*\\*' + label + ':\\*\\*\\s*(.*)$');
  for (const l of lines) { const m = l.match(re); if (m) return m[1].trim(); }
  return null;
};

const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Parse and check the report text. Returns { findings, gaps, counts, mismatches } — never throws on content. */
export function parseReport(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const mismatches = [];
  const miss = (code, detail) => mismatches.push({ code, detail });

  // ---- header ----
  const languagesLine = headerValue(lines, 'Languages');
  const headerLanguages = languagesLine === null ? null
    : Object.entries(LANGUAGES).filter(([, name]) => new RegExp('\\b' + name + '\\b').test(languagesLine)).map(([k]) => k);
  if (languagesLine === null) miss('header-missing', 'no "- **Languages:**" line');
  else if (headerLanguages.length === 0) miss('header-languages', `"${languagesLine}" names neither Arabic nor English`);

  const findingsLine = headerValue(lines, 'Findings');
  let headerCounts = null;
  if (findingsLine === null) miss('header-missing', 'no "- **Findings:**" line');
  else {
    const m = findingsLine.match(/^(\d+)\s*\(\s*High\s+(\d+)\s*·\s*Medium\s+(\d+)\s*·\s*Low\s+(\d+)\s*\)$/);
    if (!m) miss('header-findings', `"${findingsLine}" is not "{n} (High {a} · Medium {b} · Low {c})"`);
    else headerCounts = { total: +m[1], High: +m[2], Medium: +m[3], Low: +m[4] };
  }

  const gapsLine = headerValue(lines, 'Translation gaps');
  let headerGaps = null; // null = not checked
  if (gapsLine === null) miss('header-missing', 'no "- **Translation gaps:**" line');
  else if (/^\d+$/.test(gapsLine)) headerGaps = +gapsLine;
  else if (!/^—\s*\(not checked\b.*\)$/.test(gapsLine)) miss('header-gaps', `"${gapsLine}" is neither a number nor "— (not checked — {reason})"`);

  // ---- findings ----
  const findings = [];
  const fSection = sectionLines(lines, 'Findings');
  if (fSection === null) miss('section-missing', 'no "## 1. Findings" section');
  else {
    const t = firstTable(fSection);
    if (t === null) {
      if (!fSection.some((l) => /^none\b/i.test(l.trim()))) miss('findings-table', 'the Findings section has neither a table nor a line starting "none"');
    } else if (!sameList(t.header, FINDING_COLUMNS)) {
      miss('findings-columns', `columns are [${t.header.join(' | ')}], expected [${FINDING_COLUMNS.join(' | ')}]`);
    } else {
      t.rows.forEach((cells, i) => {
        const id = cells[0] || `row ${i + 1}`;
        if (cells.length !== FINDING_COLUMNS.length) { miss('row-cells', `${id}: ${cells.length} cells, expected ${FINDING_COLUMNS.length} (a "|" inside a cell is written "\\|")`); return; }
        const [, language, wrong, , type, severity, priority, confidence, source, element, occurrences, affected] = cells;
        if (cells[0] !== `SP-${i + 1}`) miss('row-id', `row ${i + 1} is "${cells[0]}", expected "SP-${i + 1}"`);
        if (!(language in LANGUAGES)) miss('row-language', `${id}: language "${language}" is not ar / en`);
        else if (headerLanguages && headerLanguages.length && !headerLanguages.includes(language)) miss('row-language', `${id}: language "${language}" is not in the header's Languages`);
        if (wrong === '') miss('row-empty', `${id}: empty Wrong text`);
        if (!TYPES.includes(type)) miss('row-type', `${id}: type "${type}" is not one of ${TYPES.join(' / ')}`);
        if (!SEVERITIES.includes(severity)) miss('row-severity', `${id}: severity "${severity}" is not one of ${SEVERITIES.join(' / ')}`);
        if (!PRIORITIES.includes(priority)) miss('row-priority', `${id}: priority "${priority}" is not one of ${PRIORITIES.join(' / ')}`);
        if (!CONFIDENCES.includes(confidence)) miss('row-confidence', `${id}: confidence "${confidence}" is not one of ${CONFIDENCES.join(' / ')}`);
        if (source === '') miss('row-empty', `${id}: empty Source`);
        if (!ELEMENTS.includes(element)) miss('row-element', `${id}: element "${element}" is not one of ${ELEMENTS.join(' / ')}`);
        if (!/^[1-9]\d*$/.test(occurrences)) miss('row-number', `${id}: occurrences "${occurrences}" is not a positive whole number`);
        if (!/^[1-9]\d*$/.test(affected)) miss('row-number', `${id}: affected "${affected}" is not a positive whole number`);
        findings.push(cells);
      });
    }
  }
  const counts = { total: findings.length, High: 0, Medium: 0, Low: 0 };
  for (const f of findings) if (f[6] in counts) counts[f[6]]++;
  if (headerCounts) {
    for (const k of ['total', ...PRIORITIES]) {
      if (headerCounts[k] !== counts[k]) miss('count', `header says ${k === 'total' ? 'Findings' : k} ${headerCounts[k]}, the table has ${counts[k]}`);
    }
  }

  // ---- translation gaps ----
  const gaps = [];
  const gSection = sectionLines(lines, 'Translation gaps');
  if (gSection === null) miss('section-missing', 'no "## 2. Translation gaps" section');
  else {
    const t = firstTable(gSection);
    if (t !== null) {
      if (!sameList(t.header, GAP_COLUMNS)) miss('gaps-columns', `columns are [${t.header.join(' | ')}], expected [${GAP_COLUMNS.join(' | ')}]`);
      else {
        t.rows.forEach((cells, i) => {
          const id = cells[0] || `gap row ${i + 1}`;
          if (cells.length !== GAP_COLUMNS.length) { miss('row-cells', `${id}: ${cells.length} cells, expected ${GAP_COLUMNS.length}`); return; }
          if (cells[0] !== `TG-${i + 1}`) miss('row-id', `gap row ${i + 1} is "${cells[0]}", expected "TG-${i + 1}"`);
          if (cells[1] === '') miss('row-empty', `${id}: empty Key`);
          if (!GAP_KINDS.includes(cells[2])) miss('row-gap', `${id}: gap "${cells[2]}" is not one of ${GAP_KINDS.join(' / ')}`);
          if (!PRIORITIES.includes(cells[6])) miss('row-priority', `${id}: priority "${cells[6]}" is not one of ${PRIORITIES.join(' / ')}`);
          gaps.push(cells);
        });
      }
    }
  }
  if (headerGaps === null && gaps.length > 0) miss('count', `header says Translation gaps were not checked, the table has ${gaps.length}`);
  if (headerGaps !== null && headerGaps !== gaps.length) miss('count', `header says Translation gaps ${headerGaps}, the table has ${gaps.length}`);

  return { findings, gaps, counts, gapsChecked: headerGaps !== null, mismatches };
}

const csvCell = (v) => (/[",\r\n]/.test(v) || /^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);

/** Rows (arrays of strings) → CSV text: BOM, CRLF between records, LF kept inside a quoted cell. */
export function toCsv(header, rows) {
  return BOM + [header, ...rows].map((r) => r.map((c) => csvCell(String(c))).join(',')).join('\r\n') + '\r\n';
}

/** The two output paths for a report path (and an optional explicit findings path). */
export function outputPaths(reportPath, out) {
  const dir = path.dirname(reportPath);
  const base = path.basename(reportPath).replace(/\.md$/i, '');
  const findingsCsv = out ? path.resolve(out) : path.join(dir, base + '.csv');
  const scope = base.replace(/^SPELLING-REPORT-?/i, '');
  const gapsCsv = path.join(path.dirname(findingsCsv), 'TRANSLATION-GAPS' + (scope ? '-' + scope : '') + '.csv');
  return { findingsCsv, gapsCsv };
}

export function run(args) {
  const payload = { tool: 'report-to-csv', status: 'BLOCKED', written: false, findings: 0, gaps: 0, counts: null, outputs: [], mismatches: [] };
  if (typeof args.report !== 'string') return { ...payload, error: 'missing --report <SPELLING-REPORT-{scope}.md>' };
  const reportPath = path.resolve(args.report);
  payload.report = reportPath;
  let text;
  try { text = fs.readFileSync(reportPath, 'utf8'); } catch (e) { return { ...payload, error: `cannot read the report: ${e.code || e.message}` }; }

  const parsed = parseReport(text);
  payload.findings = parsed.findings.length;
  payload.gaps = parsed.gaps.length;
  payload.gapsChecked = parsed.gapsChecked;
  payload.counts = parsed.counts;
  payload.mismatches = parsed.mismatches;
  const { findingsCsv, gapsCsv } = outputPaths(reportPath, typeof args.out === 'string' ? args.out : null);
  payload.outputs = parsed.gaps.length > 0 ? [findingsCsv, gapsCsv] : [findingsCsv];
  if (parsed.mismatches.length > 0) return { ...payload, status: 'MISMATCH' };

  payload.status = 'PASS';
  if (args.write === true) {
    try {
      fs.mkdirSync(path.dirname(findingsCsv), { recursive: true });
      fs.writeFileSync(findingsCsv, toCsv(FINDING_CSV_HEADER, parsed.findings));
      if (parsed.gaps.length > 0) fs.writeFileSync(gapsCsv, toCsv(GAP_CSV_HEADER, parsed.gaps));
      payload.written = true;
    } catch (e) {
      return { ...payload, status: 'BLOCKED', written: false, error: `cannot write the CSV: ${e.code || e.message}` };
    }
  }
  return payload;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs(process.argv.slice(2));
  const payload = run(args);
  process.stdout.write(JSON.stringify(payload, null, args.pretty ? 2 : 0) + '\n');
  if (args.strict) process.exitCode = payload.status === 'PASS' ? 0 : payload.status === 'MISMATCH' ? 1 : 2;
}
