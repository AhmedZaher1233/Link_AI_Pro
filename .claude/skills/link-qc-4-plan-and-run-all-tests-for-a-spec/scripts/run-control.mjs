#!/usr/bin/env node
// link-qc-4 — run-control.mjs: the deterministic part of the run-control lead (skill 4).
// Zero dependencies, Node >= 18, ESM. Every command prints ONE JSON payload (`--pretty` for people) and writes
// nothing unless `--write` is given. It starts no browser and never starts the project's Playwright: the lead and
// its workers do that; this script reads what they left and does the bookkeeping.
//
//   inventory  --doc key=<TEST-CASES md> … [--ledger key=<TC-LEDGER md>] [--strategy <detailed-testing-plan.md>]
//              [--links <requirement → code files md>] [--repo <git folder>] [--reports key=<story report folder>]
//   forms      --file <FORM-VALIDATION md> --root <project> [--tc <TEST-CASES md>] [--strategy <md>] [--repo <git folder>] [--write]
//   journeys   --root <project> --strategy <detailed-testing-plan.md> [--specs <folder|file> …] [--spec <current spec> --story US-7 [--tc <its TEST-CASES md>]]
//              [--live key=<TEST-CASES md> with --plan <RUN-PLAN md> or --status <RUN-STATUS md>] [--env-class test]
//              [--scope iteration|project] [--iteration <name> [--stories US-1,US-2]] [--only E2E-001] [--draft <run folder>]
//              [--promote E2E-001] [--back <validated TEST-CASES md>] [--summary <md>] [--gitignore] [--write]
//   check      --plan <RUN-PLAN md> --doc key=<TEST-CASES md> … [--add key=<draft TEST-CASES md>] [--strategy <detailed-testing-plan.md> [--spec <spec md>]]
//              [--ledger key=<md>] [--step-cap 150] [--root <project>] [--approved]
//   tasks      --plan <RUN-PLAN md> --doc key=<md> … [--add key=<draft>] [--write]      (writes the ordered task list into the plan)
//              … --status <RUN-STATUS md> [--strategy <md>] [--into <summary md> --write]      (the same list with State and Result)
//   add-tcs    --tc <TEST-CASES md> --draft <draft TEST-CASES md> --plan <RUN-PLAN md> [--ids TC-014,TC-015] --run N [--root <project>] [--date D] [--write]
//   strategy   --strategy <detailed-testing-plan.md> --doc key=<md> … [--spec <spec md>] [--plan <RUN-PLAN md>] [--apply --run N [--date D] [--write]]
//   slice      --tc <TEST-CASES md> [--data <TEST-DATA md>] --ids TC-001,TC-002 --out <folder> [--write]
//   answers    --out <file> --set key=value … [--write]   |   answers --check <file>
//   status     --file <RUN-STATUS md> [--init --plan <md> --doc key=<md> …] [--group G --state <state> [--folder F]
//              [--tokens N] [--duration-ms N] [--note text]] [--key <doc key> --result TC-001=PASS[:classification] …]
//              [--root <project>] [--run-state text] [--data-state text] [--write]
//              (a group set to done / stopped / failed: its results are read from its folder into the test-case table)
//   timer      --group G --limit-ms N --done-file <file>          (ends at the limit or when the file exists)
//   verify     --status <RUN-STATUS md> --plan <RUN-PLAN md> --key <doc key> --tc <source TEST-CASES md> --root <project>
//              [--recheck TC-003=reproduced|not-reproduced …]
//   merge      (the flags of verify) --automation-root <dir> --reports <story report folder> [--ledger <md>]
//              [--run N] [--commit <sha>] [--environment text] [--now <ISO>] [--write]
//
// Exit code: 0 = done (read `ok` in the payload), 1 = `ok: false` with --strict, 2 = bad arguments / unreadable input.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

export const SCHEMA = 'run-control/1';
export const STEP_CAP = 150;          // steps per group (tuned in the trial)
export const SMOKE_GATE_PCT = 30;     // the suite's smoke gate
export const TIMER_MAX_MS = 2 * 60 * 60 * 1000;
export const TC_ID = /TC-\d+[a-z]?/;
const TC_ID_G = /TC-\d+[a-z]?/g;
export const DASH = '—';

// ---------------------------------------------------------------------------------------------------- small tools
export function parseArgs(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2); const n = argv[i + 1];
    const v = n === undefined || n.startsWith('--') ? true : (i++, n);
    o[k] = k in o ? [].concat(o[k], v) : v;
  }
  return o;
}
const all = (v) => (v === undefined || v === true ? [] : [].concat(v).filter((x) => x !== true));
const one = (v) => { const a = all(v); return a.length ? a[a.length - 1] : undefined; };
const pairs = (v) => Object.fromEntries(all(v).map((s) => { const i = String(s).indexOf('='); return i < 0 ? [String(s), ''] : [s.slice(0, i), s.slice(i + 1)]; }));
export function print(payload, pretty) { process.stdout.write((pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload)) + '\n'); }
export const lf = (s) => String(s).replace(/\r\n/g, '\n');
export const readText = (p) => lf(fs.readFileSync(p, 'utf8'));
/** The text with LF line ends and the way back: an edited document keeps the line ends it had. */
export function readKeep(p) { const raw = fs.readFileSync(p, 'utf8'); const crlf = (raw.match(/\r\n/g) || []).length * 2 > (raw.match(/\n/g) || []).length; return { text: lf(raw), back: (t) => (crlf ? t.replace(/\n/g, '\r\n') : t) }; }
export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export const posix = (p) => String(p).replace(/\\/g, '/');
export const uniq = (a) => [...new Set(a)];
export const idsIn = (s) => String(s ?? '').match(TC_ID_G) || [];
export const fail = (code, message) => Object.assign(new Error(message), { code });

