// link-qc-4 — forms.mjs: form validation coverage by the developers' tests (command `forms` of run-control.mjs).
// The analysis worker READS the unit and integration tests and fills FORM-VALIDATION-{feature}.md; this script checks what
// can be checked (the point exists, every level has a named test, the file and the name are there, the test is not
// skipped), computes priority and decision, and gives the `Dev test` cell of each test case. It never runs a test.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as rc from './run-control.mjs';

const { lf, DASH, posix, uniq, exists, readText, tables, headKeys, idsIn, mdTable } = rc;
export const CHECKLIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'references', 'form-validation-checklist.md');
export const COLS = ['Check', 'Field', 'Point', 'Level', 'Status', 'Test', 'Requirement', 'Test case', 'Rated', 'Raised by', 'Priority', 'Decision'];
export const STATUSES = ['covered', 'partly', 'not covered', 'wrong', 'review'];
const PRIO = ['Low', 'Medium', 'High', 'Critical']; const RAISE = ['money', 'quantity', 'dates', 'permissions', 'old bug', 'code breaks it'];
const LEVELS = [['FE', /frontend/i], ['BE', /backend/i], ['INT', /integration/i]];
export function parseChecklist(text) { const m = new Map(); for (const t of tables(lf(text))) if (t.header[0] === 'ID') for (const r of t.rows) m.set(r.get('ID'), { point: r.get('Point'), level: r.get('Level'), review: /^review/i.test(r.get('Level')), levels: LEVELS.filter(([, re]) => re.test(r.get('Level'))).map(([k]) => k) }); return m; }
/** `FE: src/a.test.ts › name; BE: …` → [{ level, file, name }] */
export function parseTests(cell) { return String(cell ?? '').split(/;\s*(?=(?:FE|BE|INT):)/).map((x) => /^(FE|BE|INT):\s*(.+?)\s+›\s+(.+)$/.exec(x.trim())).filter(Boolean).map((m) => ({ level: m[1], file: posix(m[2].replace(/`/g, '')), name: m[3].replace(/`/g, '').trim() })); }
const SKIPPED = /\.(skip|todo|fixme)\b|\b(xit|xtest|xdescribe)\s*\(|\bSkip\s*=|@Disabled\b|@Ignore\b|pytest\.mark\.skip|\[Ignore/;
/** Reads one named test: found · missing file · missing name · skipped. Never runs it. */
export function lookAtTest(root, t) {
  const f = path.resolve(root, t.file); if (!exists(f)) return 'the file is not there'; const lines = readText(f).split('\n'); const at = lines.findIndex((l) => l.includes(t.name)); if (at < 0) return 'no test with this name in the file';
  if (/^\s*(\/\/|#|\*|\/\*)/.test(lines[at])) return 'the test is commented out'; for (let i = at; i >= Math.max(0, at - 3); i--) { if (i < at && /^\s*[})\]]/.test(lines[i])) break; if (SKIPPED.test(lines[i])) return 'the test is skipped'; } return null;
}
export function checkForms({ text, doc = null, root = '.', strategy = null, checklist = parseChecklist(readText(CHECKLIST)), changedSince = null }) {
  const src = lf(text); const head = headKeys(src.split(/^## /m)[0]); const t = tables(src).find((x) => x.header[0] === 'Check'); const problems = []; const P = (code, message) => problems.push({ code, message });
  if (!t) return { ok: false, problems: [{ code: 'no-table', message: 'the file has no table that starts with "Check"' }], rows: [] };
  const commit = head['Code commit']; const changed = changedSince && commit && commit !== DASH ? changedSince(commit.replace(/`/g, '').split(/\s/)[0]) : null;
  const rows = t.rows.map((r) => {
    const row = Object.fromEntries(COLS.map((c) => [c, r.get(c) || DASH])); const id = row.Check; const at = id + ' ' + row.Field; const c = checklist.get(id); if (!c) { P('unknown-check', at + ': not an ID of the checklist'); return { row, tcs: [] }; }
    const status = row.Status.toLowerCase(); if (!STATUSES.includes(status)) P('unknown-status', at + ': "' + row.Status + '" is not one of ' + STATUSES.join(' · ')); if (c.review !== (status === 'review')) P('review-status', at + (c.review ? ': only a person can judge this point — its status is review' : ': this point has a test level — review is not a status for it'));
    row.Level = c.level; const tests = parseTests(row.Test); let final = status;
    if (['covered', 'partly', 'wrong'].includes(status)) {
      if (!tests.length) P('status-without-a-test', at + ': ' + status + ' names no test (form: "FE: file › test name")');
      for (const x of tests) { const why = lookAtTest(root, x); if (why) { P('test-not-usable', at + ': ' + x.file + ' › ' + x.name + ' — ' + why); final = 'not covered'; } }
      const need = /custom control only/i.test(c.level) ? c.levels.slice(0, 1) : c.levels; const miss = need.filter((l) => !tests.some((x) => x.level === l)); if (status === 'covered' && miss.length) P('covered-without-a-level', at + ': covered, but no ' + miss.join(' / ') + ' test is named — that is "partly"'); row.missing = miss;
    } else row.missing = c.levels;
    const reqs = row.Requirement.split(/\s*[,;]\s*/).filter((x) => x && x !== DASH); const fromPlan = strategy ? reqs.map((q) => (strategy.get(q) || {}).priority).filter(Boolean).sort((a, b) => PRIO.indexOf(b) - PRIO.indexOf(a))[0] : null; const base = fromPlan || row.Rated; if (final !== 'review' && !PRIO.includes(base)) P('no-priority', at + ': no priority — give Critical, High, Medium or Low under "Rated"');
    const why = []; if (['partly', 'not covered'].includes(final) && row.missing.some((l) => l === 'BE' || (l === 'INT' && /^SEC/.test(id)))) why.push('no server test'); if (final === 'wrong') why.push('the test checks a different rule'); if (/^UPL/.test(id)) why.push('file upload'); for (const x of row['Raised by'].split(/\s*,\s*/)) if (RAISE.includes(x.toLowerCase())) why.push(x.toLowerCase()); else if (x !== DASH && !['no server test', 'the test checks a different rule', 'file upload'].includes(x)) P('unknown-reason', at + ': "' + x + '" is not a reason to raise the priority (' + RAISE.join(' · ') + ')');
    const k = PRIO.indexOf(base); row.Priority = final === 'review' || k < 0 ? DASH : final === 'covered' ? base : PRIO[Math.min(3, k + (why.length ? 1 : 0))]; row['Raised by'] = final === 'covered' ? DASH : uniq(why).join(', ') || DASH; if (fromPlan) row.Rated = fromPlan;
    const tcs = idsIn(row['Test case']); if (doc) for (const x of tcs) if (!doc.byId.has(x)) P('unknown-tc', at + ': ' + x + ' is not in the test-case document');
    return { row, final, tcs, tests, recheck: !!(changed && tests.some((x) => changed.has(x.file))) };
  });
  // cases that check more than form points (another rule, screen, role or amount) — named by the analysis, never left out
  const more = new Map(); for (const x of tables(src)) if (x.header[0] === 'Test case' && x.header[1] === 'Also checks') for (const r of x.rows) for (const id of idsIn(r.get('Test case'))) more.set(id, r.get('Also checks'));
  // a test case is left out only when EVERY point it checks is covered, and never a smoke, journey or main positive case
  const devTest = {}; const byTc = new Map(); for (const r of rows) for (const id of r.tcs) byTc.set(id, [...(byTc.get(id) || []), r]);
  for (const [id, list] of byTc) { const tc = doc ? doc.byId.get(id) : null; const all = list.every((r) => r.final === 'covered'); const some = list.some((r) => r.final === 'covered' || r.final === 'partly'); const keep = (tc && rc.neverLeftOut(tc)) || (more.has(id) ? 'it also checks ' + more.get(id) : null); const names = uniq(list.flatMap((r) => r.tests || []).map((x) => x.file + ' › ' + x.name)); devTest[id] = { cell: all ? 'covered: ' + names[0] + (names.length > 1 ? ' (+' + (names.length - 1) + ')' : '') : some ? 'partly' : 'none', leftOut: all && !keep, keep: all && keep ? keep : null, tests: names, points: list.map((r) => r.row.Check + ' ' + r.row.Field), priority: list.map((r) => r.row.Priority).filter((p) => p !== DASH).sort((a, b) => PRIO.indexOf(b) - PRIO.indexOf(a))[0] || DASH }; }
  const gaps = []; for (const r of rows) { const d = r.row; if (!r.final) continue; const big = ['Critical', 'High'].includes(d.Priority); const serverOnly = d.missing && d.missing.length > 0 && !d.missing.includes('FE'); const noRule = d.Requirement === DASH;
    d.Decision = r.final === 'review' ? 'a person looks at it' : r.tcs.length ? (r.final === 'covered' ? (r.tcs.every((id) => devTest[id].leftOut) ? 'left out — covered by a developer test (read, not run)' : 'runs — ' + (r.tcs.map((id) => devTest[id].keep).find(Boolean) || 'its test case checks other points too')) : 'runs') : r.final === 'covered' ? 'no test case needed' : noRule ? 'open question — the spec gives no rule' : big ? 'new test case' + (serverOnly ? ' [API]' : '') : 'listed, not run';
    if (['partly', 'not covered', 'wrong'].includes(r.final)) gaps.push({ check: d.Check, field: d.Field, point: d.Point, status: r.final, missing: d.missing, priority: d.Priority, requirement: d.Requirement, decision: d.Decision, serverOnly: !!serverOnly }); }
  const count = (s) => rows.filter((r) => r.final === s).length; const newCases = {}; for (const g of gaps.filter((x) => x.decision.startsWith('new test case'))) (newCases[g.field] ||= []).push(g.check);
  const lines = src.split('\n'); const out = [...lines.slice(0, t.start), ...mdTable(COLS, rows.map((r) => r.row)), ...lines.slice(t.end + 1)].join('\n');
  return { ok: problems.length === 0, problems, counts: { points: rows.length, covered: count('covered'), partly: count('partly'), notCovered: count('not covered'), wrong: count('wrong'), review: count('review') }, devTest, leftOut: Object.entries(devTest).filter(([, d]) => d.leftOut).map(([id, d]) => ({ tc: id, tests: d.tests })), newCases, forDevelopers: gaps, recheck: rows.filter((r) => r.recheck).map((r) => r.row.Check + ' ' + r.row.Field), changesKnown: changed != null, text: out };
}