// ---- markdown: `**Key:** value` lines, tables, sections
export const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
export const isRow = (l) => /^\s*\|.*\|\s*$/.test(l);
const isSep = (l) => /^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/.test(l);
export function headKeys(text) { const h = {}; for (const m of lf(text).matchAll(/^\*\*([^*\n]+?):\*\*[ \t]*(.*)$/gm)) if (!(m[1] in h)) h[m[1].trim()] = m[2].trim(); return h; }
/** Every table of a text: { header[], rows[ { line, cells[], get(name|regex) } ], start, end } (line numbers, 0-based). */
export function tables(text) {
  const lines = lf(text).split('\n'); const out = [];
  for (let i = 0; i < lines.length - 1; i++) {
    if (!isRow(lines[i]) || !isSep(lines[i + 1])) continue;
    const header = splitRow(lines[i]); const rows = []; let j = i + 2;
    for (; j < lines.length && isRow(lines[j]); j++) {
      const cells = splitRow(lines[j]);
      rows.push({ line: lines[j], index: j, cells, get: (name) => { const k = header.findIndex((h) => (name instanceof RegExp ? name.test(h) : h.toLowerCase() === String(name).toLowerCase())); return k < 0 ? '' : (cells[k] ?? ''); } });
    }
    out.push({ header, rows, start: i, end: j - 1 }); i = j - 1;
  }
  return out;
}
/** Text of the section under a heading (heading line excluded) up to the next heading of the same or a higher level. */
export function section(text, level, titleRe) {
  const lines = lf(text).split('\n'); const hashes = '#'.repeat(level);
  const s = lines.findIndex((l) => l.startsWith(hashes + ' ') && titleRe.test(l.slice(level + 1)));
  if (s < 0) return null;
  let e = lines.length;
  for (let i = s + 1; i < lines.length; i++) { const m = /^(#+) /.exec(lines[i]); if (m && m[1].length <= level) { e = i; break; } }
  return lines.slice(s + 1, e).join('\n');
}
export const firstTable = (text) => (text == null ? null : tables(text)[0] || null);
export const bullets = (text) => (text == null ? [] : lf(text).split('\n').filter((l) => /^- /.test(l)).map((l) => l.slice(2).trim()));
const yes = (v) => /^(yes|y|true)$/i.test(String(v ?? '').trim());
export const cellOf = (v) => { const s = String(v ?? '').trim(); return s === '' ? DASH : s.replace(/\|/g, '\\|'); };

// ------------------------------------------------------------------------------------------- the TC document (3L §4)
/** Parses a TEST-CASES document in the frozen format. Text is kept byte-for-byte for the slice. */
export function parseTcDoc(input) {
  const text = lf(input);
  const iCases = text.search(/^## Test Cases[ \t]*$/m);
  if (iCases < 0) throw fail('no-test-cases-section', 'the document has no "## Test Cases" section');
  const pre = text.slice(0, iCases);
  const afterHead = text.slice(iCases); const bodyStart = afterHead.indexOf('\n') + 1;
  const body = afterHead.slice(bodyStart);
  const iTail = body.search(/^## /m);
  const casesText = iTail < 0 ? body : body.slice(0, iTail);
  const tail = iTail < 0 ? '' : body.slice(iTail);
  const parts = casesText.split(/^(?=### )/m);
  const lead = parts.length && !/^### /.test(parts[0]) ? parts.shift() : '';
  const sumTable = firstTable(section(pre, 2, /^Summary\b/));
  if (!sumTable) throw fail('no-summary-table', 'the document has no Summary table');
  const rows = new Map();
  for (const r of sumTable.rows) { const id = (r.cells[0].match(TC_ID) || [])[0]; if (id && r.cells[0] === id) rows.set(id, r); }
  const tcs = []; const blocks = new Map();
  for (const b of parts) {
    const m = /^### (TC-\d+[a-z]?)(?: — (.*))?$/m.exec(b.split('\n')[0]);
    if (!m) continue;
    const id = m[1]; const field = (name) => { const f = new RegExp('^- \\*\\*' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\*\\*[ \\t]*(.*)$', 'm').exec(b); return f ? f[1].trim() : ''; };
    const sub = (name) => { const lines = b.split('\n'); const s = lines.findIndex((l) => l.startsWith('- **' + name + ':**')); if (s < 0) return []; const out = []; for (let i = s + 1; i < lines.length && !/^- \*\*/.test(lines[i]) && !/^#/.test(lines[i]); i++) if (/^\s+\d+\.\s/.test(lines[i])) out.push(lines[i].replace(/^\s+\d+\.\s+/, '')); return out; };
    const steps = sub('Steps');
    const marker = (k) => steps.some((s) => new RegExp('^\\[' + k + '\\]').test(s));
    const tok = (k) => uniq((b.match(new RegExp('\\[' + k + '\\d+\\]', 'g')) || []).map((x) => x.slice(1, -1)));
    const row = rows.get(id);
    const smoke = yes(field('Smoke') || (row ? row.get('Smoke') : ''));
    const stage = (field('Stage') || (row ? row.get('Stage') : '')).replace(/^@/, '');
    const tc = {
      id, title: (m[2] || '').trim(), type: field('Type'), locale: field('Locale'), requirement: field('Requirement'), stage,
      runStage: smoke ? 'smoke' : (stage || 'positive'), smoke, candidate: yes(field('Automation Candidate')), dataEffect: (field('Data effect') || 'read-only').toLowerCase(),
      tags: field('Tags'), validation: field('Validation'), steps: steps.length, human: marker('HUMAN'), api: marker('API'), db: marker('DB'),
      uiSteps: steps.filter((s) => !/^\[(API|DB)\]/.test(s)).length, accounts: tok('A'), data: tok('D'), envs: tok('E'), aiOracle: /^- \*\*AI Oracle:\*\*/m.test(b), hasRow: !!row,
    };
    tcs.push(tc); blocks.set(id, b);
  }
  const derived = new Set(tcs.filter((t) => /\bderived\b/i.test(t.tags)).map((t) => t.id));
  for (const l of bullets(section(tail, 3, /^Derived expectations/) || '')) { const id = (l.match(/^(TC-\d+[a-z]?)\b/) || [])[1]; if (id) derived.add(id); }
  return { text, pre, lead, tail, head: headKeys(pre), summary: sumTable, rows, blocks, tcs, byId: new Map(tcs.map((t) => [t.id, t])), derived };
}
export function parseTestData(input) {
  const text = lf(input); const grab = (re) => firstTable(section(text, 2, re));
  const env = grab(/^0\./); const acc = grab(/^1\./); const data = grab(/^2\./);
  return {
    text, head: headKeys(text.split(/^## /m)[0]),
    env: (env ? env.rows : []).map((r) => ({ id: r.get('ID'), what: r.get('What'), value: r.get('Value'), status: r.get('Status') })),
    accounts: (acc ? acc.rows : []).map((r) => ({ id: r.get('ID'), role: r.get('Role'), username: r.get('Username'), status: r.get('Status'), usedBy: idsIn(r.get(/^Used by/i)), note: r.get('Note') })),
    items: (data ? data.rows : []).map((r) => ({ id: r.get('#'), name: r.get(/^Data item/i), usedBy: idsIn(r.get(/^Used by/i)), status: r.get('Status'), way: r.get(/^Best way/i) })),
  };
}
export const dataFileFor = (tcPath) => path.join(path.dirname(tcPath), path.basename(tcPath).replace(/^TEST-CASES-/, 'TEST-DATA-'));
export const featureOf = (tcPath) => path.basename(tcPath).replace(/^TEST-CASES-/, '').replace(/\.md$/i, '');

// ------------------------------------------------------------------------------------------------------- slice
const keepIds = (line, keep) => line.replace(/TC-\d+[a-z]?(?:\s*,\s*TC-\d+[a-z]?)*/g, (m) => { const left = idsIn(m).filter((i) => keep.has(i)); return left.length ? left.join(', ') : '\u0000'; });
/** Lines that name TC ids: unselected ids are taken out; a table row or `- TC-…` bullet left with none is dropped. */
function filterIdLines(text, keep, { dropEmptyRows = true } = {}) {
  return text.split('\n').flatMap((l) => {
    if (!TC_ID.test(l)) return [l];
    const row = isRow(l); const bullet = /^\s*- TC-\d/.test(l);
    if (!row && !bullet) return [l];
    const k = keepIds(l, keep);
    if (!k.includes('\u0000')) return [k];
    if (!idsIn(k).length && (dropEmptyRows || bullet)) return [];
    return [k.replace(/\u0000(\s*,\s*)?/g, (m, sep) => (sep ? '' : DASH)).replace(/,\s*—/g, '')];
  }).join('\n');
}
export const VALIDATION_KEYS = ['validated', 'enhanced', 'inferred', 'discrepancy', 'not-implemented', 'draft'];
export const validationKey = (v) => VALIDATION_KEYS.find((k) => String(v).trim().toLowerCase().startsWith(k)) || 'draft';
/** Recomputes the count lines of a TC document's header from the cases it holds; every other header line stays as written. */
export function headerCounts(pre, tcs, rowOf, tail) {
  const n = tcs.length; const count = (f) => tcs.filter(f).length;
  const val = Object.fromEntries(VALIDATION_KEYS.map((k) => [k, count((t) => validationKey(rowOf(t).get('Validation') || t.validation) === k)]));
  const observed = n - val.draft - val.inferred;
  const setLine = (key, fn) => { pre = pre.replace(new RegExp('^(\\*\\*' + key + ':\\*\\*)[ \\t]*(.*)$', 'm'), (m, k, v) => k + ' ' + fn(v)); };
  setLine('Total test cases', () => n + ' (' + count((t) => t.type === 'happy-path') + '/' + count((t) => t.type === 'edge-case') + '/' + count((t) => t.type === 'negative') + '; ' + count((t) => t.locale.includes('+')) + ' with a language pass)');
  setLine('Smoke TCs', () => String(count((t) => t.smoke)));
  setLine('Automation candidates', () => count((t) => t.candidate) + ' of ' + n);
  setLine('MCP validation', (v) => v.replace(/\d+ validated \/ \d+ enhanced \/ \d+ inferred \/ \d+ discrepancy \/ \d+ not-implemented \/ \d+ draft/, val.validated + ' validated / ' + val.enhanced + ' enhanced / ' + val.inferred + ' inferred / ' + val.discrepancy + ' discrepancy / ' + val['not-implemented'] + ' not-implemented / ' + val.draft + ' draft'));
  setLine('App validation progress', (v) => v.replace(/^\d+\/\d+ TCs observed live \(\d+%\)/, observed + '/' + n + ' TCs observed live (' + (n ? Math.round((100 * observed) / n) : 0) + '%)'));
  const manual = firstTable(section(tail, 2, /^Manual-Only Scenarios/));
  if (manual) { const pr = (p) => manual.rows.filter((r) => r.get('Priority').toLowerCase() === p).length; setLine('Manual-only scenarios', () => manual.rows.length + ' (High ' + pr('high') + ' · Medium ' + pr('medium') + ' · Low ' + pr('low') + ')'); }
  return pre;
}
/**
 * Cuts one TC document into a normal TC document that holds only `ids` (document order kept).
 * Every TC block and Summary row is the source bytes; header counts are recomputed; `Spec-folder copy` reads `—`.
 */
export function sliceDoc(tcInput, dataInput, ids, { sourceName = 'the source document' } = {}) {
  const doc = parseTcDoc(tcInput); const problems = [];
  const want = uniq(ids);
  if (want.length !== ids.length) problems.push({ code: 'duplicate-id', message: 'an id is named twice' });
  for (const id of want) if (!doc.blocks.has(id) || !doc.rows.has(id)) problems.push({ code: 'unknown-tc', message: id + ' has no block or no Summary row in ' + sourceName });
  if (!want.length) problems.push({ code: 'no-ids', message: 'no TC id given' });
  if (problems.length) return { ok: false, problems };
  const keep = new Set(want); const sel = doc.tcs.filter((t) => keep.has(t.id)); const n = sel.length;
  const rowOf = (t) => doc.rows.get(t.id);
  const reqs = uniq(sel.flatMap((t) => (rowOf(t).get('Requirement') || t.requirement).split(/\s*[,;]\s*/).filter(Boolean)));
  let pre = doc.pre.split('\n').filter((l) => { if (!isRow(l)) return true; const c = splitRow(l)[0]; return !(TC_ID.test(c) && c.match(TC_ID)[0] === c) || keep.has(c); }).join('\n');
  const setLine = (key, fn) => { pre = pre.replace(new RegExp('^(\\*\\*' + key + ':\\*\\*)[ \\t]*(.*)$', 'm'), (m, k, v) => k + ' ' + fn(v)); };
  setLine('Requirement IDs covered', () => reqs.join(', ') || DASH);
  setLine('Spec-folder copy', () => DASH);
  setLine('Scope', (v) => (v.replace(/\s*Slice of [^:]+: [^.]*\.$/, '') + ' Slice of ' + sourceName + ': ' + sel.map((t) => t.id).join(', ') + '.').trim());
  const tail = filterIdLines(doc.tail, keep);
  pre = headerCounts(pre, sel, rowOf, tail);
  const tc = pre + '## Test Cases\n' + doc.lead + sel.map((t) => doc.blocks.get(t.id)).join('') + tail;
  const data = dataInput == null ? null : filterIdLines(lf(dataInput), keep, { dropEmptyRows: false });
  // the byte check: read the slice back as a document and compare with the source
  const back = parseTcDoc(tc);
  const check = {
    blocks: back.tcs.length, expected: n,
    byteEqual: back.tcs.length === n && sel.every((t) => back.blocks.get(t.id) === doc.blocks.get(t.id) && back.rows.get(t.id) && back.rows.get(t.id).line === doc.rows.get(t.id).line),
    headerCounts: /^\*\*Total test cases:\*\* (\d+)/m.test(tc) ? Number(/^\*\*Total test cases:\*\* (\d+)/m.exec(tc)[1]) === n : null,
    specFolderCopy: (headKeys(tc)['Spec-folder copy'] ?? DASH) === DASH,
  };
  const ok = check.byteEqual && check.headerCounts !== false && check.specFolderCopy;
  return { ok, problems: ok ? [] : [{ code: 'slice-not-equal', message: 'the slice does not equal the source by bytes' }], tc, data, ids: sel.map((t) => t.id), steps: sel.reduce((a, t) => a + t.steps, 0), check };
}

// ----------------------------------------------------------------------------------------------- the answers file
export const ANSWER_KEYS = [
  [/^approval$/, /^(approve|unapproved)$/], [/^base_url_E\d+$/, /^https?:\/\/[^\s@]+$/], [/^env_class$/, /^(test|staging|production)$/], [/^env_notes$/, /^.{1,400}$/],
  [/^username_A\d+$/, /^\S{1,120}$/], [/^login_A\d+$/, /^(attended|secrets [A-Z][A-Z0-9_]* [A-Z][A-Z0-9_]*)$/], [/^data_changes$/, /^(yes|no)$/],
  [/^implementation_status$/, /^(implemented|partly|not implemented|not sure)$/], [/^data_D\d+$/, /^(READY — .{1,300}|MISSING|NOT CREATABLE — .{1,300})$/],
  [/^report_folder$/, /^[^\s].{0,400}$/], [/^session_tag$/, /^[A-Za-z0-9-]{1,16}$/], [/^learning_notes$/, /^[^\s].{0,400}$/], [/^recheck_failures$/, /^(yes|no)$/],
  [/^authorize_revision$/, /^(yes|no)$/], [/^data_changes_tcs$/, /^TC-\d+[a-z]?(\s*,\s*TC-\d+[a-z]?)*$/], [/^credential_vars_A\d+$/, /^[A-Z][A-Z0-9_]* [A-Z][A-Z0-9_]*$/],
];
const SECRET_KEY = /pass(word|wd)?|pwd|token|secret|api[_-]?key|\bpat\b/i;
const SECRET_VALUE = /(pass(word|wd)?|pwd|token|secret|api[_-]?key)\s*[:=]\s*\S/i;
/** Checks `key: value` pairs. A secret VALUE never passes: only secret NAMES are allowed, and only in the two login forms. */
export function checkAnswers(entries) {
  const problems = []; const seen = new Set();
  for (const [key, value] of entries) {
    const k = String(key).trim(); const v = String(value).trim();
    if (seen.has(k)) problems.push({ code: 'duplicate-key', key: k, message: k + ' is given twice' }); seen.add(k);
    const rule = ANSWER_KEYS.find(([re]) => re.test(k));
    if (!rule) { problems.push({ code: SECRET_KEY.test(k) ? 'secret-key' : 'unknown-key', key: k, message: SECRET_KEY.test(k) ? k + ': a password, token or secret is never written to the answers file — give the NAMES of the secret variables in login_A{n}' : k + ' is not an answers key' }); continue; }
    if (SECRET_VALUE.test(v) || /^https?:\/\/[^/\s]*:[^/\s]*@/.test(v)) { problems.push({ code: 'secret-value', key: k, message: k + ': the value looks like a secret — the answers file carries secret NAMES only' }); continue; }
    if (!rule[1].test(v)) problems.push({ code: 'bad-value', key: k, message: k + ': value not allowed here' });
  }
  return { ok: problems.length === 0, problems };
}
export function parseAnswers(text) { return lf(text).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => { const i = l.indexOf(':'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }); }
export function writeAnswers(entries) { return ['# Answers file — written by run-control.mjs from the approved run plan. Secret NAMES only, never a value.', ...entries.map(([k, v]) => k + ': ' + v), ''].join('\n'); }

// ------------------------------------------------------------------------------------------------ routing (step 4)
/** A case that covers several requirements has the highest of their priorities. */
export const highest = (list) => ['Critical', 'High', 'Medium', 'Low'].find((p) => list.includes(p)) || list.find(Boolean) || null;
export const neverLeftOut = (tc) => (tc.smoke ? 'a smoke case always runs' : /\bjourney\b/i.test(tc.tags || '') ? 'a journey always runs' : tc.type === 'happy-path' ? 'the main positive case of a form always runs' : null);

/**
 * Which skill runs a TC — the first matching rule wins. Facts: from the TC (human, apiDb, smoke, candidate), the data
 * look (data: ready | prepare | missing; consumes: no | once), the code (implemented: yes | partly | no; automated: none |
 * same | changed | no-hash; helper: yes | no; changing: yes | no) and the strategy (core: yes | no);
 * special: — | visual | race | risk | ai | one-time. devTest: covered = every form validation point of the TC is proven by a
 * developer unit / integration test (forms.mjs) — never for a smoke, journey or main positive case (neverLeftOut).
 * T3: a TC that consumes data which cannot be prepared again never goes through 5.1 — straight to 5.2.
 */
export function route(f) {
  const r = (rule, skill, input, why) => ({ rule, skill, input, why });
  const t3 = (x) => (f.consumes === 'once' ? { ...x, skill: '5.2', t3: true, why: x.why + ' — straight to 5.2: its data cannot be prepared again, so 5.1 must not use it up' } : x);
  if (f.data === 'missing') return r(1, 'not-run', 'TC + data look', 'data missing and no way to create it is known');
  if (f.implemented === 'no') return r(2, 'pending', 'code', 'area not implemented — pending implementation, never a bug');
  if (f.special === 'visual') return r(3, 'person', 'TC', 'needs visual or exploratory judgement');
  if (f.human) return r(4, '13', 'TC', '[HUMAN] step — skill 13 up to that step, then a person');
  if (f.automated === 'same') return r(5, 'lead', 'automation map', 'automated test exists and the TC did not change — re-run by the lead');
  if (f.devTest === 'covered') return r('5a', 'dev-covered', 'developer tests', 'every point it checks is covered by a developer test (read, not run)');
  if (f.automated === 'changed') return t3(r(6, '5.1>5.2', 'automation map', 'automated test exists but the TC changed — validate, then update the test'));
  if (f.automated === 'no-hash') return r(7, '5.2', 'automation map', 'automated test exists with no saved hash — 5.2 checks it against the TC');
  if (f.apiDb) return f.helper === 'yes' ? r(8, '5.2', 'TC + code', '[API] / [DB] step and the project has a helper') : r(8, 'listed', 'TC + code', '[API] / [DB] step and no helper in the project');
  if (f.changing === 'yes') return r(9, '13', 'code', 'the area is still changing — by CLI now, automate when stable');
  if (f.core === 'yes') return t3(r(10, '5.1>5.2', 'strategy', 'the strategy names the area core regression'));
  if (f.smoke) return r(11, '13', 'TC', 'smoke with no automated test — first group');
  if (f.special === 'race') return f.helper === 'yes' ? r(12, '5.2', 'code', 'real race — API-level script') : r(12, '13', 'code', 'real race and no API client — run twice by CLI');
  if (['risk', 'ai', 'one-time'].includes(f.special)) return r(13, '13', 'TC + code', 'risk sequence, AI reply or one-time check — session model');
  if (f.candidate) return t3(r(14, '5.1>5.2', 'TC + strategy', 'stable and worth repeating — validate, then automate'));
  return r(15, '13', 'TC', 'not an automation candidate');
}
export const GROUP_SKILLS = ['13', '5.2', '5.1>5.2', 'lead'];
export const LISTED_SKILLS = ['not-run', 'pending', 'person', 'listed', 'not-selected', 'dev-covered'];
const norm = (v, d) => { const s = String(v ?? '').trim().toLowerCase(); return s === '' || s === DASH || s === '-' ? d : s; };
export function factsOf(tc, row) {
  return {
    human: tc.human, apiDb: tc.api || tc.db, smoke: tc.smoke, candidate: tc.candidate,
    data: norm(row.get('Data'), 'ready'), implemented: norm(row.get('Implemented'), 'yes'), automated: norm(row.get('Automated'), 'none'), helper: norm(row.get('Helper'), 'no'),
    changing: norm(row.get('Area changing'), 'no'), core: norm(row.get('Core regression'), 'no'), special: norm(row.get('Special'), DASH), consumes: norm(row.get('Consumes'), 'no'),
    devTest: /^covered\b/.test(norm(row.get('Dev test'), 'none')) && !neverLeftOut(tc) ? 'covered' : 'none',
  };
}

// ---------------------------------------------------------------------------------------------------- the run plan
export function parsePlan(input) {
  const text = lf(input); const head = headKeys(text.split(/^## /m)[0]);
  const tbl = (re) => firstTable(section(text, 2, re));
  const g = tbl(/^Groups\b/); const r = tbl(/^Routing\b/); const n = tbl(/^Not run\b/); const d = tbl(/^Data\b/); const jt = tbl(/^Journeys\b/);
  const rowsOf = (re) => { const t = tbl(re); return t ? t.rows : []; };
  const list = (v) => { const s = String(v ?? '').trim(); return s === '' || s === DASH ? [] : s.split(/\s*,\s*/).filter(Boolean); };
  return {
    text, head, scope: /changed only/i.test(head.Scope || '') ? 'changed' : 'everything', sameAccountProven: /^proven/i.test(head['Same account in two browsers'] || ''),
    groups: (g ? g.rows : []).map((x) => ({ name: x.get('Group'), doc: norm(x.get('Doc'), 'main'), skill: x.get('Skill'), model: norm(x.get('Model'), DASH), lane: x.get('Lane'), after: list(x.get('Runs after')), tcs: idsIn(x.get('TCs')), limit: x.get('Time limit'), reason: x.get('Reason') })),
    routing: (r ? r.rows : []).map((x) => ({ doc: norm(x.get('Doc'), 'main'), id: x.get('TC-ID'), rule: x.get('Rule'), skill: x.get('Skill'), group: x.get('Group'), reason: x.get('Reason'), row: x })),
    notRun: (n ? n.rows : []).map((x) => ({ doc: norm(x.get('Doc'), 'main'), id: x.get('TC-ID'), why: x.get('Why'), needs: x.get('Needs') })),
    data: (d ? d.rows : []).map((x) => ({ doc: norm(x.get('Doc'), 'main'), item: x.get('Item'), state: x.get('State'), way: x.get('Way'), records: Number(x.get('Records')) || 1 })),
    tasks: tbl(/^Tasks\b/), hasAdditional: section(text, 2, /^Additional test cases\b/) != null, hasStrategyCheck: section(text, 2, /^Strategy check\b/) != null,
    additional: rowsOf(/^Additional test cases\b/).filter((x) => TC_ID.test(x.get('TC-ID'))).map((x) => ({ id: x.get('TC-ID').match(TC_ID)[0], title: x.get('Title'), foundBy: x.get('Found by'), evidence: x.get('Code evidence') })),
    strategyCheck: rowsOf(/^Strategy check\b/).map((x) => ({ row: x.get('Strategy row'), asks: x.get(/^What it asks/i), here: x.get(/^In this plan/i), result: x.get('Result') })),
    updates: rowsOf(/^Proposed strategy updates\b/).filter((x) => /^U-\d+$/.test(x.get('ID'))).map((x) => ({ id: x.get('ID'), section: x.get('Section'), row: x.get('Row'), column: x.get('Column'), now: x.get('Now'), proposed: x.get('Proposed'), why: x.get(/^Why/i) })),
    journeys: (jt ? jt.rows : []).map((x) => ({ id: x.get('Journey'), doc: norm(x.get('Doc'), ''), state: norm(x.get('State'), ''), ready: norm(x.get('Ready'), 'no'), run: norm(x.get('Run'), 'ask'), group: x.get('Group') })),
  };
}
/** Time limit of a group from its step count (tuned in the trial). */
export function groupTimeLimit(steps, skill) {
  const [base, per] = skill === '13' ? [8, 40] : skill === '5.2' ? [12, 45] : skill === '5.1>5.2' ? [18, 70] : [5, 10];
  return base * 60000 + per * 1000 * steps;
}
/** Records lane C must prepare for one data item: readers share ONE record, every group that changes it gets its own. */
export function dataPlan(groups) {
  const items = new Map();
  for (const g of groups) for (const d of g.data) { const e = items.get(g.doc + '#' + d) || { doc: g.doc, item: d, readers: [], changers: [] }; (g.changes.includes(d) ? e.changers : e.readers).push(g.name); items.set(g.doc + '#' + d, e); }
  return [...items.values()].map((e) => ({ ...e, records: (e.readers.length ? 1 : 0) + e.changers.length, preparations: 1 }));
}
/**
 * Checks a run plan against the documents it plans. `docs`: { key: parsed TC document }. `ledgers`: { key: ledger Map }.
 * A plan with a problem is refused (`ok: false`).
 */
export function checkPlan(plan, docs, { stepCap = STEP_CAP, ledgers = {}, users = {}, root = null, approved = false } = {}) {
  const problems = []; const P = (code, message, extra = {}) => problems.push({ code, message, ...extra });
  const key = (doc, id) => doc + '#' + id;
  const groupOf = new Map(); const groups = [];
  const names = new Set();
  for (const g of plan.groups) {
    if (!g.name || names.has(g.name)) P('group-name', 'group "' + g.name + '" is missing a name or named twice'); names.add(g.name);
    if (g.tcs.length && !GROUP_SKILLS.includes(g.skill)) P('group-skill', 'group ' + g.name + ': skill "' + g.skill + '" cannot run test cases (use ' + GROUP_SKILLS.join(' · ') + ')', { groups: [g.name] });
    const doc = docs[g.doc];
    if (g.tcs.length && !doc) { P('unknown-doc', 'group ' + g.name + ' names the document "' + g.doc + '", which was not given', { groups: [g.name] }); continue; }
    const tcs = [];
    for (const id of g.tcs) {
      const tc = doc.byId.get(id);
      if (!tc) { P('unknown-tc', 'group ' + g.name + ': ' + id + ' is not in the document "' + g.doc + '"', { groups: [g.name], tcs: [id] }); continue; }
      if (groupOf.has(key(g.doc, id))) P('tc-in-two-groups', id + ' is in group ' + groupOf.get(key(g.doc, id)) + ' and in group ' + g.name + ' — every test case runs once', { tcs: [id], groups: [groupOf.get(key(g.doc, id)), g.name] });
      groupOf.set(key(g.doc, id), g.name); tcs.push(tc);
    }
    const steps = tcs.reduce((a, t) => a + t.steps, 0);
    const changing = tcs.filter((t) => t.dataEffect !== 'read-only');
    groups.push({ name: g.name, doc: g.doc, skill: g.skill, model: g.model, lane: g.lane, after: g.after, tcs: tcs.map((t) => t.id), steps, accounts: uniq(tcs.flatMap((t) => t.accounts)), data: uniq(tcs.flatMap((t) => t.data)), changes: uniq(changing.flatMap((t) => t.data)), changesData: changing.length > 0, smoke: tcs.filter((t) => t.smoke).map((t) => t.id), timeLimitMs: groupTimeLimit(steps, g.skill), writesCode: g.skill === '5.2' || g.skill === '5.1>5.2' });
    if (steps > stepCap) P('group-over-step-cap', 'group ' + g.name + ' has ' + steps + ' steps — the cap is ' + stepCap + '; split it into two groups of the same lane', { groups: [g.name] });
    for (const a of g.after) if (!plan.groups.some((x) => x.name === a) && a !== 'GATE') P('unknown-runs-after', 'group ' + g.name + ' runs after "' + a + '", which is not a group', { groups: [g.name] });
  }
  // routing: every TC has one row, the rule and the skill are the ones the facts give, and it sits where the row says
  const routed = new Map(); const notRun = new Set(plan.notRun.map((x) => key(x.doc, x.id)));
  for (const x of plan.routing) { if (routed.has(key(x.doc, x.id))) P('routing-row-twice', x.id + ' has two Routing rows', { tcs: [x.id] }); routed.set(key(x.doc, x.id), x); }
  const counts = { tcs: 0, grouped: 0, notRun: 0, notSelected: 0 }; const rules = {};
  for (const [dk, doc] of Object.entries(docs)) for (const tc of doc.tcs) {
    counts.tcs++; const k = key(dk, tc.id); const x = routed.get(k); const g = groupOf.get(k);
    if (!x) { P('routing-row-missing', tc.id + ' (' + dk + ') has no Routing row — every test case of the document is planned or listed', { tcs: [tc.id] }); continue; }
    if (norm(x.skill, '') === 'not-selected') {
      counts.notSelected++;
      const led = (ledgers[dk] || new Map()).get(tc.id);
      if (plan.scope !== 'changed') P('not-selected-in-full-run', tc.id + ' is "not-selected" but the plan\'s scope is everything', { tcs: [tc.id] });
      if (tc.smoke) P('smoke-not-selected', tc.id + ' is a smoke case — smoke always runs', { tcs: [tc.id] });
      if (ledgers[dk] && (!led || led.result !== 'PASS')) P('not-selected-without-a-pass', tc.id + ' has no passed execution in the ledger — only a case that passed and is not affected may be left out', { tcs: [tc.id] });
      if (g) P('not-selected-in-a-group', tc.id + ' is "not-selected" but sits in group ' + g, { tcs: [tc.id] });
      continue;
    }
    const exp = route(factsOf(tc, x.row)); rules[exp.rule] = (rules[exp.rule] || 0) + 1;
    if (String(x.rule).trim() !== String(exp.rule) || norm(x.skill, '') !== exp.skill.toLowerCase()) P('routing-mismatch', tc.id + ': the plan says rule ' + x.rule + ' → ' + x.skill + ', the facts give rule ' + exp.rule + ' → ' + exp.skill + ' (' + exp.why + ')', { tcs: [tc.id], expected: exp });
    if (norm(x.skill, '') === 'dev-covered') {
      const cell = String(x.row.get('Dev test')); const named = /^covered:\s*(.+?)\s+›\s+\S/i.exec(cell.replace(/`/g, ''));
      if (neverLeftOut(tc)) P('must-run-case-left-out', tc.id + ' cannot be left out: ' + neverLeftOut(tc), { tcs: [tc.id] });
      if (!named) P('dev-covered-without-a-test', tc.id + ' is "dev-covered" but its "Dev test" cell names no test (form: "covered: file › test name")', { tcs: [tc.id] });
      else if (root && !exists(path.resolve(root, named[1]))) P('dev-test-missing', tc.id + ': the developer test file ' + named[1] + ' does not exist — the case must run', { tcs: [tc.id] });
    }
    if (LISTED_SKILLS.includes(exp.skill)) {
      counts.notRun++; if (exp.skill === 'dev-covered') counts.devCovered = (counts.devCovered || 0) + 1;
      if (g) P('listed-tc-in-a-group', tc.id + ' is listed (' + exp.skill + ') and must not be in group ' + g, { tcs: [tc.id] });
      if (!notRun.has(k)) P('not-run-row-missing', tc.id + ' is not run (' + exp.why + ') — it needs a row in "Not run"', { tcs: [tc.id] });
    } else {
      counts.grouped++;
      const grp = groups.find((y) => y.name === g);
      if (!g) P('tc-in-no-group', tc.id + ' (' + dk + ') is in no group — rule ' + exp.rule + ' sends it to ' + exp.skill, { tcs: [tc.id] });
      else if (grp && grp.skill !== exp.skill) P(exp.t3 && grp.skill === '5.1>5.2' ? 'consumed-data-in-5.1' : 'group-skill-mismatch', tc.id + ' is in group ' + g + ' (' + grp.skill + ') but rule ' + exp.rule + ' sends it to ' + exp.skill + (exp.t3 ? ' — its data cannot be prepared again, so it must skip 5.1' : ''), { tcs: [tc.id], groups: [g] });
      if (grp && exp.rule === 13 && !['session', 'opus'].includes(grp.model)) P('risk-case-on-a-cheaper-model', tc.id + ' is a risk / AI-reply / one-time case — group ' + g + ' must run on the session model, not "' + grp.model + '"', { tcs: [tc.id], groups: [g] });
      if (String(x.group).trim() !== String(g || '').trim() && g) P('routing-group-differs', tc.id + ': the Routing row says group ' + x.group + ', the Groups table puts it in ' + g, { tcs: [tc.id] });
    }
  }
  for (const k of routed.keys()) { const [dk, id] = k.split('#'); if (!docs[dk] || !docs[dk].byId.has(id)) P('routing-unknown-tc', id + ' (' + dk + ') has a Routing row but is not in the document', { tcs: [id] }); }
  // what must never run at the same time
  const afterAll = (g, seen = new Set()) => { for (const a of g.after) if (!seen.has(a)) { seen.add(a); const x = groups.find((y) => y.name === a); if (x) afterAll(x, seen); } return seen; };
  const parallel = (a, b) => !afterAll(a).has(b.name) && !afterAll(b).has(a.name);
  for (const g of groups) if (afterAll(g).has(g.name)) P('runs-after-loop', 'group ' + g.name + ' waits for itself through "Runs after"', { groups: [g.name] });
  const dp = dataPlan(groups);
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    const a = groups[i]; const b = groups[j]; if (!a.tcs.length || !b.tcs.length || !parallel(a, b)) continue;
    const pair = { groups: [a.name, b.name] };
    if (a.doc === b.doc) for (const d of a.data.filter((x) => b.data.includes(x))) {
      if (!a.changes.includes(d) && !b.changes.includes(d)) continue;
      const need = dp.find((e) => e.doc === a.doc && e.item === d).records; const have = (plan.data.find((e) => e.doc === a.doc && e.item === d) || { records: 1 }).records;
      if (have < need) P('shared-data-changed-in-parallel', 'groups ' + a.name + ' and ' + b.name + ' run in parallel and one of them changes ' + d + ' — give each changing group its own record (' + need + ' records, the plan has ' + have + ') or run one after the other', pair);
    }
    // one account can have another [A{n}] in another document: across documents the usernames are compared
    const user = (g, x) => { const u = (users[g.doc] || {})[x]; return u && !/^(unknown|—|-)$/i.test(u) ? u.toLowerCase() : null; };
    const acc = a.doc === b.doc ? a.accounts.filter((x) => b.accounts.includes(x)) : a.accounts.filter((x) => user(a, x) && b.accounts.some((y) => user(b, y) === user(a, x)));
    if (acc.length && (a.changesData || b.changesData)) P('account-shared-while-changing-data', 'groups ' + a.name + ' and ' + b.name + ' share the account ' + acc.join(', ') + ' and one of them changes data — run one after the other', pair);
    else if (acc.length && !plan.sameAccountProven) P('account-in-two-browsers-not-proven', 'groups ' + a.name + ' and ' + b.name + ' share the account ' + acc.join(', ') + ' in parallel, and the readiness look did not prove one account in two browsers', pair);
    if (a.writesCode && b.writesCode) P('two-automation-writers', 'groups ' + a.name + ' and ' + b.name + ' both write automation code in parallel — only one automation lane writes code', pair);
  }
  // journeys: confirmed by the tester, ready, and after everything that tests their specs
  const isJourney = (g) => !!(docs[g.doc] && docs[g.doc].head.Journey); const journeyGroups = groups.filter((g) => g.tcs.length && isJourney(g));
  for (const g of journeyGroups) {
    const id = (/E2E-\d+/.exec(docs[g.doc].head.Journey) || [])[0]; const row = plan.journeys.find((x) => x.id === id && x.doc === g.doc); const pair = { groups: [g.name] };
    if (!row) { P('journey-row-missing', 'group ' + g.name + ' runs ' + id + ', which has no row in "Journeys"', pair); continue; }
    if (!['yes', 'after this run'].includes(row.ready)) P('journey-not-ready', id + ' is not ready — it must not be in a group', pair);
    if (row.run === 'no' || (approved && row.run !== 'yes')) P('journey-not-confirmed', id + ': the tester did not say yes to it — take its group out of the plan', pair);
    if (g.smoke.length) P('journey-is-smoke', id + ' is marked Smoke: a journey never counts in the smoke gate', pair);
    for (const o of groups) {
      if (o === g || !o.tcs.length) continue; const before = afterAll(g).has(o.name);
      if (isJourney(o)) { if (parallel(g, o)) P('journeys-in-parallel', 'journeys ' + g.name + ' and ' + o.name + ' run at the same time — one after the other', { groups: [g.name, o.name] }); continue; }
      const last = groups.every((x) => x === o || !x.tcs.length || afterAll(o).has(x.name));
      if (!before && !last) P('journey-too-early', 'journey group ' + g.name + ' must run after group ' + o.name + ' (only a case that may stop the application runs later, last and alone)', { groups: [g.name, o.name] });
    }
  }
  const gate = { lead: groups.filter((g) => g.skill === 'lead').flatMap((g) => g.smoke.map((id) => g.doc + '#' + id)), cli: groups.filter((g) => g.skill === '13').flatMap((g) => g.smoke.map((id) => g.doc + '#' + id)), outside: groups.filter((g) => g.writesCode).flatMap((g) => g.smoke.map((id) => g.doc + '#' + id)) };
  gate.kind = gate.lead.length + gate.cli.length === 0 ? 'no gate' : gate.cli.length === 0 ? "the lead's re-runs alone" : "the lead's re-runs and the skill 13 smoke group";
  return { ok: problems.length === 0, problems, counts, rules, groups: groups.map((g) => ({ ...g, parallelWith: groups.filter((o) => o !== g && o.tcs.length && g.tcs.length && parallel(g, o)).map((o) => o.name) })), dataPlan: dp, gate };
}

// ------------------------------------------------------------------------------------- the ledger and the selection
export const LEDGER_HEADER = '| TC-ID | Last executed in | Phase | Commit | Result | Automation hash |';
export function parseLedger(text) {
  const t = text == null ? null : firstTable(section(lf(text), 2, /^Test cases\b/) ?? lf(text)); const m = new Map();
  for (const r of t ? t.rows : []) m.set(r.get('TC-ID'), { run: r.get('Last executed in'), phase: r.get('Phase'), commit: r.get('Commit'), result: r.get('Result'), hash: r.get('Automation hash') });
  return m;
}
export function writeLedger(feature, map, order) {
  const ids = uniq([...order, ...map.keys()]).filter((id) => map.has(id));
  return ['# TC Ledger — ' + feature, '', 'Written by skill 4 after each run. One row per test case: its last REAL execution. A case that was not selected,', 'skipped or not run keeps its row — "not selected" is never a reason to select it.', '', '## Test cases', '', LEDGER_HEADER, '|---|---|---|---|---|---|',
    ...ids.map((id) => { const e = map.get(id); return '| ' + [id, e.run, e.phase, e.commit, e.result, e.hash].map(cellOf).join(' | ') + ' |'; }), ''].join('\n');
}
/**
 * Change-based selection (from run 2). `links`: Map requirement → code files (skill 10's implementation map);
 * `changedSince(commit)` → Set of changed files, or null when it cannot be known. A case that cannot be linked to code
 * counts as affected; smoke always runs; "not selected" never changes the ledger and never selects.
 */
export function selectTcs({ tcs, ledger, links = null, changedSince = () => null }) {
  const cache = new Map(); const since = (c) => { if (!cache.has(c)) cache.set(c, changedSince(c)); return cache.get(c); };
  return tcs.map((tc) => {
    const led = ledger.get(tc.id); const sel = (reason) => ({ id: tc.id, selected: true, reason });
    if (tc.smoke) return sel('smoke always runs');
    if (!led || !led.run || led.run === DASH) return sel('new — never executed');
    if (led.result !== 'PASS') return sel('last real result was ' + led.result + ' (' + led.run + ')');
    const files = links ? uniq(tc.requirement.split(/\s*[,;]\s*/).flatMap((r) => links.get(r) || [])) : [];
    if (!files.length) return sel('not linked to code — counts as affected');
    const changed = led.commit && led.commit !== DASH ? since(led.commit) : null;
    if (!changed) return sel('changes since ' + (led.commit || 'the last execution') + ' cannot be read — counts as affected');
    const hit = files.filter((f) => changed.has(posix(f)));
    if (hit.length) return sel('code changed since ' + led.run + ': ' + hit.slice(0, 3).join(', '));
    return { id: tc.id, selected: false, reason: 'passed in ' + led.run + (led.phase && led.phase !== DASH ? ' (phase ' + led.phase + ')' : '') + ', not affected by the change', phase: led.phase };
  });
}
export function parseLinks(text) {
  const m = new Map(); for (const t of tables(lf(text))) for (const r of t.rows) { const req = r.get(/^Requirement/i); const files = r.get(/^(Code )?files?$/i); if (req && files) for (const q of req.split(/\s*[,;]\s*/)) m.set(q, uniq([...(m.get(q) || []), ...files.split(/\s*[,;]\s*/).map((f) => posix(f.replace(/`/g, '').trim())).filter(Boolean)])); }
  return m;
}
export function gitChangedSince(repo) {
  return (commit) => { try { return new Set(execFileSync('git', ['-C', repo, 'diff', '--name-only', commit, 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((s) => posix(s.trim())).filter(Boolean)); } catch { return null; } };
}
/** Strategy priorities: plan section 5.1 Traceability — requirement id → { priority, core } (core = its row names regression or automation). */
export function parseStrategy(text) {
  const t = firstTable(section(lf(text), 3, /^5\.1\b/)); const m = new Map();
  for (const r of t ? t.rows : []) for (const q of r.get(/^Requirement IDs?$/i).split(/\s*[,;]\s*/).filter(Boolean)) m.set(q, { priority: r.get('Priority'), core: /regression|automation/i.test(r.line) });
  return m;
}

// ------------------------------------------------------------------------------------------------ the smoke gate
/**
 * ONE gate, computed by the lead: over every smoke TC that has a verdict before automation is written — the lead's own
 * re-runs of automated smoke and the skill 13 smoke group. `entries`: [{ id, status, classification }].
 */
export function smokeGate(entries, pct = SMOKE_GATE_PCT) {
  const counted = entries.filter((e) => e.status === 'PASS' || e.status === 'FAIL');
  if (!counted.length) return { verdict: 'no gate', failPct: null, counted: 0, failed: 0, action: 'no smoke TC has a verdict — all lanes start, script writing does not wait' };
  const failed = counted.filter((e) => e.status === 'FAIL'); const failPct = Math.round((100 * failed.length) / counted.length);
  if (failPct <= pct) return { verdict: 'passed', failPct, counted: counted.length, failed: failed.length, action: 'no action needed' };
  const open = failed.filter((e) => !e.classification || e.classification === DASH);
  if (open.length) return { verdict: 'classify first', failPct, counted: counted.length, failed: failed.length, unclassified: open.map((e) => e.id), action: 'one 5.2 worker classifies the failed re-runs, then the gate decides' };
  const bugs = failed.filter((e) => e.classification === 'app_bug').length;
  return bugs * 2 > failed.length ? { verdict: 'stopped', failPct, counted: counted.length, failed: failed.length, appBugs: bugs, action: 'run stopped — smoke fails above ' + pct + '%, mostly application bugs' }
    : { verdict: 'passed', failPct, counted: counted.length, failed: failed.length, appBugs: bugs, action: 'above ' + pct + '% but the failures are mostly not application bugs — the run continues, the failures are reported' };
}

// ------------------------------------------------------------------------------------------------- the run status
export const GROUP_STATES = ['waiting', 'running', 'done', 'stopped — time limit', 'stopped — smoke gate', 'failed'];
const RESUMABLE = /^(group time limit reached|run stopped|worker failed|no result returned)/i;
const STATUS_G = ['Group', 'Doc', 'Skill', 'State', 'Report folder', 'Started', 'Finished', 'Tokens', 'Duration', 'Note'];
const STATUS_T = ['Doc', 'TC-ID', 'Group', 'Smoke', 'Result', 'Classification', 'Note'];
export const mdTable = (cols, rows) => ['| ' + cols.join(' | ') + ' |', '|' + cols.map(() => '---').join('|') + '|', ...rows.map((r) => '| ' + cols.map((c) => cellOf(r[c])).join(' | ') + ' |')];
export function parseStatus(input) {
  const text = lf(input); const g = firstTable(section(text, 2, /^Groups\b/)); const t = firstTable(section(text, 2, /^Test cases\b/));
  const obj = (cols, r) => Object.fromEntries(cols.map((c) => [c, r.get(c) || DASH]));
  return { head: headKeys(text.split(/^## /m)[0]), groups: (g ? g.rows : []).map((r) => obj(STATUS_G, r)), tcs: (t ? t.rows : []).map((r) => obj(STATUS_T, r)) };
}
export function writeStatus(st) {
  return ['# Run Status — ' + (st.head.Feature || st.head.Story || 'run'), ...Object.entries(st.head).map(([k, v]) => '**' + k + ':** ' + v), '', '## Groups', '', ...mdTable(STATUS_G, st.groups), '', '## Test cases', '', ...mdTable(STATUS_T, st.tcs), ''].join('\n');
}
export function initStatus(plan, docs, { now = new Date().toISOString() } = {}) {
  const tcs = [];
  for (const [dk, doc] of Object.entries(docs)) for (const tc of doc.tcs) { const g = plan.groups.find((x) => x.doc === dk && x.tcs.includes(tc.id)); const r = plan.routing.find((x) => x.doc === dk && x.id === tc.id); const nr = plan.notRun.find((x) => x.doc === dk && x.id === tc.id);
    tcs.push({ Doc: dk, 'TC-ID': tc.id, Group: g ? g.name : DASH, Smoke: tc.smoke ? 'YES' : 'NO', Result: g ? DASH : 'NOT_RUN', Classification: DASH, Note: g ? DASH : r && norm(r.skill, '') === 'not-selected' ? 'not selected: ' + (r.reason || 'passed earlier, not affected by the change') : r && norm(r.skill, '') === 'dev-covered' ? 'covered by developer test ' + String(r.row.get('Dev test')).replace(/^covered:\s*/i, '') + ' (read, not run)' : nr ? nr.why : 'in no group of this run' }); }
  return { head: { Feature: plan.head.Feature || DASH, Run: plan.head.Run || '1', Plan: plan.head.Plan || DASH, State: 'running', Updated: now },
    groups: plan.groups.map((g) => ({ Group: g.name, Doc: g.doc, Skill: g.skill, State: 'waiting', 'Report folder': DASH, Started: DASH, Finished: DASH, Tokens: DASH, Duration: DASH, Note: DASH })), tcs };
}
/** One change to the status. Finished cases keep their result; a stopped group leaves NOT_RUN rows that --resume selects. */
export function applyStatus(st, ch, { now = new Date().toISOString() } = {}) {
  const problems = [];
  if (ch.group) {
    const g = st.groups.find((x) => x.Group === ch.group);
    if (!g) problems.push({ code: 'unknown-group', message: 'no group "' + ch.group + '" in the status' });
    else {
      if (ch.state) { if (!GROUP_STATES.includes(ch.state)) problems.push({ code: 'unknown-state', message: 'state "' + ch.state + '" is not one of ' + GROUP_STATES.join(' · ') }); else { g.State = ch.state; if (ch.state === 'running' && g.Started === DASH) g.Started = now; if (ch.state !== 'running' && ch.state !== 'waiting') g.Finished = now; } }
      if (ch.folder) g['Report folder'] = posix(ch.folder);
      if (ch.tokens != null) g.Tokens = String(ch.tokens);
      if (ch.durationMs != null) g.Duration = String(ch.durationMs);
      if (ch.note) g.Note = ch.note;
      const reason = ch.state === 'stopped — time limit' ? 'group time limit reached' : ch.state === 'stopped — smoke gate' ? 'run stopped: smoke gate' : ch.state === 'failed' ? 'worker failed' : null;
      if (reason) for (const t of st.tcs) if (t.Group === g.Group && t.Result === DASH) { t.Result = 'NOT_RUN'; t.Note = reason; }
    }
  }
  for (const [id, v] of Object.entries(ch.results || {})) {
    const t = st.tcs.find((x) => x['TC-ID'] === id && (!ch.doc || x.Doc === ch.doc));
    if (!t) { problems.push({ code: 'unknown-tc', message: id + ' is not in the status' }); continue; }
    const [status, cls] = v && typeof v === 'object' ? [v.status, v.classification] : String(v).split(':');
    t.Result = status; t.Classification = cls || DASH; if (t.Note !== DASH && RESUMABLE.test(t.Note)) t.Note = DASH;
    if (v && v.note) t.Note = v.note;
  }
  if (ch.runState) st.head.State = ch.runState;
  if (ch.dataState) st.head['Data preparation'] = ch.dataState;
  st.head.Updated = now;
  return { ok: problems.length === 0, problems };
}
export function readStatus(st) {
  const unfinished = st.tcs.filter((t) => t.Group !== DASH && (t.Result === DASH || (t.Result === 'NOT_RUN' && RESUMABLE.test(t.Note))));
  const smoke = st.tcs.filter((t) => t.Smoke === 'YES' && t.Group !== DASH).map((t) => ({ id: t.Doc + '#' + t['TC-ID'], status: t.Result, classification: t.Classification, skill: (st.groups.find((g) => g.Group === t.Group) || {}).Skill }));
  const num = (v) => (v === DASH || v === '' || isNaN(Number(v)) ? 0 : Number(v));
  return { state: st.head.State, groups: st.groups, counts: st.tcs.reduce((a, t) => { a[t.Result] = (a[t.Result] || 0) + 1; return a; }, {}),
    unfinished: unfinished.map((t) => ({ doc: t.Doc, id: t['TC-ID'], group: t.Group, note: t.Note })), finished: st.tcs.length - unfinished.length,
    smokeGate: smokeGate(smoke.filter((e) => e.skill === 'lead' || e.skill === '13')), smokeOutsideGate: smoke.filter((e) => e.skill !== 'lead' && e.skill !== '13').map((e) => e.id),
    tokens: st.groups.reduce((a, g) => a + num(g.Tokens), 0), durationMs: st.groups.reduce((a, g) => a + num(g.Duration), 0) };
}

// ------------------------------------------------------------------------------- reading what the groups returned
const RESULT_STATES = ['PASS', 'FAIL', 'INCOMPLETE', 'SKIP', 'NOT_RUN'];
const isPartial = (s) => /^PARTIAL\b/.test(String(s));
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const exists = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const linkTarget = (v) => { const m = /\]\(([^)]+)\)/.exec(String(v ?? '')); const s = (m ? m[1] : String(v ?? '')).trim(); return !s || s === DASH || /^none\b/i.test(s) ? null : s; };
/** Bug entries of a BUG-REPORT file in either shape (one field per bullet, or several joined with " · " as 5.2 writes them). */
export function parseBugs(input) {
  if (input == null) return [];
  return lf(input).split(/^(?=### BUG-\d+)/m).filter((e) => /^### BUG-\d+/.test(e)).map((raw) => {
    const text = raw.replace(/\n+$/, ''); const h = /^### (BUG-\d+)(?: — (.*))?$/m.exec(text); const fields = {};
    for (const l of text.split('\n')) if (/^- \*\*/.test(l)) for (const part of l.slice(2).split(/ · (?=\*\*)/)) { const m = /^\*\*([^*]+?):\*\*\s*(.*)$/.exec(part); if (m) fields[m[1].trim()] = m[2].trim(); }
    const sub = (name) => { const lines = text.split('\n'); const s = lines.findIndex((l) => l.startsWith('- **' + name + ':**')); const out = []; if (s >= 0) for (let i = s + 1; i < lines.length && /^\s+\S/.test(lines[i]); i++) out.push(lines[i].trim()); return out; };
    return { id: h[1], title: (h[2] || '').trim(), fields, steps: sub('Steps to reproduce').map((s) => s.replace(/^\d+\.\s*/, '')), history: sub('History').map((s) => s.replace(/^- /, '')), text };
  });
}
export function parsePlaywrightResults(jsonText, file) {
  const out = []; const j = JSON.parse(jsonText);
  const walk = (s) => {
    for (const sp of s.specs || []) { const id = (/\[(TC-\d+[a-z]?)\]/.exec(sp.title) || [])[1] || null; for (const t of sp.tests || []) { const rs = t.results || []; const last = rs[rs.length - 1]; out.push({ tc: id, title: sp.title, spec: sp.file, project: t.projectName, outcome: t.status, status: last ? last.status : 'skipped', durationMs: Math.round(rs.reduce((a, r) => a + (r.duration || 0), 0)), retries: Math.max(0, rs.length - 1), file }); } }
    for (const c of s.suites || []) walk(c);
  };
  for (const s of j.suites || []) walk(s);
  return out;
}
const entriesByTc = (files) => { const m = new Map(); const bad = []; for (const f of files) { try { for (const e of parsePlaywrightResults(fs.readFileSync(f.abs, 'utf8'), f.rel)) if (e.tc) m.set(e.tc, [...(m.get(e.tc) || []), e]); } catch { bad.push(f.rel); } } return { m, bad }; };
const pwVerdict = (list) => (!list || !list.length ? null : list.every((e) => e.status === 'skipped') ? 'SKIP' : list.filter((e) => e.status !== 'skipped').every((e) => e.status === 'passed') ? 'PASS' : 'FAIL');
const empty = (kind, folder, note) => ({ kind, folder, ok: false, note, results: new Map(), bugs: [], deviations: [], readiness: [], rechecks: new Map(), durationMs: 0 });

/** A skill 13 group folder (unattended `report_folder`: results_root "."), phase numbers local to the folder. */
export function readGroup13(folder, feature) {
  const mdPath = path.join(folder, 'TEST-RUN-REPORT-' + feature + '.md');
  const runs = fs.existsSync(path.join(folder, '.runs')) ? fs.readdirSync(path.join(folder, '.runs')).map((f) => /^phase-(\d+)\.json$/.exec(f)).filter(Boolean).sort((a, b) => Number(b[1]) - Number(a[1])) : [];
  if (!exists(mdPath) && !runs.length) return empty('13', folder, 'no report in the group folder');
  const md = exists(mdPath) ? readText(mdPath) : ''; const g = { kind: '13', folder, ok: true, results: new Map(), bugs: [], deviations: [], readiness: [], rechecks: new Map(), durationMs: 0, phase: runs.length ? Number(runs[0][1]) : 1 };
  const phaseText = md.split(/^(?=## Phase \d+)/m).filter((s) => /^## Phase \d+/.test(s)).pop() || md;
  const skips = new Map(); for (const r of (firstTable(section(phaseText, 3, /^Skips and residual failures/)) || { rows: [] }).rows) skips.set(r.get('TC-ID'), r.get('Reason'));
  const abs = (p) => (p ? path.join(folder, p) : null);
  if (runs.length) {
    const run = JSON.parse(fs.readFileSync(path.join(folder, '.runs', runs[0][0]), 'utf8')); g.durationMs = run.total_duration_ms || 0; g.started = run.started_at; g.environment = typeof run.environment === 'string' ? run.environment : (run.environment || {}).name;
    for (const r of run.results || []) g.results.set(r.tc_id, { status: r.status, classification: r.classification || DASH, durationMs: r.duration_ms || 0, evidence: abs(r.evidence_screenshot), failure: abs(r.failure_screenshot), evidenceRel: r.evidence_screenshot || null, failureRel: r.failure_screenshot || null, variants: r.variants || [], reason: skips.get(r.tc_id) || null, note: r.error_message || null });
  } else {
    const t = firstTable(section(phaseText, 3, /^Results\b/));
    for (const r of t ? t.rows : []) { const ev = [...r.get('Evidence').matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]); g.results.set(r.get(/^TC-?ID$/i), { status: r.get('Status'), classification: r.get('Classification') || DASH, durationMs: 0, evidence: abs(ev[0]), failure: abs(ev[1]), evidenceRel: ev[0] || null, failureRel: ev[1] || null, variants: [], reason: skips.get(r.get(/^TC-?ID$/i)) || null }); }
  }
  g.deviations = bullets(section(phaseText, 3, /^Deviations\b/)).filter((b) => !/^none$/i.test(b));
  for (const d of g.deviations) { const m = /^(TC-\d+[a-z]?) re-check: (reproduced|not reproduced)/i.exec(d); if (m) g.rechecks.set(m[1], m[2].toLowerCase()); }
  g.readiness = ((firstTable(section(phaseText, 3, /^Test-data readiness/)) || { rows: [] }).rows).map((r) => r.line);
  const bugPath = path.join(folder, 'BUG-REPORT-' + feature + '.md'); g.bugs = exists(bugPath) ? parseBugs(readText(bugPath)) : [];
  return g;
}
/** A 5.2 group folder: its own report shape (`## Run {n}`), its bug file and the Playwright result files it lists. */
export function readGroup52(folder, feature, root) {
  const mdPath = path.join(folder, 'TEST-RUN-REPORT-' + feature + '.md');
  if (!exists(mdPath)) return empty('5.2', folder, 'no report in the group folder');
  const md = readText(mdPath); const run = md.split(/^(?=## Run \d+)/m).filter((s) => /^## Run \d+/.test(s)).pop() || md;
  const g = { kind: '5.2', folder, ok: true, results: new Map(), bugs: [], deviations: [], readiness: [], rechecks: new Map(), durationMs: 0, runNo: Number((/^## Run (\d+)/.exec(run) || [])[1] || 1) };
  const sec = (re) => section(run, 2, re);
  const files = bullets(sec(/^Result files\b/)).map((b) => (b.replace(/`/g, '').match(/^\S+\.json\b/) || [])[0]).filter(Boolean).map((rel) => ({ rel: posix(rel), abs: path.isAbsolute(rel) ? rel : path.join(root, rel) }));
  g.resultFiles = files.map((f) => f.rel); g.missingResultFiles = files.filter((f) => !exists(f.abs)).map((f) => f.rel);
  const { m: entries, bad } = entriesByTc(files.filter((f) => exists(f.abs))); g.unreadableResultFiles = bad;
  const skipped = new Map(); for (const r of (firstTable(sec(/^Manual and skipped\b/)) || { rows: [] }).rows) if (TC_ID.test(r.get('TC-ID'))) skipped.set(r.get('TC-ID'), r.get('Reason'));
  const t = firstTable(sec(/^Results\b/));
  for (const r of t ? t.rows : []) {
    const id = r.get(/^TC-?ID$/i); if (!TC_ID.test(id)) continue;
    const st = r.get('Status').toUpperCase(); const note = r.get(/^Note/i); const list = entries.get(id) || [];
    const status = st === 'MANUAL' ? 'NOT_RUN' : st;
    g.results.set(id, { status, classification: r.get('Classification') || DASH, durationMs: list.reduce((a, e) => a + e.durationMs, 0), entries: list, entryVerdict: pwVerdict(list), test: r.get('Test'), reason: st === 'MANUAL' ? 'manual: ' + (skipped.get(id) || note || 'needs a person') : skipped.get(id) || (status !== 'PASS' && note !== DASH ? note : null), note: note === DASH ? null : note, flaky: list.some((e) => e.outcome === 'flaky') });
  }
  g.durationMs = [...g.results.values()].reduce((a, r) => a + r.durationMs, 0);
  const env = /\*\*Environment:\*\*\s*([^·\n]+)/.exec(run); g.environment = env ? env[1].trim() : null;
  g.deviations = bullets(sec(/^Deviations\b/)).filter((b) => !/^none$/i.test(b));
  const bugPath = path.join(folder, 'BUG-REPORT-' + feature + '.md'); g.bugs = exists(bugPath) ? parseBugs(readText(bugPath)) : [];
  return g;
}
/** The lead's own re-runs: a folder that holds Playwright result files only. */
export function readLeadGroup(folder, root) {
  if (!fs.existsSync(folder)) return empty('lead', folder, 'no result folder');
  const files = fs.readdirSync(folder).filter((f) => f.endsWith('.json')).sort().map((f) => ({ abs: path.join(folder, f), rel: posix(path.relative(root, path.join(folder, f))) }));
  const { m, bad } = entriesByTc(files); const g = { kind: 'lead', folder, ok: files.length > 0, results: new Map(), bugs: [], deviations: [], readiness: [], rechecks: new Map(), durationMs: 0, resultFiles: files.map((f) => f.rel), missingResultFiles: [], unreadableResultFiles: bad };
  for (const [id, list] of m) { const v = pwVerdict(list); g.results.set(id, { status: v, classification: DASH, durationMs: list.reduce((a, e) => a + e.durationMs, 0), entries: list, entryVerdict: v, reason: v === 'FAIL' ? "failed in the lead's re-run" : v === 'SKIP' ? 'skipped by the test itself' : null, flaky: list.some((e) => e.outcome === 'flaky') }); }
  g.durationMs = [...g.results.values()].reduce((a, r) => a + r.durationMs, 0);
  return g;
}

// ------------------------------------------------------------------------------------------- the verdict checks
const words = (s) => new Set(String(s ?? '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3));
export function similarity(a, b) { const A = words(a); const B = words(b); if (!A.size || !B.size) return 0; let hit = 0; for (const w of A) if (B.has(w)) hit++; return hit / Math.min(A.size, B.size); }
/** What one group left behind, read in its own shape. The lead records the group folder; a worker's report is in its `report/` sub-folder. */
function readGroupOf(g, feature, root) {
  let f = g['Report folder'] === DASH ? null : (path.isAbsolute(g['Report folder']) ? g['Report folder'] : path.join(root, g['Report folder']));
  if (f && g.Skill !== 'lead' && !exists(path.join(f, 'TEST-RUN-REPORT-' + feature + '.md')) && fs.existsSync(path.join(f, 'report'))) f = path.join(f, 'report');
  return !f ? empty(g.Skill, null, 'no report folder recorded') : g.Skill === '13' ? readGroup13(f, feature) : g.Skill === 'lead' ? readLeadGroup(f, root) : readGroup52(f, feature, root);
}
/**
 * The results a finished or stopped group left in its folder, as `results` of one status change — so RUN-STATUS (and
 * with it the smoke gate and --resume) knows them without the lead typing them. A case the group did not report stays open.
 */
export function groupResults(st, name, { root = '.', folder = null } = {}) {
  const row = st.groups.find((x) => x.Group === name); if (!row) return { results: {}, doc: null, note: null };
  const g = { ...row, 'Report folder': folder ? posix(folder) : row['Report folder'] };
  if (g['Report folder'] === DASH) return { results: {}, doc: g.Doc, note: null };
  const abs = path.isAbsolute(g['Report folder']) ? g['Report folder'] : path.join(root, g['Report folder']);
  const report = [abs, path.join(abs, 'report')].filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d)).map((n) => /^TEST-RUN-REPORT-(.+)\.md$/.exec(n)).find(Boolean);
  const data = readGroupOf(g, report ? report[1] : st.head.Feature, root);
  const mine = new Set(st.tcs.filter((t) => t.Doc === g.Doc && t.Group === name).map((t) => t['TC-ID']));
  return { doc: g.Doc, note: data.results.size ? null : data.note || 'the folder holds no result', results: Object.fromEntries([...data.results].filter(([id]) => mine.has(id)).map(([id, r]) => [id, { status: r.status, classification: r.classification, note: r.executed === false || /^(SKIP|NOT_RUN)/.test(r.status) ? r.reason : null }])) };
}
/** A group marked `done` that gave no result at all is a bookkeeping mistake, never a run with nothing executed. */
export const emptyDone = (groups) => [...groups.values()].filter((g) => g.state === 'done' && g.results.size === 0)
  .map((g) => ({ code: 'group-done-without-results', group: g.name, message: 'group ' + g.name + ' is marked done but its folder holds no result (' + (g.note || 'nothing readable') + ') — check the folder recorded with status --folder, or mark the group failed' }));
/**
 * Reads every group of one document and gives each TC its result of record:
 *  - a PASS with no evidence is refused → INCOMPLETE (skill 13: the screenshot file; 5.2 and the lead: the test's
 *    passed entry in a Playwright result file);
 *  - each FAIL carries its re-check state (reproduced · intermittent · pending · not re-checked — data consumed);
 *  - a failed `derived` case is "needs confirmation", never a bug.
 */
export function collect({ status, key, doc, feature, root, rechecks = {}, repreparable = [] }) {
  const groups = new Map(); const changes = [];
  for (const g of status.groups.filter((x) => x.Doc === key)) {
    groups.set(g.Group, { ...readGroupOf(g, feature, root), name: g.Group, skill: g.Skill, state: g.State, tokens: g.Tokens, wall: g.Duration });
  }
  const rows = [];
  for (const tc of doc.tcs) {
    const st = status.tcs.find((x) => x.Doc === key && x['TC-ID'] === tc.id) || { Group: DASH, Result: 'NOT_RUN', Note: 'not in the run status', Classification: DASH };
    const g = groups.get(st.Group); const r = g ? g.results.get(tc.id) : null;
    const row = { id: tc.id, req: tc.requirement || DASH, name: tc.title, stage: tc.runStage, group: st.Group, skill: g ? g.skill : DASH, status: 'NOT_RUN', classification: DASH, reason: null, durationMs: 0, evidence: null, failure: null, variants: [], entries: [], executed: false, derived: doc.derived.has(tc.id), dataEffect: tc.dataEffect };
    if (!g) { row.reason = st.Note !== DASH ? st.Note : 'in no group of this run'; row.classification = 'not started: ' + row.reason; rows.push(row); continue; }
    if (!r || !r.status) {
      if (RESULT_STATES.includes(st.Result) && st.Result !== 'NOT_RUN') { row.status = st.Result === 'PASS' ? 'INCOMPLETE' : st.Result; row.reason = st.Result === 'PASS' ? 'no evidence: the status says PASS but group ' + g.name + ' returned no result for it' : 'recorded by the lead, no group report'; if (st.Result === 'PASS') changes.push({ tc: tc.id, from: 'PASS', to: 'INCOMPLETE', why: row.reason }); }
      else { row.reason = st.Note !== DASH ? st.Note : 'no result returned by group ' + g.name; }
      row.classification = row.status === 'INCOMPLETE' ? 'incomplete: no evidence' : row.status === 'NOT_RUN' ? 'not started: ' + row.reason : st.Classification; rows.push(row); continue;
    }
    Object.assign(row, { status: isPartial(r.status) && !/—/.test(r.status) ? 'PARTIAL — ' + (/^out of tool/i.test(r.classification || '') ? 'api/db step pending' : 'human step pending') : r.status, classification: r.classification || DASH, reason: r.reason || null, durationMs: r.durationMs || 0, evidence: r.evidence || null, failure: r.failure || null, evidenceRel: r.evidenceRel || null, failureRel: r.failureRel || null, variants: r.variants || [], entries: r.entries || [], note: r.note || null, flaky: !!r.flaky });
    if (row.status === 'PASS') {
      const why = g.kind === '13' ? (row.evidence && exists(row.evidence) ? null : 'no evidence: the screenshot of the passed attempt is missing')
        : r.entryVerdict === 'PASS' ? null : r.entryVerdict == null ? 'no evidence: no entry for this test in the Playwright result files' : 'no evidence: the Playwright result file says ' + r.entryVerdict.toLowerCase() + ' for this test';
      if (why) { changes.push({ tc: tc.id, from: 'PASS', to: 'INCOMPLETE', why }); row.status = 'INCOMPLETE'; row.reason = why + ' (group ' + g.name + ')'; row.classification = 'incomplete: no evidence'; }
    }
    if (row.status === 'INCOMPLETE' && !/^(incomplete|interrupted):/i.test(row.classification)) row.classification = 'incomplete: ' + (row.reason || 'not finished');
    if (row.status === 'NOT_RUN' && (row.classification === DASH || !row.classification)) row.classification = 'not started: ' + (row.reason || 'not run by group ' + g.name);
    if ((row.status === 'SKIP' || row.status === 'NOT_RUN') && !row.reason) row.reason = 'not run by group ' + g.name + ' — no reason returned';
    row.executed = ['PASS', 'FAIL', 'INCOMPLETE'].includes(row.status) || isPartial(row.status);
    if (row.status === 'FAIL') {
      const given = rechecks[tc.id] || (g.rechecks.get(tc.id) || null);
      row.recheck = given ? (/^not/i.test(given) ? 'intermittent' : 'reproduced') : tc.dataEffect === 'read-only' || tc.dataEffect === 'creates' || repreparable.includes(tc.id) ? 'pending' : 'not re-checked — data consumed';
      if (row.derived) { row.needsConfirmation = true; row.reason = 'needs confirmation: a derived expectation failed — confirm the rule before a bug is filed'; }
    }
    rows.push(row);
  }
  return { groups, rows, changes };
}

// ------------------------------------------------------------------------------------------------------- merge
const hms = (ms) => { const s = Math.round((ms || 0) / 1000); const p = (n) => String(n).padStart(2, '0'); return p(Math.floor(s / 3600)) + ':' + p(Math.floor((s % 3600) / 60)) + ':' + p(s % 60); };
const tally = (list) => ({ total: list.length, passed: list.filter((r) => r.status === 'PASS').length, failed: list.filter((r) => r.status === 'FAIL').length, incomplete: list.filter((r) => r.status === 'INCOMPLETE').length, skipped: list.filter((r) => r.status === 'SKIP').length, not_run: list.filter((r) => r.status === 'NOT_RUN').length, partial: list.filter((r) => isPartial(r.status)).length });
const resultsLine = (T) => T.passed + ' passed · ' + T.failed + ' failed · ' + T.incomplete + ' incomplete · ' + T.skipped + ' skipped · ' + T.not_run + ' not run' + (T.partial ? ' · ' + T.partial + ' partial' : '') + ' of ' + T.total + ' TCs';
function copyTree(from, to, list) { if (!fs.existsSync(from)) return; for (const e of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, e.name); const b = path.join(to, e.name); if (e.isDirectory()) copyTree(a, b, list); else list.push({ from: a, to: b }); } }
const setStatusLine = (text, value) => text.replace(/^- \*\*Status:\*\* .*$/m, '- **Status:** ' + value).replace(/( · \*\*Status:\*\*) [^·\n]*/, '$1 ' + value);
function addHistory(text, line) {
  const lines = text.split('\n'); const h = lines.findIndex((l) => l.startsWith('- **History:**'));
  if (h < 0) return text + '\n- **History:**\n  - ' + line;
  let e = h; while (e + 1 < lines.length && /^\s+- /.test(lines[e + 1])) e++;
  lines.splice(e + 1, 0, '  - ' + line); return lines.join('\n');
}
/** The phase the story's report folder is at: the highest of run files, `## Phase N` headings and legacy phase files. */
export function latestPhase(reports, reportText) {
  const nums = [0]; const scan = (dir, re) => { if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) { const m = re.exec(f); if (m) nums.push(Number(m[1])); } };
  scan(path.join(reports, '.runs'), /^phase-(\d+)\.json$/); scan(reports, /^phase-(\d+)\.(?:json|html)$/);
  for (const m of (reportText || '').matchAll(/^## Phase (\d+)\b/gm)) nums.push(Number(m[1]));
  return Math.max(...nums);
}
/**
 * Merges the groups of ONE document into the story's standard report: one `## Phase N` section in skill 13's shape,
 * the bug file with stable ids, the run file, the evidence beside them, and the ledger. Returns what to write;
 * nothing is written here.
 */
export function buildMerge(o) {
  const { status, key, doc, tcPath, root, automationRoot, reports, ledger = new Map(), run = '1', commit = DASH, now = new Date().toISOString(), hashes = null } = o;
  const feature = featureOf(tcPath); const col = collect({ status, key, doc, feature, root, rechecks: o.rechecks || {}, repreparable: o.repreparable || [] });
  const { rows, groups, changes } = col; const problems = emptyDone(groups); const files = []; const copies = []; const deviations = [];
  const reportPath = path.join(reports, 'TEST-RUN-REPORT-' + feature + '.md'); const bugPath = path.join(reports, 'BUG-REPORT-' + feature + '.md');
  const oldReport = exists(reportPath) ? readText(reportPath) : null; const oldBugs = exists(bugPath) ? readText(bugPath) : null;
  if (oldReport && /^## Run \d+/m.test(oldReport) && !/^\*\*Latest phase:\*\*/m.test(oldReport)) problems.push({ code: 'story-report-in-5.2-shape', message: 'the story folder holds a TEST-RUN-REPORT in skill 5.2\'s shape (## Run n). It is never rewritten: the merged report is not written — move or rename the old file, then merge again.' });
  if (oldBugs && !/^## Bugs[ \t]*$/m.test(oldBugs)) problems.push({ code: 'story-bug-file-in-5.2-shape', message: 'the story folder holds a BUG-REPORT in skill 5.2\'s shape. It is never rewritten — move or rename it, then merge again.' });
  const N = latestPhase(reports, oldReport) + 1; const date = now.slice(0, 10); const started = now.slice(0, 16).replace('T', ' ') + ' UTC';
  const rootRel = posix(path.relative(automationRoot, reports)) + '/'; const storyRel = posix(path.relative(path.join(automationRoot, 'reports'), reports));
  const shotsRel = 'screenshots/' + storyRel + '/phase-' + N; const link = (p) => path.posix.relative(rootRel, p);
  const tcByGroup = (name) => rows.filter((r) => r.group === name);
  // evidence: skill 13 images keep their TC / variant folders; a 5.2 failure image goes to the TC's playwright variant
  for (const r of rows) {
    const g = groups.get(r.group); if (!g || !g.ok) continue;
    if (g.kind === '13') {
      const move = (rel) => (rel && exists(path.join(g.folder, rel)) ? shotsRel + '/' + posix(rel).replace(/^screenshots\/(?:phase-\d+\/)?/, '') : null);
      const src = r.evidenceRel || r.failureRel; if (src) { const tcDir = path.join(g.folder, posix(src).split('/' + r.id + '/')[0], r.id); copyTree(tcDir, path.join(automationRoot, shotsRel, r.id), copies); }
      r.evidenceOut = move(r.evidenceRel); r.failureOut = move(r.failureRel);
      r.variantsOut = (r.variants || []).map((v) => ({ ...v, attempts: (v.attempts || []).map((a) => ({ ...a, evidence_screenshot: move(a.evidence_screenshot), failure_screenshot: move(a.failure_screenshot) })) }));
    } else {
      const slug = 'playwright--none--r0'; r.evidenceOut = null; r.failureOut = null;
      const bug = g.bugs.find((b) => b.fields['TC-ID'] === r.id); const shot = bug ? linkTarget(bug.fields.Screenshot) : null;
      if (r.status === 'FAIL' && shot && exists(path.join(g.folder, shot))) { r.failureOut = shotsRel + '/' + r.id + '/' + slug + '/' + path.basename(shot); copies.push({ from: path.join(g.folder, shot), to: path.join(automationRoot, r.failureOut) }); }
      r.variantsOut = r.executed || r.status === 'FAIL' ? [{ variant_slug: slug, project: (r.entries[0] || {}).project || 'playwright', final_status: r.status, duration_ms: r.durationMs, attempts: [{ attempt: 1, stage: r.stage, status: r.status, evidence_screenshot: null, failure_screenshot: r.failureOut }] }] : [];
      r.resultEntries = r.entries.map((e) => ({ file: e.file, spec: e.spec, title: e.title, project: e.project, status: e.status, duration_ms: e.durationMs }));
    }
  }
  // bugs: the same TC and symptom keeps its id; a new one continues the story's sequence
  const old = parseBugs(oldBugs); const touched = new Map(); let next = old.reduce((a, b) => Math.max(a, Number(b.id.slice(4))), 0); const fresh = []; const matches = [];
  const failNote = (r) => (r.recheck === 'intermittent' ? 'intermittent — not reproduced in the re-check' : r.recheck === 'reproduced' ? 're-check: reproduced' : r.recheck === 'pending' ? 're-check pending' : r.recheck);
  for (const r of rows.filter((x) => x.status === 'FAIL')) {
    const g = groups.get(r.group); const found = g ? g.bugs.filter((b) => b.fields['TC-ID'] === r.id) : [];
    if (r.needsConfirmation) { if (found.length) deviations.push(r.id + ': a derived expectation failed — reported as "needs confirmation", ' + found.map((b) => 'the worker\'s ' + b.id).join(', ') + ' is not filed as a bug'); continue; }
    if (!found.length) { r.reason = r.reason || 'failed — the group returned no bug entry'; continue; }
    for (const b of found) {
      const cands = old.filter((e) => e.fields['TC-ID'] === r.id && !touched.has(e.id)).map((e) => ({ e, score: Math.max(similarity(e.title, b.title), similarity(e.fields.Actual, b.fields.Actual)) })).sort((x, y) => y.score - x.score);
      const hit = cands.find((c) => c.score >= 0.34) || (cands.length === 1 && !/^resolved/i.test(cands[0].e.fields.Status || '') ? cands[0] : null);
      if (hit) { touched.set(hit.e.id, { status: 'open', history: 'phase ' + N + ' — FAIL: seen again by group ' + g.name + ' (skill ' + g.skill + '); ' + failNote(r), tc: r.id, severity: hit.e.fields.Severity || b.fields.Severity }); matches.push({ bug: hit.e.id, tc: r.id, score: Number(hit.score.toFixed(2)), known: true }); r.bugId = hit.e.id; r.bugTitle = hit.e.title; }
      else { const id = 'BUG-' + ++next; const sev = SEVERITIES.find((s) => s.toLowerCase() === String(b.fields.Severity || '').toLowerCase()) || 'Medium'; fresh.push({ id, b, r, g, sev }); matches.push({ bug: id, tc: r.id, known: false }); r.bugId = r.bugId || id; r.bugTitle = r.bugTitle || b.title; }
    }
  }
  for (const e of old) {
    if (touched.has(e.id)) continue; const r = rows.find((x) => x.id === e.fields['TC-ID']); const st = String(e.fields.Status || '').trim();
    if (!r || /^resolved/i.test(st)) continue;
    if (r.status === 'PASS') touched.set(e.id, { status: 'resolved (phase ' + N + ')', history: 'phase ' + N + ' — PASS: retest passed (group ' + r.group + ')', tc: r.id, severity: e.fields.Severity });
    else if (!r.executed) touched.set(e.id, { status: 'not-checked-this-run', history: 'phase ' + N + ' — not run: ' + (r.reason || r.status), tc: r.id, severity: e.fields.Severity });
    else if (r.status === 'FAIL') touched.set(e.id, { status: 'open', history: 'phase ' + N + ' — FAIL: ' + (r.reason || 'failed again'), tc: r.id, severity: e.fields.Severity });
  }
  const oldTexts = old.map((e) => { const t = touched.get(e.id); return t ? addHistory(setStatusLine(e.text, t.status), t.history) : e.text; });
  const newTexts = fresh.map(({ id, b, r, g, sev }) => {
    const f = b.fields; const v = (k, d = DASH) => (f[k] && f[k] !== '' ? f[k] : d);
    return ['### ' + id + ' — ' + b.title, '- **TC-ID:** ' + r.id, '- **Requirement:** ' + v('Requirement', r.req), '- **Severity:** ' + sev, '- **Environment:** ' + v('Environment', o.environment || DASH), '- **Browser:** ' + v('Browser'), '- **Language:** ' + v('Language'), '- **Build:** ' + v('Build', 'unknown'),
      '- **Found in phase:** ' + N, '- **Status:** open', '- **Root cause:** ' + v('Root cause'), '- **Steps to reproduce:**', ...(b.steps.length ? b.steps : ['see the test case ' + r.id]).map((s, i) => '  ' + (i + 1) + '. ' + s),
      '- **Expected:** ' + v('Expected'), '- **Actual:** ' + v('Actual'), '- **Screenshot:** ' + (r.failureOut ? '[' + path.basename(r.failureOut) + '](' + link(r.failureOut) + ')' : 'none captured'), '- **Evidence:** ' + v('Evidence', r.note || DASH),
      '- **History:**', '  - phase ' + N + ' — FAIL: found by group ' + g.name + ' (skill ' + g.skill + '); ' + failNote(r)].join('\n');
  });
  const allBugs = parseBugs([...oldTexts, ...newTexts].join('\n\n')); const bst = (b) => String(b.fields.Status || '');
  const bugCounts = { open: allBugs.filter((b) => bst(b) === 'open').length, resolved: allBugs.filter((b) => /^resolved/.test(bst(b))).length, notChecked: allBugs.filter((b) => bst(b) === 'not-checked-this-run').length, total: allBugs.length };
  const phaseBugs = [...[...touched].map(([id, t]) => ({ id, tc: t.tc, severity: t.severity || DASH, status: t.status })), ...fresh.map((x) => ({ id: x.id, tc: x.r.id, severity: x.sev, status: 'open' }))].sort((a, b) => Number(a.id.slice(4)) - Number(b.id.slice(4)));
  // numbers, gate, outcome (the contract's rule)
  const T = tally(rows); const executed = rows.filter((r) => r.executed).length; const partial = T.partial > 0;
  const stopped = /smoke gate/i.test(status.head.State || ''); const gate = smokeGate(rows.filter((r) => r.stage === 'smoke').map((r) => ({ id: r.id, status: r.status, classification: r.classification })));
  const gateLine = stopped ? 'FAILED-STOPPED — fail% ' + (gate.failPct ?? DASH) + '% — run stopped' : gate.verdict === 'no gate' ? 'NO VERDICT — fail% —% — no smoke TC has a verdict' : (gate.verdict === 'stopped' ? 'FAILED-STOPPED' : 'passed') + ' — fail% ' + gate.failPct + '% — ' + (gate.verdict === 'stopped' ? 'run stopped' : gate.verdict === 'classify first' ? 'failures not classified, the run continued' : gate.action);
  const outcome = /^FAILED-STOPPED/.test(gateLine) ? 'SMOKE GATE FAILED' : T.failed ? 'FAILURES' : T.incomplete || partial || /^NO VERDICT/.test(gateLine) ? 'INCOMPLETE' : 'GREEN';
  const dur = [...groups.values()].reduce((a, g) => a + (g.durationMs || 0), 0); const usedGroups = [...groups.values()].filter((g) => tcByGroup(g.name).length);
  // the phase section
  const evCell = (r) => [r.evidenceOut && '[' + path.basename(r.evidenceOut) + '](' + link(r.evidenceOut) + ')', r.failureOut && '[failed](' + link(r.failureOut) + ')'].filter(Boolean).join(' · ') || DASH;
  const stageCols = ['Stage', 'Total', 'Passed', 'Failed', 'Incomplete', 'Skipped', 'Not run', ...(partial ? ['Partial'] : [])];
  const stageRow = (label, list) => { const s = tally(list); return '| ' + [label, s.total, s.passed, s.failed, s.incomplete, s.skipped, s.not_run, ...(partial ? [s.partial] : [])].join(' | ') + ' |'; };
  const skipRows = rows.filter((r) => r.status !== 'PASS').map((r) => '| ' + r.id + ' | ' + (isPartial(r.status) ? 'PARTIAL' : r.status) + ' | ' + cellOf(r.status === 'FAIL' && r.bugId ? r.bugTitle + ' (' + r.bugId + ')' + (r.recheck && r.recheck !== 'reproduced' ? ' — ' + failNote(r) : '') : r.reason || (r.status === 'FAIL' ? 'failed' : 'no reason returned')) + ' |');
  const readiness = uniq([...groups.values()].flatMap((g) => g.readiness || []));
  const devCovered = rows.filter((r) => /^covered by developer test/.test(r.reason || '')).map((r) => r.id);
  const notSelected = rows.filter((r) => /^not selected/i.test(r.reason || '')).length;
  deviations.unshift('Merged run — skill 4, run ' + run + ': ' + usedGroups.map((g) => 'group ' + g.name + ' = skill ' + g.skill + ' (' + tcByGroup(g.name).length + ' TCs)').join(' · ') + (notSelected ? ' · ' + notSelected + ' not selected' : ''));
  for (const g of usedGroups) if (g.kind !== '13' && g.resultFiles && g.resultFiles.length) deviations.push('group ' + g.name + ' (skill ' + g.skill + '): the evidence of a PASS is the test\'s passed entry in the Playwright result files ' + g.resultFiles.join(', '));
  for (const c of changes) deviations.push(c.tc + ': ' + c.from + ' refused → ' + c.to + ' — ' + c.why);
  for (const r of rows.filter((x) => x.status === 'FAIL' && x.recheck === 'not re-checked — data consumed')) deviations.push(r.id + ': not re-checked — data consumed (the failure was seen once; its data cannot be prepared again by an approved way)');
  for (const r of rows.filter((x) => x.flaky)) deviations.push(r.id + ': passed after a retry — a finding, not a clean pass');
  for (const g of usedGroups) { for (const f of [...(g.missingResultFiles || []), ...(g.unreadableResultFiles || [])]) deviations.push('group ' + g.name + ': result file ' + f + ' is missing or unreadable'); for (const d of g.deviations) deviations.push(d + ' _(group ' + g.name + ')_'); }
  const env = o.environment || (usedGroups.find((g) => g.environment) || {}).environment || DASH;
  const prev = N > 1 ? String(N - 1) : 'none';
  const phase = ['## Phase ' + N + ' — ' + date, '', '### Run', '- **Outcome:** ' + outcome, '- **Environment:** ' + env, '- **Build:** unknown',
    '- **Run command:** merged run — skill 4, run ' + run + ' (' + usedGroups.map((g) => 'group ' + g.name + ': skill ' + g.skill).join(' · ') + ')', '- **Headed / workers:** headless · ' + usedGroups.length + ' group(s)', '- **Started:** ' + started, '- **Duration:** ' + hms(dur) + ' (sum of the groups)',
    '- **Run file:** .runs/phase-' + N + '.json', '- **Screenshots:** ' + link(shotsRel) + '/', '- **Compliance:** — (manual run)', '- **Azure DevOps:** local', '- **Previous phase:** ' + prev,
    '- **Scope:** ' + executed + ' executed of ' + T.total + ' · pass rate ' + (executed ? Math.round((100 * T.passed) / executed) : 0) + '% (passed / executed) · ' + T.not_run + ' not run' + (notSelected ? ' (' + notSelected + ' not selected)' : '') + (devCovered.length ? ' (' + devCovered.length + ' covered by developer tests, read but not run)' : ''), '',
    '### Stages', '', '| ' + stageCols.join(' | ') + ' |', '|' + stageCols.map(() => '---').join('|') + '|', stageRow('Smoke', rows.filter((r) => r.stage === 'smoke')), stageRow('Positive', rows.filter((r) => r.stage === 'positive')), stageRow('Negative', rows.filter((r) => r.stage === 'negative')), stageRow('**Total**', rows), '', '**Smoke gate:** ' + gateLine, '',
    '### Results', '', '| TC-ID | REQ | Name | Status | Group | Duration | Classification | Evidence |', '|---|---|---|---|---|---|---|---|', ...rows.map((r) => '| ' + [r.id, cellOf(r.req), cellOf(r.name), r.status, r.stage, hms(r.durationMs), cellOf(r.classification), evCell(r)].join(' | ') + ' |'), '',
    '### Bugs', '', ...(phaseBugs.length ? ['| Bug | TC-ID | Severity | Status |', '|---|---|---|---|', ...phaseBugs.map((b) => '| ' + [b.id, b.tc, b.severity, b.status].join(' | ') + ' |')] : ['none']), '',
    '### Skips and residual failures', '', ...(skipRows.length ? ['| TC-ID | Status | Reason |', '|---|---|---|', ...skipRows] : ['none']), '', '### Open questions', '', 'none', '',
    '### Test-data readiness', '', ...(readiness.length ? ['**Verdict:** READY', '', '| Gap | TCs | Decision | Source | Provisioning | Identifiers / names | Effective stamped values | Verified on | Cleanup |', '|---|---|---|---|---|---|---|---|---|', ...readiness] : ['all ready']), '',
    '### Deviations', '', ...deviations.map((d) => '- ' + d), ''].join('\n');
  // the report: a new file, or the header + one history row + one appended section of an existing one
  const srcSha = sha256(fs.readFileSync(tcPath)); const bugIds = phaseBugs.map((b) => b.id).join(', ') || DASH;
  const histCols = (hasPartial) => ['Phase', 'Date', 'Outcome', 'Passed', 'Failed', 'Incomplete', 'Skipped', 'Not run', ...(hasPartial ? ['Partial'] : []), 'Total', 'Duration', 'Bugs'];
  const histRow = (hasPartial) => '| ' + [N, date, outcome, T.passed, T.failed, T.incomplete, T.skipped, T.not_run, ...(hasPartial ? [T.partial] : []), T.total, hms(dur), bugIds].join(' | ') + ' |';
  const headVals = { 'Latest phase': String(N), 'Latest run': started, Status: outcome, 'Latest results': resultsLine(T), 'Source revision': srcSha.slice(0, 12), Environment: env, 'Run file': '.runs/phase-' + N + '.json', Screenshots: link(shotsRel) + '/', 'Bug report': 'BUG-REPORT-' + feature + '.md' };
  const story = o.story || (path.basename(reports).match(/^US-(\S+?)-(.*)$/) ? 'US-' + path.basename(reports).match(/^US-(\S+?)-(.*)$/)[1] + ' — ' + path.basename(reports).match(/^US-(\S+?)-(.*)$/)[2].replace(/-/g, ' ') : path.basename(reports));
  let report;
  if (oldReport && !problems.length) {
    let headPart = oldReport.split(/^(?=## )/m)[0];
    for (const [k, v] of Object.entries(headVals)) headPart = new RegExp('^\\*\\*' + k + ':\\*\\*', 'm').test(headPart) ? headPart.replace(new RegExp('^(\\*\\*' + k + ':\\*\\*)[ \\t]*.*$', 'm'), '$1 ' + v) : headPart.replace(/\n*$/, '\n**' + k + ':** ' + v + '\n\n');
    let rest = oldReport.slice(oldReport.split(/^(?=## )/m)[0].length);
    const lines = rest.split('\n'); const h = lines.findIndex((l) => /^## Run history\b/.test(l)); const t = h < 0 ? null : tables(lines.slice(h).join('\n'))[0];
    if (!t) problems.push({ code: 'no-run-history', message: 'the story report has no Run history table — it is not in the phase shape' });
    else {
      const hadPartial = t.header.includes('Partial'); const wantPartial = hadPartial || partial; const s = h + t.start; const e = h + t.end;
      const oldRows = lines.slice(s + 2, e + 1).map((l) => { if (hadPartial || !wantPartial) return l; const c = splitRow(l); c.splice(8, 0, DASH); return '| ' + c.join(' | ') + ' |'; });
      lines.splice(s, e - s + 1, '| ' + histCols(wantPartial).join(' | ') + ' |', '|' + histCols(wantPartial).map(() => '---').join('|') + '|', ...oldRows, histRow(wantPartial));
      report = headPart + lines.join('\n').replace(/\n*$/, '\n\n') + phase;
    }
  } else if (!oldReport) {
    report = ['# Test Run Report — ' + feature, '', '**User Story:** ' + story, '**Feature:** ' + feature, '**Spec:** ' + DASH, '**Source document:** ' + posix(path.relative(root, tcPath)), '**Source revision:** ' + headVals['Source revision'], '**Environment:** ' + env, '**Latest phase:** ' + N, '**Latest run:** ' + started, '**Status:** ' + outcome, '**Latest results:** ' + resultsLine(T),
      '**Compliance:** — (manual run)', '**Azure DevOps:** local', '**Bug report:** BUG-REPORT-' + feature + '.md', '**Run file:** .runs/phase-' + N + '.json', '**Screenshots:** ' + link(shotsRel) + '/', '**Progress log:** ' + DASH, '**Earlier phases:** ' + DASH, '',
      '## Run history', '', '| ' + histCols(partial).join(' | ') + ' |', '|' + histCols(partial).map(() => '---').join('|') + '|', histRow(partial), '', phase].join('\n');
  }
  const bugHead = (oldBugs && !problems.length ? oldBugs.split(/^## Bugs[ \t]*$/m)[0] : ['# Bug Report — ' + feature, '', '**User Story:** ' + story, '**Feature:** ' + feature, '**Spec:** ' + DASH, '**Source document:** ' + posix(path.relative(root, tcPath)), '**Latest phase:** ' + N, '**Bugs:** x', '**Run report:** TEST-RUN-REPORT-' + feature + '.md', '', ''].join('\n'))
    .replace(/^(\*\*Latest phase:\*\*)[ \t]*.*$/m, '$1 ' + N).replace(/^(\*\*Bugs:\*\*)[ \t]*.*$/m, '$1 ' + bugCounts.open + ' open · ' + bugCounts.resolved + ' resolved · ' + bugCounts.notChecked + ' not checked this run of ' + bugCounts.total);
  const bugFile = bugHead + '## Bugs\n\n' + (allBugs.length ? [...oldTexts, ...newTexts].join('\n\n') : 'none') + '\n';
  const runFile = { schema: 'skill6-run/1', phase: N, status: stopped ? 'stopped-smoke-gate' : 'complete', run_id: path.basename(reports) + '-phase-' + N + '-' + date, user_story_name: path.basename(reports), feature, framework: 'merged — skill 4', source_tc_doc: posix(path.relative(root, tcPath)), source_sha256: srcSha, environment: env, started_at: now, total_duration_ms: dur,
    results_root: rootRel, screenshots_root: 'screenshots/' + storyRel + '/', previous_phase: { phase: N > 1 ? N - 1 : null }, run_control: { run: String(run), commit, groups: usedGroups.map((g) => ({ group: g.name, skill: g.skill, state: g.state, tcs: tcByGroup(g.name).map((r) => r.id), tokens: g.tokens, wall_ms: g.wall })) },
    smoke_gate: { fail_pct: gate.failPct, verdict: gateLine.split(' — ')[0] }, totals: T.partial ? T : (({ partial, ...x }) => x)(T), variant_totals: { passed: T.passed, failed: T.failed, skipped: T.skipped, not_run: T.not_run },
    results: rows.map((r) => ({ tc_id: r.id, req_id: r.req, test_name: r.name, status: isPartial(r.status) ? 'PARTIAL' : r.status, duration_ms: r.durationMs, classification: r.classification, run_group: r.stage, evidence_screenshot: r.evidenceOut || null, failure_screenshot: r.failureOut || null, missing_variants: [], variants: r.variantsOut || [], run_by: r.group === DASH ? DASH : 'group ' + r.group + ' · skill ' + r.skill, ...(r.resultEntries && r.resultEntries.length ? { result_entries: r.resultEntries } : {}), ...(r.recheck ? { recheck: r.recheck } : {}) })),
    bugs: phaseBugs, deviations };
  // the ledger: only a REAL execution moves a row
  const led = new Map(ledger);
  for (const r of rows.filter((x) => x.executed)) { const prevRow = led.get(r.id) || {}; led.set(r.id, { run: 'run-' + run, phase: String(N), commit, result: isPartial(r.status) ? 'PARTIAL' : r.status, hash: (r.skill === '5.2' || r.skill === '5.1>5.2' || r.skill === 'lead') && hashes && hashes[r.id] ? hashes[r.id] : prevRow.hash || DASH }); }
  if (!problems.length) {
    files.push({ path: reportPath, content: report }, { path: bugPath, content: bugFile }, { path: path.join(reports, '.runs', 'phase-' + N + '.json'), content: JSON.stringify(runFile, null, 2) + '\n' });
    if (o.ledgerPath) files.push({ path: o.ledgerPath, content: writeLedger(feature, led, doc.tcs.map((t) => t.id)) });
  }
  const cost = usedGroups.map((g) => { const n = tcByGroup(g.name).length; const tk = Number(g.tokens); return { group: g.name, skill: g.skill, tcs: n, tokens: isNaN(tk) ? null : tk, tokensPerTc: isNaN(tk) || !n ? null : Math.round(tk / n), wallMs: isNaN(Number(g.wall)) ? null : Number(g.wall) }; });
  return { ok: problems.length === 0, problems, phase: N, feature, outcome, gate: gateLine, totals: T, executed, passRate: executed ? Math.round((100 * T.passed) / executed) : null, notSelected, devCovered, verdictChanges: changes,
    rechecks: rows.filter((r) => r.recheck).map((r) => ({ tc: r.id, state: r.recheck })), needsConfirmation: rows.filter((r) => r.needsConfirmation).map((r) => r.id), bugs: { new: fresh.map((x) => x.id), known: matches.filter((m) => m.known), counts: bugCounts }, cost, files, copies: problems.length ? [] : copies, report: reportPath, ledger: led };
}

// --------------------------------------------------------------------------------------------------------- CLI
async function tcHashes(tcPath) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const name of ['link-qc-5.2-automate-and-run-playwright-tests-lite', '5.2-automate-and-run-playwright-tests-lite']) {
    const f = path.join(here, '..', '..', name, 'scripts', 'tc-hash.mjs'); if (!exists(f)) continue;
    try { const m = await import(pathToFileURL(f).href); const d = dataFileFor(tcPath); const r = m.hashDocument(readText(tcPath), exists(d) ? readText(d) : '', null); const out = {}; for (const [id, v] of Object.entries(r)) out[id] = String(v.hash || '').slice(0, 12); return out; } catch { return null; }
  }
  return null;
}
const loadDocs = (v) => { const out = {}; const p = pairs(v); for (const [k, f] of Object.entries(p)) out[k] = { path: f, doc: parseTcDoc(readText(f)) }; return out; };
function writeFiles(files, copies) { for (const f of files) { fs.mkdirSync(path.dirname(f.path), { recursive: true }); fs.writeFileSync(f.path, f.content); } for (const c of copies || []) { fs.mkdirSync(path.dirname(c.to), { recursive: true }); fs.copyFileSync(c.from, c.to); } }

/** The plan is checked as if its additional test cases were already in the story's document: drafts are merged in memory. */
async function withDrafts(docs, drafts, plan) {
  const problems = []; const draftDocs = {}; if (!Object.keys(drafts).length) return { problems, draftDocs }; const { addTcs } = await import('./additional.mjs');
  for (const [k, p] of Object.entries(drafts)) {
    if (!docs[k]) { problems.push({ code: 'unknown-doc', message: '--add names the document "' + k + '", which was not given with --doc' }); continue; }
    const draft = readText(p); draftDocs[k] = parseTcDoc(draft); const ids = plan.additional.map((x) => x.id); if (!ids.length) continue;
    const dp = dataFileFor(docs[k].path); const dd = dataFileFor(p); const r = addTcs({ tc: readText(docs[k].path), data: exists(dp) ? readText(dp) : null, draft, draftData: exists(dd) ? readText(dd) : null, ids, run: plan.head.Run || '1', why: {} });
    if (r.ok) docs[k].doc = parseTcDoc(r.tc); else problems.push(...r.problems);
  }
  return { problems, draftDocs };
}
const companionOf = (strategyPath) => { const f = path.join(path.dirname(strategyPath), 'test-strategy.md'); return exists(f) ? readText(f) : null; };

async function main(argv) {
  const cmd = argv[0]; const a = parseArgs(argv.slice(1)); const pretty = !!a.pretty; const write = !!a.write;
  const done = (payload) => { print({ schema: SCHEMA, command: cmd, ...payload }, pretty); process.exit(a.strict && payload.ok === false ? 1 : 0); };
  const need = (...names) => { const miss = names.filter((n) => one(a[n]) === undefined); if (miss.length) { print({ schema: SCHEMA, command: cmd, ok: false, problems: [{ code: 'missing-argument', message: 'missing --' + miss.join(', --') }] }, pretty); process.exit(2); } };
  try {
    if (cmd === 'inventory') {
      const { nextIds } = await import('./additional.mjs');
      need('doc'); const docs = loadDocs(a.doc); const ledgers = pairs(a.ledger); const reports = pairs(a.reports);
      const strategy = one(a.strategy) && exists(one(a.strategy)) ? parseStrategy(readText(one(a.strategy))) : null;
      const links = one(a.links) && exists(one(a.links)) ? parseLinks(readText(one(a.links))) : null;
      const out = {};
      for (const [k, { path: p, doc }] of Object.entries(docs)) {
        const dp = dataFileFor(p); const data = exists(dp) ? parseTestData(readText(dp)) : null; const ledger = ledgers[k] && exists(ledgers[k]) ? parseLedger(readText(ledgers[k])) : new Map();
        const rp = reports[k] ? path.join(reports[k], 'TEST-RUN-REPORT-' + featureOf(p) + '.md') : null; const rt = rp && exists(rp) ? readText(rp) : null;
        const sel = selectTcs({ tcs: doc.tcs, ledger, links, changedSince: one(a.repo) ? gitChangedSince(one(a.repo)) : () => null });
        const hashes = await tcHashes(p);
        out[k] = { path: posix(p), feature: featureOf(p), status: doc.head.Status || DASH, sourceVersion: doc.head['Source version'] || DASH, sha256: sha256(fs.readFileSync(p)).slice(0, 12), counts: { tcs: doc.tcs.length, smoke: doc.tcs.filter((t) => t.smoke).length, candidates: doc.tcs.filter((t) => t.candidate).length, human: doc.tcs.filter((t) => t.human).length, apiDb: doc.tcs.filter((t) => t.api || t.db).length, steps: doc.tcs.reduce((x, t) => x + t.steps, 0), derived: doc.derived.size },
          tcs: doc.tcs.map((t) => ({ ...t, derived: doc.derived.has(t.id), priority: strategy ? highest(t.requirement.split(/\s*[,;]\s*/).map((r) => (strategy.get(r) || {}).priority)) : null, core: strategy ? /\bjourney\b/.test(t.tags || '') || t.requirement.split(/\s*[,;]\s*/).some((r) => (strategy.get(r) || {}).core) : null, hash: hashes ? hashes[t.id] || null : null, ledger: ledger.get(t.id) || null, mayConsume: t.dataEffect !== 'read-only' && t.dataEffect !== 'creates' && t.data.length > 0 })),
          data: data ? { env: data.env, accounts: data.accounts, items: data.items } : null, dataFile: data ? posix(dp) : null,
          nextIds: nextIds(doc, data), selection: ledger.size ? { selected: sel.filter((s) => s.selected).length, notSelected: sel.filter((s) => !s.selected).length, rows: sel } : null,
          storyReport: rt == null ? { shape: 'none', latestPhase: reports[k] ? latestPhase(reports[k], null) : 0 } : { shape: /^## Run \d+/m.test(rt) && !/^\*\*Latest phase:\*\*/m.test(rt) ? '5.2 — never rewritten: the merged report cannot be written beside it' : 'phase', latestPhase: latestPhase(reports[k], rt) }, hashAvailable: !!hashes };
      }
      done({ ok: true, strategy: strategy ? 'used' : 'not used', docs: out });
    }
    if (cmd === 'check') {
      need('plan', 'doc'); const docs = loadDocs(a.doc); const ledgers = Object.fromEntries(Object.entries(pairs(a.ledger)).filter(([, f]) => exists(f)).map(([k, f]) => [k, parseLedger(readText(f))]));
      const users = Object.fromEntries(Object.entries(docs).map(([k, v]) => { const d = dataFileFor(v.path); return [k, exists(d) ? Object.fromEntries(parseTestData(readText(d)).accounts.map((x) => [x.id, x.username])) : {}]; }));
      const plan = parsePlan(readText(one(a.plan))); const drafts = pairs(a.add); const added = await withDrafts(docs, drafts, plan); const parsed = Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, v.doc]));
      const r = checkPlan(plan, parsed, { stepCap: Number(one(a['step-cap'])) || STEP_CAP, ledgers, users, root: one(a.root) || null, approved: !!a.approved });
      const { checkTasks } = await import('./tasks.mjs'); const more = [...added.problems, ...checkTasks(plan, docs, { drafts, draftDocs: added.draftDocs })]; let strategy = null;
      if (one(a.strategy)) { const { checkStrategy } = await import('./strategy.mjs'); strategy = checkStrategy({ text: readText(one(a.strategy)), docs: parsed, plan, specText: one(a.spec) ? readText(one(a.spec)) : null, companion: companionOf(one(a.strategy)) }); more.push(...strategy.problems); }
      else if (/^used\b/i.test(plan.head.Strategy || '')) more.push({ code: 'strategy-not-given', message: 'the plan says the strategy is used — give --strategy so its rows can be checked' });
      const problems = [...r.problems, ...more]; done({ ...r, ok: problems.length === 0, problems, additional: plan.additional.map((x) => x.id), strategy: strategy ? strategy.summary : null });
    }
    if (cmd === 'tasks') {
      need('plan', 'doc'); const planPath = one(a.plan); const src = readKeep(planPath); const plan = parsePlan(src.text); const docs = loadDocs(a.doc); const drafts = pairs(a.add); const added = await withDrafts(docs, drafts, plan); const t = await import('./tasks.mjs');
      const status = one(a.status) ? parseStatus(readText(one(a.status))) : null; let applied = null;
      if (one(a.strategy) && plan.updates.length) { const { appliedUpdates } = await import('./strategy.mjs'); applied = appliedUpdates(readText(one(a.strategy)), plan); }
      const list = t.buildTasks(plan, docs, { status, applied, pending: new Set(Object.keys(drafts)) }); const table = t.renderTasks(list, { withState: !!status }); const problems = added.problems; const files = [];
      if (!status) files.push({ path: planPath, content: src.back(t.writeTasks(src.text, table, plan, added.draftDocs)) });
      else if (one(a.into)) { const into = readKeep(one(a.into)); files.push({ path: one(a.into), content: into.back(t.putSection(into.text, 'Tasks', table)) }); }
      const wrote = write && files.length > 0 && !problems.length; if (wrote) writeFiles(files);
      done({ ok: problems.length === 0, problems, tasks: list, table, progress: status ? t.progress(list) : null, files: files.map((f) => posix(f.path)), written: wrote });
    }
    if (cmd === 'add-tcs') {
      need('tc', 'draft', 'run'); const { addTcs, refreshCopy } = await import('./additional.mjs'); const tcPath = one(a.tc); const dataPath = dataFileFor(tcPath); const draftPath = one(a.draft); const draftData = dataFileFor(draftPath);
      const plan = one(a.plan) ? parsePlan(readText(one(a.plan))) : null; const tc = readKeep(tcPath); const data = exists(dataPath) ? readKeep(dataPath) : null;
      const r = addTcs({ tc: tc.text, data: data ? data.text : null, draft: readText(draftPath), draftData: exists(draftData) ? readText(draftData) : null, ids: one(a.ids) ? String(one(a.ids)).split(/\s*,\s*/).filter(Boolean) : plan ? plan.additional.map((x) => x.id) : null, run: one(a.run), why: Object.fromEntries((plan ? plan.additional : []).map((x) => [x.id, [x.foundBy, x.evidence].filter((v) => v && v !== DASH).join(': ')])) });
      const files = !r.ok || r.alreadyAdded ? [] : [{ path: tcPath, content: tc.back(r.tc) }, ...(data && r.data !== data.text ? [{ path: dataPath, content: data.back(r.data) }] : [])]; let copy = null;
      if (files.length && one(a.root)) { copy = refreshCopy({ root: one(a.root), tcPath, dataPath, head: headKeys(r.tc), files, date: one(a.date) || new Date().toISOString().slice(0, 10) }); files.push(...copy.files); }
      if (files.length && write) writeFiles(files); const { tc: _t, data: _d, ...rest } = r; done({ ...rest, status: headKeys(tc.text).Status || DASH, specFolderCopy: copy ? copy.note : null, files: files.map((f) => posix(f.path)), written: files.length > 0 && write });
    }
    if (cmd === 'strategy') {
      need('strategy', 'doc'); const S = await import('./strategy.mjs'); const file = one(a.strategy); const src = readKeep(file); const docs = loadDocs(a.doc); const plan = one(a.plan) ? parsePlan(readText(one(a.plan))) : null; if (plan) await withDrafts(docs, pairs(a.add), plan);
      const parsed = Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, v.doc])); const specText = one(a.spec) ? readText(one(a.spec)) : null; const comp = companionOf(file);
      if (!a.apply) { const rows = S.linkedRows({ text: src.text, docs: parsed, specText, companion: comp }); const c = plan ? S.checkStrategy({ text: src.text, docs: parsed, plan, specText, companion: comp }) : null; done({ ok: c ? c.problems.length === 0 : true, problems: c ? c.problems : [], ...rows, updates: c ? c.updates : null, summary: c ? c.summary : null }); }
      need('plan', 'run'); const compFile = path.join(path.dirname(file), 'test-strategy.md'); const compSrc = exists(compFile) ? readKeep(compFile) : null;
      const r = S.applyUpdates({ text: src.text, plan, companion: compSrc ? compSrc.text : null, run: one(a.run), date: one(a.date) || new Date().toISOString().slice(0, 10) });
      const files = [...(r.text !== src.text ? [{ path: file, content: src.back(r.text) }] : []), ...(compSrc && r.companion !== compSrc.text ? [{ path: compFile, content: compSrc.back(r.companion) }] : [])]; if (write && files.length) writeFiles(files);
      const { text: _x, companion: _c, ...rest } = r; done({ ...rest, files: files.map((f) => posix(f.path)), written: write && files.length > 0 });
    }
    if (cmd === 'forms') {
      need('file', 'root'); const { checkForms } = await import('./forms.mjs'); const f = one(a.file); const root = one(a.root);
      const r = checkForms({ text: readText(f), doc: one(a.tc) ? parseTcDoc(readText(one(a.tc))) : null, root, strategy: one(a.strategy) && exists(one(a.strategy)) ? parseStrategy(readText(one(a.strategy))) : null, changedSince: one(a.repo) ? gitChangedSince(one(a.repo)) : null });
      if (r.ok && write) writeFiles([{ path: f, content: r.text }]); const { text: _t, ...rest } = r; done({ ...rest, file: posix(f), written: !!(r.ok && write) });
    }
    if (cmd === 'journeys') {
      need('root'); const { runJourneys } = await import('./journeys.mjs'); const root = one(a.root); const names = (v) => (one(v) === undefined ? null : String(one(v)).split(/\s*,\s*/).filter(Boolean)); const st = one(a.status) ? parseStatus(readText(one(a.status))) : null; const plan = one(a.plan) ? parsePlan(readText(one(a.plan))) : null;
      const live = Object.entries(pairs(a.live)).map(([k, tc]) => { const l = { tc }; if (plan) { l.planned = new Set(plan.groups.filter((g) => g.doc === k).flatMap((g) => g.tcs)); l.left = plan.routing.filter((x) => x.doc === k && norm(x.skill, '') === 'dev-covered').map((x) => x.id); }
        if (st) { l.rows = collect({ status: st, key: k, doc: parseTcDoc(readText(path.resolve(root, tc))), feature: featureOf(tc), root }).rows; l.planned = new Set(); l.left = st.tcs.filter((x) => x.Doc === k && /^covered by developer test/.test(x.Note)).map((x) => x['TC-ID']); } return l; });
      const r = runJourneys({ root, strategy: one(a.strategy), dir: one(a.dir), tcRoot: one(a['tc-root']), execRoot: one(a['exec-root']), automationRoot: one(a['automation-root']), reportsRoot: one(a['reports-root']), specs: all(a.specs), spec: one(a.spec), story: one(a.story), tc: one(a.tc), live, envClass: one(a['env-class']), scope: one(a.scope), only: names(a.only), iteration: one(a.iteration), stories: names(a.stories), draft: one(a.draft), promote: names(a.promote), back: one(a.back), summary: one(a.summary), gitignore: !!a.gitignore, date: one(a.date), write });
      if (r.ok && write) writeFiles(r.files); const { files, ...rest } = r; done({ ...rest, files: files.map((f) => posix(path.relative(path.resolve(root), f.path))), written: r.ok && write });
    }
    if (cmd === 'slice') {
      need('tc', 'ids', 'out'); const tcPath = one(a.tc); const dataPath = one(a.data) || dataFileFor(tcPath);
      const r = sliceDoc(readText(tcPath), exists(dataPath) ? readText(dataPath) : null, String(one(a.ids)).split(/\s*,\s*/).filter(Boolean), { sourceName: path.basename(tcPath) });
      const files = r.ok ? [{ path: path.join(one(a.out), path.basename(tcPath)), content: r.tc }, ...(r.data != null ? [{ path: path.join(one(a.out), path.basename(dataPath)), content: r.data }] : [])] : [];
      if (r.ok && write) writeFiles(files);
      done({ ok: r.ok, problems: r.problems, ids: r.ids, steps: r.steps, check: r.check, files: files.map((f) => posix(f.path)), written: r.ok && write });
    }
    if (cmd === 'answers') {
      if (one(a.check)) { const r = checkAnswers(parseAnswers(readText(one(a.check)))); done({ ...r, file: posix(one(a.check)) }); }
      need('out'); const entries = all(a.set).map((s) => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; }); const r = checkAnswers(entries);
      if (r.ok && write) writeFiles([{ path: one(a.out), content: writeAnswers(entries) }]);
      done({ ...r, keys: entries.map((e) => e[0]), file: posix(one(a.out)), written: r.ok && write });
    }
    if (cmd === 'status') {
      need('file'); const f = one(a.file); let st; const problems = []; const now = one(a.now) || new Date().toISOString();
      if (a.init) { need('plan', 'doc'); const docs = loadDocs(a.doc); st = initStatus(parsePlan(readText(one(a.plan))), Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, v.doc])), { now }); st.head.Plan = posix(one(a.plan)); }
      else st = parseStatus(readText(f));
      const change = { group: one(a.group), state: one(a.state), folder: one(a.folder), tokens: one(a.tokens), durationMs: one(a['duration-ms']), note: one(a.note), doc: one(a.key), results: pairs(a.result), runState: one(a['run-state']), dataState: one(a['data-state']) };
      const warnings = [];
      if (change.group && change.state && !['waiting', 'running'].includes(change.state)) {
        const got = groupResults(st, change.group, { root: one(a.root) || '.', folder: change.folder });
        if (got.note) warnings.push({ code: 'group-folder-without-results', message: 'group ' + change.group + ': ' + got.note + ' — its cases stay unfinished; check --folder and --root' });
        else if (Object.keys(got.results).length) problems.push(...applyStatus(st, { doc: got.doc, results: got.results }, { now }).problems);
      }
      const changed = a.init || change.group || Object.keys(change.results).length || change.runState || change.dataState;
      if (change.group || Object.keys(change.results).length || change.runState || change.dataState) problems.push(...applyStatus(st, change, { now }).problems);
      if (changed && write && !problems.length) writeFiles([{ path: f, content: writeStatus(st) }]);
      done({ ok: problems.length === 0, problems, warnings, ...readStatus(st), file: posix(f), written: !!(changed && write && !problems.length) });
    }
    if (cmd === 'timer') {
      need('limit-ms', 'done-file'); const limit = Math.min(Number(one(a['limit-ms'])), TIMER_MAX_MS); const asked = Number(one(a['limit-ms'])); const start = Date.now(); const file = one(a['done-file']);
      const tick = () => { const finished = fs.existsSync(file); const waited = Date.now() - start; if (finished || waited >= limit) { const left = Math.max(0, asked - waited); done({ ok: true, group: one(a.group) || null, finished, waitedMs: waited, limitMs: asked, action: finished ? 'none' : left > 0 ? 'start the next timer with --limit-ms ' + left : 'stop the worker' }); } setTimeout(tick, Number(one(a['poll-ms'])) || 2000); };
      return tick();
    }
    if (cmd === 'verify' || cmd === 'merge') {
      need('status', 'key', 'tc', 'root'); const tcPath = one(a.tc); const doc = parseTcDoc(readText(tcPath)); const status = parseStatus(readText(one(a.status))); const root = one(a.root);
      const rechecks = Object.fromEntries(Object.entries(pairs(a.recheck)).map(([k, v]) => [k, v.replace(/-/g, ' ')])); const repreparable = String(one(a.repreparable) || '').split(/\s*,\s*/).filter(Boolean);
      if (cmd === 'verify') {
        const c = collect({ status, key: one(a.key), doc, feature: featureOf(tcPath), root, rechecks, repreparable });
        const problems = emptyDone(c.groups);
        done({ ok: problems.length === 0, problems, totals: tally(c.rows), verdictChanges: c.changes, rechecks: c.rows.filter((r) => r.recheck).map((r) => ({ tc: r.id, group: r.group, skill: r.skill, state: r.recheck })), needsConfirmation: c.rows.filter((r) => r.needsConfirmation).map((r) => r.id),
          groups: [...c.groups.values()].map((g) => ({ group: g.name, skill: g.skill, ok: g.ok, note: g.note || null, results: g.results.size, bugs: g.bugs.length, resultFiles: g.resultFiles || null, missingResultFiles: g.missingResultFiles || [] })), rows: c.rows.map((r) => ({ tc: r.id, group: r.group, status: r.status, classification: r.classification, reason: r.reason })) });
      }
      need('automation-root', 'reports'); const ledgerPath = one(a.ledger) || null; const ledger = ledgerPath && exists(ledgerPath) ? parseLedger(readText(ledgerPath)) : new Map();
      const m = buildMerge({ status, key: one(a.key), doc, tcPath, root, automationRoot: one(a['automation-root']), reports: one(a.reports), ledger, ledgerPath, run: one(a.run) || status.head.Run || '1', commit: one(a.commit) || DASH, environment: one(a.environment), now: one(a.now) || new Date().toISOString(), rechecks, repreparable, story: one(a.story), hashes: await tcHashes(tcPath) });
      if (m.ok && write) writeFiles(m.files, m.copies);
      const { files, copies, ledger: _l, ...rest } = m;
      done({ ...rest, files: files.map((f) => posix(f.path)), evidenceCopied: copies.length, written: m.ok && write });
    }
    print({ schema: SCHEMA, ok: false, problems: [{ code: 'unknown-command', message: 'commands: inventory · forms · journeys · strategy · tasks · check · add-tcs · slice · answers · status · timer · verify · merge' }] }, pretty); process.exit(2);
  } catch (e) {
    print({ schema: SCHEMA, command: cmd, ok: false, problems: [{ code: e.code || 'error', message: e.message }] }, pretty); process.exit(2);
  }
}
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) main(process.argv.slice(2));
