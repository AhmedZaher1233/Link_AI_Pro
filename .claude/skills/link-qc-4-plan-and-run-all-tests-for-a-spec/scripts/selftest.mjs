#!/usr/bin/env node
// link-qc-4 — selftest.mjs: the harness of run-control.mjs. Exits non-zero on a mismatch BY DESIGN.
// It works on a temporary copy of fixtures/ laid out as a project (a neutral sample: placeholders only; the folders are kept
// short here because the plugin library refuses files more than 11 folders deep), starts no browser
// and reaches no network. Cases that need a sibling skill (13's renderer, the four skills with the unattended mode)
// report `skipped` when that skill is absent — never a failure, never a pass.
//   node selftest.mjs [--pretty] [--only <text in the case name>]      (--only is for work on one part; a release runs all)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as rc from './run-control.mjs';
import * as jn from './journeys.mjs';
import * as fv from './forms.mjs';
import * as ad from './additional.mjs';
import * as tk from './tasks.mjs';
import * as sg from './strategy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)); const SCRIPT = path.join(HERE, 'run-control.mjs');
const pretty = process.argv.includes('--pretty');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'qc18-selftest-'));
const cp = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, e.name); const b = path.join(to, e.name); if (e.isDirectory()) cp(a, b); else fs.copyFileSync(a, b); } };
const LAYOUT = { cases: 'Testing/Manual_Test/TestCases/US-7-orders', 'run-1': 'Testing/Test-Execution/US-7-orders/run-1', 'qc-results': 'Testing/Automation/qc-results' };
const fresh = (name) => { const d = path.join(TMP, name); for (const [k, rel] of Object.entries(LAYOUT)) cp(path.join(HERE, 'fixtures', k), path.join(d, rel)); return d; };
const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const cases = []; const skipped = []; const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
function test(name, fn) { if (ONLY && !name.includes(ONLY)) return; const problems = []; const eq = (label, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(label + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)); }; const yes = (label, cond) => { if (!cond) problems.push(label); };
  try { const r = fn({ eq, yes }); if (r && r.skipped) { skipped.push({ n: cases.length + 1, name, why: r.skipped }); cases.push({ n: cases.length + 1, name, ok: true, skipped: r.skipped, problems: [] }); return; } } catch (e) { problems.push('threw: ' + (e.stack || e.message)); }
  cases.push({ n: cases.length + 1, name, ok: problems.length === 0, problems }); }
const cli = (args, opts = {}) => { const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', ...opts }); let json = null; try { json = JSON.parse(r.stdout); } catch { /* not JSON */ } return { code: r.status, json, out: r.stdout, err: r.stderr }; };
const sibling = (...names) => { for (const n of names) { const d = path.join(HERE, '..', '..', n); if (fs.existsSync(d)) return d; } return null; };
const REL = { tc: 'Testing/Manual_Test/TestCases/US-7-orders/TEST-CASES-orders.md', data: 'Testing/Manual_Test/TestCases/US-7-orders/TEST-DATA-orders.md', run: 'Testing/Test-Execution/US-7-orders/run-1', reports: 'Testing/Automation/reports/US-7-orders', auto: 'Testing/Automation', ledger: 'Testing/Test-Execution/US-7-orders/TC-LEDGER-orders.md' };
const P0 = fresh('p0'); const TCTEXT = read(path.join(P0, REL.tc)); const DATATEXT = read(path.join(P0, REL.data)); const PLANTEXT = read(path.join(P0, REL.run, 'RUN-PLAN-orders.md'));
const doc = () => rc.parseTcDoc(TCTEXT); const codes = (r) => r.problems.map((p) => p.code);
const NOW = '2026-01-12T09:00:00.000Z';

test('folder = skill name (the plugin\'s short name accepted)', ({ yes, eq }) => {
  const folder = path.basename(path.dirname(HERE)); yes('folder name ' + folder, /^(link-qc-)?4-plan-and-run-all-tests-for-a-spec$/.test(folder));
  const skill = path.join(HERE, '..', 'SKILL.md'); if (!fs.existsSync(skill)) return { skipped: 'SKILL.md not written yet' };
  eq('front-matter name', (/^name:\s*(\S+)/m.exec(read(skill)) || [])[1], folder);
});

test('the TC document parser: fields, markers, tokens, derived', ({ eq }) => {
  const d = doc(); const t = (id) => d.byId.get(id);
  eq('count', d.tcs.length, 13); eq('smoke', d.tcs.filter((x) => x.smoke).map((x) => x.id), ['TC-001', 'TC-002']);
  eq('human', d.tcs.filter((x) => x.human).map((x) => x.id), ['TC-008']); eq('db', d.tcs.filter((x) => x.db).map((x) => x.id), ['TC-012']);
  eq('TC-006', [t('TC-006').steps, t('TC-006').dataEffect, t('TC-006').accounts, t('TC-006').data, t('TC-006').runStage, t('TC-006').candidate], [3, 'modifies', ['A1'], ['D2'], 'positive', false]);
  eq('TC-001 stage', t('TC-001').runStage, 'smoke'); eq('TC-005 stage', t('TC-005').runStage, 'negative'); eq('derived', [...d.derived], ['TC-004']);
  const td = rc.parseTestData(DATATEXT); eq('test data', [td.env.length, td.accounts.length, td.items.length, td.items[3].status], [1, 2, 4, 'MISSING']);
});

test('slice: TC blocks and Summary rows are the source bytes, header counts recomputed, spec-folder copy —', ({ eq, yes }) => {
  const ids = ['TC-003', 'TC-004', 'TC-007']; const s = rc.sliceDoc(TCTEXT, DATATEXT, ids, { sourceName: 'TEST-CASES-orders.md' }); const src = doc(); const back = rc.parseTcDoc(s.tc);
  yes('ok', s.ok && s.check.byteEqual); eq('ids', back.tcs.map((t) => t.id), ids);
  for (const id of ids) { yes(id + ' block bytes', back.blocks.get(id) === src.blocks.get(id)); yes(id + ' row bytes', back.rows.get(id).line === src.rows.get(id).line); }
  eq('header', [back.head['Total test cases'], back.head['Smoke TCs'], back.head['Automation candidates'], back.head['Requirement IDs covered'], back.head['Spec-folder copy'], back.head['App validation progress']], ['3 (2/0/1; 0 with a language pass)', '0', '3 of 3', 'REQ-2, REQ-4, REQ-6', '—', '0/3 TCs observed live (0%)']);
  yes('validation counts', /0 validated \/ 0 enhanced \/ 0 inferred \/ 0 discrepancy \/ 0 not-implemented \/ 3 draft/.test(back.head['MCP validation']));
  yes('scope names the slice', /Slice of TEST-CASES-orders\.md: TC-003, TC-004, TC-007\.$/.test(back.head.Scope));
  yes('coverage rows filtered', /\| AC2 \| REQ-2 \| TC-003 \|/.test(s.tc) && !/\| AC1 \|/.test(s.tc) && /\| AC4 \| REQ-4 \| TC-004 \|/.test(s.tc));
  eq('manual-only recomputed', rc.sliceDoc(TCTEXT, DATATEXT, ['TC-006', 'TC-013']).tc.match(/^\*\*Manual-only scenarios:\*\* (.*)$/m)[1], '2 (High 1 · Medium 0 · Low 1)');
  yes('derived bullet kept only for its TC', /- TC-004 — B1/.test(s.tc) && !/- TC-004 — B1/.test(rc.sliceDoc(TCTEXT, DATATEXT, ['TC-003']).tc));
  yes('test data: used-by lists filtered, rows kept', /\| A2 \| Viewer \| viewer\.user \| READY \| TC-004 \|/.test(s.data) && /\| A1 \| Administrator \| admin\.user \| READY \| TC-003, TC-007 \|/.test(s.data) && /\| D2 \| "Order 1002" \| [^|]+\| — \|/.test(s.data));
  eq('unknown id refused', codes(rc.sliceDoc(TCTEXT, DATATEXT, ['TC-003', 'TC-099'])), ['unknown-tc']); eq('duplicate refused', codes(rc.sliceDoc(TCTEXT, DATATEXT, ['TC-003', 'TC-003'])), ['duplicate-id']);
  const out = path.join(TMP, 'slice'); const dry = cli(['slice', '--tc', path.join(P0, REL.tc), '--ids', 'TC-001,TC-013', '--out', out]); yes('dry run writes nothing', dry.json.ok && dry.json.written === false && !fs.existsSync(out));
  const wr = cli(['slice', '--tc', path.join(P0, REL.tc), '--ids', 'TC-001,TC-013', '--out', out, '--write']); yes('--write writes both files', wr.json.written && fs.existsSync(path.join(out, 'TEST-CASES-orders.md')) && fs.existsSync(path.join(out, 'TEST-DATA-orders.md')));
});

test('answers file: names only — a secret value is refused', ({ eq, yes }) => {
  const good = [['approval', 'approve'], ['base_url_E1', 'https://qa.example.test'], ['env_class', 'test'], ['env_notes', 'none'], ['username_A1', 'admin.user'], ['login_A1', 'secrets A1_USER A1_PASSWORD'], ['login_A2', 'attended'], ['data_changes', 'yes'], ['implementation_status', 'not sure'], ['data_D2', 'READY — Order 1002'], ['report_folder', 'Testing/Test-Execution/US-7-orders/run-1/group-A/report'], ['session_tag', 'gA'], ['learning_notes', 'Testing/Test-Execution/US-7-orders/run-1/group-A/LEARNING-NOTES.md'], ['recheck_failures', 'yes'], ['authorize_revision', 'no'], ['data_changes_tcs', 'TC-003, TC-011'], ['credential_vars_A1', 'QC_ADMIN_USER QC_ADMIN_PASSWORD']];
  yes('the full set passes', rc.checkAnswers(good).ok); eq('round trip', rc.parseAnswers(rc.writeAnswers(good)), good);
  eq('a password key', codes(rc.checkAnswers([['password_A1', 'x']])), ['secret-key']); eq('a token key', codes(rc.checkAnswers([['api_token', 'x']])), ['secret-key']);
  eq('a value in the login form', codes(rc.checkAnswers([['login_A1', 'secrets admin.user Sup3rSecret!']])), ['bad-value']); eq('a secret-shaped value', codes(rc.checkAnswers([['env_notes', 'password: hunter2']])), ['secret-value']);
  eq('credentials in the URL', codes(rc.checkAnswers([['base_url_E1', 'https://user:pw@qa.example.test']])), ['secret-value']); eq('unknown key', codes(rc.checkAnswers([['colour', 'blue']])), ['unknown-key']);
  eq('unknown class', codes(rc.checkAnswers([['env_class', 'qa']])), ['bad-value']); eq('twice', codes(rc.checkAnswers([['approval', 'approve'], ['approval', 'unapproved']])), ['duplicate-key']);
  const f = path.join(TMP, 'answers', 'ANSWERS.md'); const bad = cli(['answers', '--out', f, '--set', 'login_A1=secrets admin.user Sup3rSecret!', '--write']); yes('a refused file is not written', bad.json.ok === false && !fs.existsSync(f));
  const ok = cli(['answers', '--out', f, '--set', 'approval=approve', '--set', 'login_A1=secrets A1_USER A1_PASSWORD', '--write']); yes('written', ok.json.written && cli(['answers', '--check', f]).json.ok);
});

test('routing: every rule with the input that decides it; T3 skips 5.1', ({ eq }) => {
  const base = { human: false, apiDb: false, smoke: false, candidate: true, data: 'ready', implemented: 'yes', automated: 'none', helper: 'no', changing: 'no', core: 'no', special: '—', consumes: 'no' };
  const r = (over) => { const x = rc.route({ ...base, ...over }); return [x.rule, x.skill, x.input]; };
  eq('1', r({ data: 'missing', implemented: 'no', human: true }), [1, 'not-run', 'TC + data look']); eq('2', r({ implemented: 'no', special: 'visual' }), [2, 'pending', 'code']); eq('3', r({ special: 'visual', human: true }), [3, 'person', 'TC']);
  eq('4', r({ human: true, automated: 'same' }), [4, '13', 'TC']); eq('5 — also in a changing area', r({ automated: 'same', changing: 'yes', core: 'yes' }), [5, 'lead', 'automation map']); eq('6', r({ automated: 'changed', changing: 'yes' }), [6, '5.1>5.2', 'automation map']);
  eq('7', r({ automated: 'no-hash' }), [7, '5.2', 'automation map']); eq('8 helper — even in a changing area', r({ apiDb: true, helper: 'yes', changing: 'yes' }), [8, '5.2', 'TC + code']); eq('8 no helper', r({ apiDb: true }), [8, 'listed', 'TC + code']);
  eq('9 before 10', r({ changing: 'yes', core: 'yes', smoke: true }), [9, '13', 'code']); eq('10 — even for smoke', r({ core: 'yes', smoke: true }), [10, '5.1>5.2', 'strategy']); eq('11', r({ smoke: true, special: 'race' }), [11, '13', 'TC']);
  eq('12 helper', r({ special: 'race', helper: 'yes' }), [12, '5.2', 'code']); eq('12 no helper', r({ special: 'race' }), [12, '13', 'code']); eq('13 risk', r({ special: 'risk' }), [13, '13', 'TC + code']); eq('13 ai', r({ special: 'ai', candidate: false }), [13, '13', 'TC + code']);
  eq('14', r({}), [14, '5.1>5.2', 'TC + strategy']); eq('15', r({ candidate: false }), [15, '13', 'TC']);
  for (const [n, over] of [[6, { automated: 'changed' }], [10, { core: 'yes' }], [14, {}]]) { const x = rc.route({ ...base, ...over, consumes: 'once' }); eq('T3 on rule ' + n, [x.rule, x.skill, x.t3], [n, '5.2', true]); }
  eq('T3 does not touch a CLI case', rc.route({ ...base, candidate: false, consumes: 'once' }).skill, '13');
});

test('plan check: the fixture plan passes; a broken plan is refused', ({ eq, yes }) => {
  const check = (text, opts) => rc.checkPlan(rc.parsePlan(text), { main: doc() }, opts); const good = check(PLANTEXT);
  yes('good plan ok: ' + JSON.stringify(good.problems), good.ok); eq('coverage', good.counts, { tcs: 13, grouped: 11, notRun: 2, notSelected: 0 });
  eq('parallel', Object.fromEntries(good.groups.map((g) => [g.name, g.parallelWith])), { L: ['C'], A: ['C'], C: ['L', 'A'], B: [], D: [] });
  eq('gate inputs', [good.gate.lead, good.gate.cli, good.gate.kind], [['main#TC-002'], ['main#TC-001'], "the lead's re-runs and the skill 13 smoke group"]);
  const rep = (a, b) => { if (!PLANTEXT.includes(a)) throw new Error('fixture line not found: ' + a); return PLANTEXT.replace(a, b); }; const has = (text, code, opts) => { const c = codes(check(text, opts)); return c.includes(code) ? true : c; };
  eq('a TC with no Routing row', has(PLANTEXT.split('\n').filter((l) => !l.startsWith('| main | TC-007 | ready')).join('\n'), 'routing-row-missing'), true);
  eq('a TC in two groups', has(rep('| C | main | 13 | sonnet | D | — | TC-013 |', '| C | main | 13 | sonnet | D | — | TC-013, TC-001 |'), 'tc-in-two-groups'), true);
  eq('a TC in no group', has(rep('| B | L | TC-001, TC-005, TC-006, TC-008, TC-010', '| B | L | TC-001, TC-005, TC-006, TC-008'), 'tc-in-no-group'), true);
  eq('a wrong rule', has(rep('| no | no | — | no | 11 | 13 | A |', '| no | no | — | no | 14 | 5.1>5.2 | A |'), 'routing-mismatch'), true);
  eq('T3: consumed data in a 5.1 group', has(rep('| D | main | 5.2 | sonnet | A | B | TC-011 |', '| D | main | 5.1>5.2 | sonnet | A | B | TC-011 |'), 'consumed-data-in-5.1'), true);
  eq('a listed TC put in a group', has(rep('| C | main | 13 | sonnet | D | — | TC-013 |', '| C | main | 13 | sonnet | D | — | TC-013, TC-009 |'), 'listed-tc-in-a-group'), true);
  eq('no Not-run row', has(PLANTEXT.split('\n').filter((l) => !l.startsWith('| main | TC-012 | [DB]')).join('\n'), 'not-run-row-missing'), true);
  eq('step cap', has(PLANTEXT, 'group-over-step-cap', { stepCap: 10 }), true);
  eq('risk case on a cheaper model', has(rep('| A | main | 13 | session | B | L |', '| A | main | 13 | sonnet | B | L |'), 'risk-case-on-a-cheaper-model'), true);
  eq('same account while one changes data', has(rep('| A | main | 13 | session | B | L |', '| A | main | 13 | session | B | — |'), 'account-shared-while-changing-data'), true);
  eq('two automation writers', has(rep('| D | main | 5.2 | sonnet | A | B | TC-011 |', '| D | main | 5.2 | sonnet | A | A | TC-011 |'), 'two-automation-writers'), true);
  eq('one account in two browsers, not proven', has(rep('| B | main | 5.1>5.2 | sonnet | A | A, C |', '| B | main | 5.1>5.2 | sonnet | A | A |').replace('| main | TC-003 | ready | yes | none | no | no | no | — | no | 14 | 5.1>5.2 | B |', '| main | TC-003 | ready | yes | none | no | no | no | — | no | 14 | 5.1>5.2 | B |'), 'account-shared-while-changing-data'), true);
  const readers = rep('| A | main | 13 | session | B | L | TC-001, TC-005, TC-006, TC-008, TC-010 |', '| A | main | 13 | session | B | L, E | TC-005, TC-006, TC-008, TC-010 |\n| E | main | 13 | sonnet | D | — | TC-001 |').replace('| 11 | 13 | A | smoke', '| 11 | 13 | E | smoke');
  eq('two read-only groups on one account need the proof', has(readers, 'account-in-two-browsers-not-proven'), true); eq('… and pass with it', codes(check(readers.replace('**Same account in two browsers:** not proven', '**Same account in two browsers:** proven in the readiness look'))), []);
  const ns = rep('| main | TC-001 | ready | yes | none | no | no | no | — | no | 11 | 13 | A |', '| main | TC-001 | ready | yes | none | no | no | no | — | no | — | not-selected | — |').replace('| B | L | TC-001, TC-005, TC-006, TC-008, TC-010', '| B | L | TC-005, TC-006, TC-008, TC-010');
  eq('a smoke case is never "not selected"', [has(ns, 'smoke-not-selected'), has(ns, 'not-selected-in-full-run')], [true, true]);
  const nsOk = rep('**Scope:** everything', '**Scope:** changed only').replace('| main | TC-013 | ready | yes | none | no | no | no | — | no | 15 | 13 | C |', '| main | TC-013 | ready | yes | none | no | no | no | — | no | — | not-selected | — |').split('\n').filter((l) => !l.startsWith('| C | main | 13')).join('\n').replace('| A, C |', '| A |');
  const led = new Map([['TC-013', { run: 'run-1', phase: '1', commit: 'c1', result: 'PASS', hash: '—' }]]);
  eq('changed-only: a passed, unaffected case may be left out', codes(check(nsOk, { ledgers: { main: led } })), []); eq('… but not one without a pass', has(nsOk, 'not-selected-without-a-pass', { ledgers: { main: new Map([['TC-013', { run: 'run-1', result: 'FAIL' }]]) } }), true);
  const c = cli(['check', '--plan', path.join(P0, REL.run, 'RUN-PLAN-orders.md'), '--doc', 'main=' + path.join(P0, REL.tc), '--step-cap', '10', '--strict']); eq('CLI: a refused plan exits 1 with --strict', [c.code, c.json.ok], [1, false]);
  eq('CLI: a missing argument exits 2', cli(['check', '--plan', 'x.md']).code, 2);
});

test('data is prepared once: readers share one record, each changing group gets its own', ({ eq }) => {
  const g = (name, data, changes) => ({ name, doc: 'main', data, changes });
  eq('plan', rc.dataPlan([g('A', ['D1', 'D2'], ['D2']), g('B', ['D1'], []), g('C', ['D1', 'D2'], ['D2']), g('D', ['D2'], [])]).map((e) => [e.item, e.readers, e.changers, e.records, e.preparations]), [['D1', ['A', 'B', 'C'], [], 1, 1], ['D2', ['D'], ['A', 'C'], 3, 1]]);
  const two = PLANTEXT.replace('| A | main | 13 | session | B | L | TC-001, TC-005, TC-006, TC-008, TC-010 |', '| A | main | 13 | session | B | L | TC-001, TC-005, TC-008, TC-010 |\n| E | main | 13 | session | D | L | TC-006 |').replace('| 13 | 13 | A | cancel twice', '| 13 | 13 | E | cancel twice');
  eq('the fixture plan: D1 once for three groups', rc.checkPlan(rc.parsePlan(two), { main: doc() }).dataPlan.find((e) => e.item === 'D1').records, 1);
});

test('change-based selection: the ledger remembers the last REAL execution', ({ eq, yes }) => {
  const d = doc(); const links = new Map(d.tcs.filter((t) => t.id !== 'TC-007').flatMap((t) => t.requirement.split(', ').map((r) => [r, ['src/orders/' + r + '.ts']]))); links.delete('REQ-6');
  const none = () => new Set(); const sel = (ledger, changedSince = none) => rc.selectTcs({ tcs: d.tcs, ledger, links, changedSince }); const ids = (rows) => rows.filter((r) => r.selected).map((r) => r.id);
  const led = new Map(); const run1 = sel(led); eq('run 1: everything', ids(run1).length, 13);
  const execute = (rows, n, results = {}) => { for (const r of rows.filter((x) => x.selected)) led.set(r.id, { run: 'run-' + n, phase: String(n), commit: 'c' + n, result: results[r.id] || 'PASS', hash: '—' }); };
  execute(run1, 1, { 'TC-005': 'FAIL' });
  const run2 = sel(led); eq('run 2, no code change: smoke, the failed one, the unlinked one', ids(run2), ['TC-001', 'TC-002', 'TC-005', 'TC-007']);
  yes('an unlinked case counts as affected', /not linked to code/.test(run2.find((r) => r.id === 'TC-007').reason)); yes('not selected names the run it passed in', run2.find((r) => r.id === 'TC-003').reason === 'passed in run-1 (phase 1), not affected by the change');
  execute(run2, 2); links.set('REQ-6', ['src/orders/filter.ts']);
  const run3 = sel(led); eq('run 3, no code change: smoke only', ids(run3), ['TC-001', 'TC-002']); eq('a case left out keeps its row', led.get('TC-003').run, 'run-1');
  execute(run3, 3); eq('run 4, still no change: smoke only — "not selected" is never a reason to select', ids(sel(led)), ['TC-001', 'TC-002']);
  const changed = (commit) => (commit === 'c1' ? new Set(['src/orders/REQ-2.ts']) : new Set());
  eq('code changed since the commit of the LAST REAL execution, not of the last run', ids(sel(led, changed)), ['TC-001', 'TC-002', 'TC-003', 'TC-010', 'TC-012']);
  eq('changes that cannot be read count as affected', ids(sel(led, () => null)).length, 13);
  led.set('TC-011', { run: 'run-1', phase: '1', commit: 'c1', result: 'INCOMPLETE', hash: '—' }); led.delete('TC-009');
  eq('never passed / never executed → selected', ids(sel(led)), ['TC-001', 'TC-002', 'TC-009', 'TC-011']);
  eq('ledger round trip', [...rc.parseLedger(rc.writeLedger('orders', led, d.tcs.map((t) => t.id)))].length, led.size);
});

test('ONE smoke gate, computed by the lead', ({ eq }) => {
  const g = (list) => { const x = rc.smokeGate(list.map(([id, status, classification]) => ({ id, status, classification }))); return [x.verdict, x.failPct]; };
  eq('re-runs + the CLI smoke group', g([['TC-002', 'PASS'], ['TC-001', 'PASS'], ['TC-020', 'FAIL', 'app_bug']]), ['stopped', 33]); eq('at the limit', g([['a', 'FAIL', 'app_bug'], ['b', 'PASS'], ['c', 'PASS'], ['d', 'PASS']]), ['passed', 25]);
  eq('every smoke TC automated: the re-runs alone', g([['TC-002', 'PASS'], ['TC-003', 'PASS']]), ['passed', 0]); eq('no smoke TC has a verdict', g([['TC-001', '—'], ['TC-002', 'NOT_RUN']]), ['no gate', null]);
  eq('above 30 %, failures not classified yet', g([['a', 'FAIL', '—'], ['b', 'PASS']]), ['classify first', 50]); eq('above 30 %, mostly not application bugs', g([['a', 'FAIL', 'selector_failure'], ['b', 'FAIL', 'selector_failure'], ['c', 'FAIL', 'app_bug'], ['d', 'PASS']]), ['passed', 75]);
  eq('above 30 %, mostly application bugs', g([['a', 'FAIL', 'app_bug'], ['b', 'FAIL', 'app_bug'], ['c', 'FAIL', 'selector_failure'], ['d', 'PASS']]), ['stopped', 75]);
});

test('run status: the source of truth for --resume', ({ eq, yes }) => {
  const st = rc.initStatus(rc.parsePlan(PLANTEXT), { main: doc() }, { now: NOW }); const t = (id) => st.tcs.find((x) => x['TC-ID'] === id);
  eq('init', [st.groups.length, st.tcs.length, t('TC-009').Result, t('TC-009').Note, t('TC-001').Result], [5, 13, 'NOT_RUN', 'data missing: D4 has no known way to create it', '—']);
  eq('nothing finished yet', rc.readStatus(st).unfinished.length, 11); eq('gate before any verdict', rc.readStatus(st).smokeGate.verdict, 'no gate');
  rc.applyStatus(st, { group: 'L', state: 'done', tokens: 0, results: { 'TC-002': 'PASS' }, doc: 'main' }, { now: NOW }); rc.applyStatus(st, { group: 'A', state: 'running' }, { now: NOW });
  rc.applyStatus(st, { results: { 'TC-001': 'PASS', 'TC-005': 'FAIL:app_bug' }, doc: 'main' }, { now: NOW }); eq('gate over the re-run and the CLI smoke', [rc.readStatus(st).smokeGate.verdict, rc.readStatus(st).smokeGate.counted], ['passed', 2]);
  rc.applyStatus(st, { group: 'A', state: 'stopped — time limit', tokens: 150000, durationMs: 900000 }, { now: NOW });
  eq('a group over its time limit leaves NOT_RUN rows', ['TC-006', 'TC-008', 'TC-010'].map((id) => [t(id).Result, t(id).Note]), Array(3).fill(['NOT_RUN', 'group time limit reached'])); eq('finished cases keep their result', [t('TC-001').Result, t('TC-005').Result, t('TC-005').Classification], ['PASS', 'FAIL', 'app_bug']);
  const back = rc.parseStatus(rc.writeStatus(st)); const r = rc.readStatus(back);
  eq('--resume selects only the unfinished ones', r.unfinished.map((u) => u.id), ['TC-003', 'TC-004', 'TC-006', 'TC-007', 'TC-008', 'TC-010', 'TC-011', 'TC-013']); eq('tokens and time are summed', [r.tokens, r.durationMs], [150000, 900000]);
  eq('unknown group refused', codes(rc.applyStatus(back, { group: 'Z', state: 'done' })), ['unknown-group']); eq('unknown state refused', codes(rc.applyStatus(back, { group: 'B', state: 'sleeping' })), ['unknown-state']);
  rc.applyStatus(back, { results: { 'TC-006': 'PASS' }, doc: 'main' }); yes('a resumed case clears its note', back.tcs.find((x) => x['TC-ID'] === 'TC-006').Note === '—');
  const f = path.join(TMP, 'status', 'RUN-STATUS-orders.md'); const c = cli(['status', '--file', f, '--init', '--plan', path.join(P0, REL.run, 'RUN-PLAN-orders.md'), '--doc', 'main=' + path.join(P0, REL.tc), '--write']); yes('CLI init writes the file', c.json.written && fs.existsSync(f));
  const c2 = cli(['status', '--file', f, '--group', 'L', '--state', 'done', '--key', 'main', '--result', 'TC-002=PASS']); yes('CLI without --write changes nothing', c2.json.written === false && !/\| TC-002 \| L \| YES \| PASS/.test(read(f)));
});

test('run status: a finished group brings its own results, a stopped one brings what it had', ({ eq, yes }) => {
  const root = fresh('status-import'); const f = path.join(root, 'RUN-STATUS-orders.md'); const st0 = rc.initStatus(rc.parsePlan(PLANTEXT), { main: doc() }, { now: NOW }); fs.writeFileSync(f, rc.writeStatus(st0));
  const set = (g, state, folder) => cli(['status', '--file', f, '--group', g, '--state', state, '--folder', folder, '--root', root, '--write']).json; const row = (id) => rc.parseStatus(read(f)).tcs.find((x) => x['TC-ID'] === id);
  const L = set('L', 'done', REL.run + '/group-L'); eq('the lead\'s re-run', [L.ok, L.warnings.length, row('TC-002').Result], [true, 0, 'PASS']); set('A', 'done', REL.run + '/group-A'); eq('the group folder is enough', [row('TC-001').Result, row('TC-005').Result, row('TC-005').Classification], ['PASS', 'FAIL', 'app_bug']);
  yes('the smoke gate needs no typed result', rc.readStatus(rc.parseStatus(read(f))).smokeGate.counted >= 2);
  for (const g of ['B', 'C', 'D']) set(g, 'done', REL.run + '/group-' + g); eq('nothing executed is left as unfinished', rc.readStatus(rc.parseStatus(read(f))).unfinished.map((u) => u.id), []);
  const s2 = path.join(root, 'S2.md'); fs.writeFileSync(s2, rc.writeStatus(st0)); const run = path.join(root, REL.run, 'group-A', 'report', '.runs', 'phase-1.json'); const j = JSON.parse(read(run)); j.results = j.results.filter((r) => r.tc_id !== 'TC-006'); fs.writeFileSync(run, JSON.stringify(j));
  cli(['status', '--file', s2, '--group', 'A', '--state', 'stopped — time limit', '--folder', REL.run + '/group-A', '--root', root, '--write']); const st2 = rc.parseStatus(read(s2)); const t2 = (id) => st2.tcs.find((x) => x['TC-ID'] === id);
  eq('stopped: reported cases keep their result, the rest resume', [t2('TC-005').Result, t2('TC-006').Result, t2('TC-006').Note], ['FAIL', 'NOT_RUN', 'group time limit reached']);
  const bad = cli(['status', '--file', s2, '--group', 'B', '--state', 'done', '--folder', REL.run + '/nowhere', '--root', root]).json; eq('a wrong folder is said at once', codes({ problems: bad.warnings }), ['group-folder-without-results']);
});

test('timer: ends at the limit or as soon as the group is finished (real processes)', ({ eq }) => {
  const dir = path.join(TMP, 'timer'); fs.mkdirSync(dir, { recursive: true }); const done = path.join(dir, 'done');
  const a = cli(['timer', '--group', 'A', '--limit-ms', '300', '--done-file', done, '--poll-ms', '50']); eq('limit reached', [a.code, a.json.finished, a.json.action], [0, false, 'stop the worker']);
  fs.writeFileSync(done, 'x'); const b = cli(['timer', '--group', 'A', '--limit-ms', '60000', '--done-file', done, '--poll-ms', '50']); eq('group finished', [b.json.finished, b.json.action], [true, 'none']);
  eq('a limit above two hours is one timer of two hours, then the next', rc.TIMER_MAX_MS, 7200000);
});

// ---- the groups of the fixture run, as the lead would have recorded them
function statusOf(root) {
  const st = rc.initStatus(rc.parsePlan(PLANTEXT), { main: doc() }, { now: NOW });
  for (const [g, folder, tokens, ms] of [['L', REL.run + '/group-L', 0, 4000], ['A', REL.run + '/group-A/report', 180000, 420000], ['C', REL.run + '/group-C/report', 126000, 150000], ['B', REL.run + '/group-B/report', 230000, 600000], ['D', REL.run + '/group-D/report', 118000, 240000]]) rc.applyStatus(st, { group: g, state: 'done', folder, tokens, durationMs: ms }, { now: NOW });
  st.head.State = 'finished'; return rc.parseStatus(rc.writeStatus(st));
}
const mergeArgs = (root, status, extra = {}) => ({ status, key: 'main', doc: rc.parseTcDoc(read(path.join(root, REL.tc))), tcPath: path.join(root, REL.tc), root, automationRoot: path.join(root, REL.auto), reports: path.join(root, REL.reports), ledgerPath: path.join(root, REL.ledger), run: '1', commit: 'c0ffee1', now: NOW, story: 'US-7 — Orders', environment: 'test', ...extra });
const writeAll = (m) => { for (const f of m.files) { fs.mkdirSync(path.dirname(f.path), { recursive: true }); fs.writeFileSync(f.path, f.content); } for (const c of m.copies) { fs.mkdirSync(path.dirname(c.to), { recursive: true }); fs.copyFileSync(c.from, c.to); } };
const EXPECT1 = { 'TC-001': 'PASS', 'TC-002': 'PASS', 'TC-003': 'PASS', 'TC-004': 'FAIL', 'TC-005': 'FAIL', 'TC-006': 'FAIL', 'TC-007': 'INCOMPLETE', 'TC-008': 'PARTIAL — human step pending', 'TC-009': 'NOT_RUN', 'TC-010': 'INCOMPLETE', 'TC-011': 'PASS', 'TC-012': 'NOT_RUN', 'TC-013': 'PASS' };

test('verdict checks: no evidence → INCOMPLETE, the re-check state of each FAIL, a failed derived case', ({ eq, yes }) => {
  const root = fresh('verify'); const c = rc.collect({ status: statusOf(root), key: 'main', doc: doc(), feature: 'orders', root }); const r = (id) => c.rows.find((x) => x.id === id);
  eq('results of record', Object.fromEntries(c.rows.map((x) => [x.id, x.status])), EXPECT1);
  eq('refused passes', c.changes.map((x) => [x.tc, x.to, x.why]), [['TC-007', 'INCOMPLETE', 'no evidence: no entry for this test in the Playwright result files'], ['TC-010', 'INCOMPLETE', 'no evidence: the screenshot of the passed attempt is missing']]);
  eq('5.2: a PASS stands on its entry in the result file', [r('TC-003').entries.length, r('TC-003').entries[0].status, r('TC-003').entries[0].file], [1, 'passed', 'Testing/Automation/qc-results/run-b1.json']);
  eq('the lead: a PASS stands on its entry', [r('TC-002').status, r('TC-002').entries[0].file], ['PASS', REL.run + '/group-L/rerun-1.json']);
  eq('re-check states', [r('TC-005').recheck, r('TC-006').recheck, r('TC-004').recheck], ['reproduced', 'not re-checked — data consumed', 'pending']);
  yes('a failed derived case needs confirmation', r('TC-004').needsConfirmation === true && /^needs confirmation/.test(r('TC-004').reason));
  eq('classification carries the reason form', [r('TC-007').classification, r('TC-009').classification, r('TC-008').classification], ['incomplete: no evidence', 'not started: data missing: D4 has no known way to create it', 'human step: 3']);
  const again = rc.collect({ status: statusOf(root), key: 'main', doc: doc(), feature: 'orders', root, rechecks: { 'TC-004': 'not reproduced' }, repreparable: ['TC-006'] });
  eq('a re-check by the lead, and data lane C can prepare again', [again.rows.find((x) => x.id === 'TC-004').recheck, again.rows.find((x) => x.id === 'TC-006').recheck], ['intermittent', 'pending']);
  const st2 = statusOf(root); for (const g of st2.groups) g['Report folder'] = g['Report folder'].replace(/\/report$/, ''); const viaGroup = rc.collect({ status: st2, key: 'main', doc: doc(), feature: 'orders', root });
  eq('the group folder is accepted as well as its report folder', Object.fromEntries(viaGroup.rows.map((x) => [x.id, x.status])), EXPECT1); eq('no empty group', rc.emptyDone(viaGroup.groups), []);
  st2.groups.find((g) => g.Group === 'C')['Report folder'] = 'Testing/nowhere'; eq('a done group with no results is a problem', rc.emptyDone(rc.collect({ status: st2, key: 'main', doc: doc(), feature: 'orders', root }).groups).map((p) => [p.code, p.group]), [['group-done-without-results', 'C']]);
  const made = doc(); made.byId.get('TC-006').dataEffect = 'creates'; eq('a case that creates its own record can always run again', rc.collect({ status: statusOf(root), key: 'main', doc: made, feature: 'orders', root }).rows.find((x) => x.id === 'TC-006').recheck, 'pending');
  fs.writeFileSync(path.join(root, 'Testing/Automation/qc-results/run-b1.json'), read(path.join(root, 'Testing/Automation/qc-results/run-b1.json')).replace('"status": "passed"', '"status": "failed"'));
  const dis = rc.collect({ status: statusOf(root), key: 'main', doc: doc(), feature: 'orders', root }); eq('a PASS the result file contradicts is refused', dis.changes.find((x) => x.tc === 'TC-003').why, 'no evidence: the Playwright result file says fail for this test');
  const v = cli(['verify', '--status', (() => { const f = path.join(root, 'RUN-STATUS.md'); fs.writeFileSync(f, rc.writeStatus(statusOf(root))); return f; })(), '--key', 'main', '--tc', path.join(root, REL.tc), '--root', root]); yes('CLI verify', v.code === 0 && v.json.groups.length === 5 && v.json.rows.length === 13);
});

let P1 = null; let P2 = null;
test('merge, phase 1: one report in skill 13\'s shape from 13, 5.2 and lead groups', ({ eq, yes }) => {
  const root = fresh('merge'); const m = rc.buildMerge(mergeArgs(root, statusOf(root))); yes('ok: ' + JSON.stringify(m.problems), m.ok); writeAll(m); P1 = root;
  eq('numbers', [m.phase, m.outcome, m.totals, m.executed, m.passRate, m.gate], [1, 'FAILURES', { total: 13, passed: 5, failed: 3, incomplete: 2, skipped: 0, not_run: 2, partial: 1 }, 11, 45, 'passed — fail% 0% — no action needed']);
  eq('bugs', [m.bugs.new, m.bugs.counts, m.needsConfirmation], [['BUG-1', 'BUG-2'], { open: 2, resolved: 0, notChecked: 0, total: 2 }, ['TC-004']]);
  const rep = read(path.join(root, REL.reports, 'TEST-RUN-REPORT-orders.md')); const bug = read(path.join(root, REL.reports, 'BUG-REPORT-orders.md')); const run = JSON.parse(read(path.join(root, REL.reports, '.runs/phase-1.json')));
  yes('header', /^\*\*Latest phase:\*\* 1$/m.test(rep) && /^\*\*Status:\*\* FAILURES$/m.test(rep) && /^\*\*Latest results:\*\* 5 passed · 3 failed · 2 incomplete · 0 skipped · 2 not run · 1 partial of 13 TCs$/m.test(rep));
  yes('scope line: pass rate is passed / executed', rep.includes('- **Scope:** 11 executed of 13 · pass rate 45% (passed / executed) · 2 not run'));
  yes('a status carries no reason (only PARTIAL does)', /\| TC-009 \| REQ-8 \| [^|]+\| NOT_RUN \| positive \|/.test(rep) && /\| TC-009 \| NOT_RUN \| data missing: D4 has no known way to create it \|/.test(rep) && /\| TC-008 \| REQ-7 \| [^|]+\| PARTIAL — human step pending \|/.test(rep));
  yes('5.2 FAIL: the failure image is copied and linked', fs.existsSync(path.join(root, REL.auto, 'screenshots/US-7-orders/phase-1/TC-004/playwright--none--r0/TC-004.png')) && rep.includes('[failed](../../screenshots/US-7-orders/phase-1/TC-004/playwright--none--r0/TC-004.png)'));
  yes('skill 13 evidence keeps its folders (the re-check image too)', ['TC-001/manual-cli--none--r0/attempt-1.png', 'TC-005/manual-cli--none--r0/recheck-1.png', 'TC-013/manual-cli--none--r0/attempt-1.png'].every((f) => fs.existsSync(path.join(root, REL.auto, 'screenshots/US-7-orders/phase-1', f))));
  yes('a refused PASS links no missing image', /\| TC-010 \|[^\n]*\| INCOMPLETE \|[^\n]*\| incomplete: no evidence \| — \|/.test(rep));
  yes('the bug file: ids, re-check notes, no bug for the derived case', /^\*\*Bugs:\*\* 2 open · 0 resolved · 0 not checked this run of 2$/m.test(bug) && bug.includes('  - phase 1 — FAIL: found by group A (skill 13); re-check: reproduced') && bug.includes('  - phase 1 — FAIL: found by group A (skill 13); not re-checked — data consumed') && !/TC-004/.test(bug));
  yes('deviations name the groups and the evidence rule', rep.includes('- Merged run — skill 4, run 1: group L = skill lead (1 TCs) · group A = skill 13 (5 TCs) · group C = skill 13 (1 TCs) · group B = skill 5.1>5.2 (3 TCs) · group D = skill 5.2 (1 TCs)') && rep.includes("the evidence of a PASS is the test's passed entry in the Playwright result files") && rep.includes('- TC-004: a derived expectation failed — reported as "needs confirmation"'));
  eq('run file', [run.schema, run.phase, run.results.length, run.totals.passed, run.results.find((r) => r.tc_id === 'TC-003').result_entries[0].status, run.results.find((r) => r.tc_id === 'TC-005').recheck, run.run_control.groups.length], ['skill6-run/1', 1, 13, 5, 'passed', 'reproduced', 5]);
  const led = rc.parseLedger(read(path.join(root, REL.ledger))); eq('ledger: only real executions', [led.size, led.has('TC-009'), led.get('TC-007').result, led.get('TC-008').result, led.get('TC-001').commit], [11, false, 'INCOMPLETE', 'PARTIAL', 'c0ffee1']);
  eq('cost per group', m.cost.map((c) => [c.group, c.tcs, c.tokensPerTc]), [['L', 1, 0], ['A', 5, 36000], ['C', 1, 126000], ['B', 3, 76667], ['D', 1, 118000]]);
  const dry = rc.buildMerge(mergeArgs(fresh('merge-dry'), statusOf(path.join(TMP, 'merge-dry')))); yes('buildMerge writes nothing by itself', !fs.existsSync(path.join(TMP, 'merge-dry', REL.reports)) && dry.files.length === 4);
});

test('merge, phase 2 (changed only): bug ids are stable, earlier phases untouched, not-selected cases are NOT_RUN', ({ eq, yes }) => {
  if (!P1) throw new Error('phase 1 did not run'); const root = P1; const before = read(path.join(root, REL.reports, 'TEST-RUN-REPORT-orders.md')); const phase1 = before.slice(before.indexOf('## Phase 1'));
  // run 2: group A ran TC-001 (smoke), TC-005 (now passes) and TC-006 (fails again — the worker words the bug differently)
  const runFile = path.join(root, REL.run, 'group-A/report/.runs/phase-1.json'); const j = JSON.parse(read(runFile)); j.results = j.results.filter((r) => ['TC-001', 'TC-005', 'TC-006'].includes(r.tc_id)); const t5 = j.results.find((r) => r.tc_id === 'TC-005'); t5.status = 'PASS'; t5.classification = '—'; t5.failure_screenshot = null; fs.writeFileSync(runFile, JSON.stringify(j));
  const gb = path.join(root, REL.run, 'group-A/report/BUG-REPORT-orders.md'); const parts = read(gb).split(/^(?=### BUG-)/m); fs.writeFileSync(gb, parts[0] + parts[2].replace('### BUG-2 — ' + parts[2].split('\n')[0].slice(12), '### BUG-1 — The order is cancelled a second time when the user goes Back and cancels again'));
  const rp = path.join(root, REL.run, 'group-A/report/TEST-RUN-REPORT-orders.md'); fs.writeFileSync(rp, read(rp).replace('- TC-005 re-check: reproduced', '- TC-006 re-check: reproduced'));
  const st = { head: { Feature: 'orders', Run: '2', State: 'finished' }, groups: [{ Group: 'A', Doc: 'main', Skill: '13', State: 'done', 'Report folder': REL.run + '/group-A/report', Tokens: '170000', Duration: '300000', Started: '—', Finished: '—', Note: '—' }],
    tcs: doc().tcs.map((t) => ({ Doc: 'main', 'TC-ID': t.id, Smoke: t.smoke ? 'YES' : 'NO', Classification: '—', ...(['TC-001', 'TC-005', 'TC-006'].includes(t.id) ? { Group: 'A', Result: '—', Note: '—' } : { Group: '—', Result: 'NOT_RUN', Note: ['TC-002', 'TC-003', 'TC-011', 'TC-013'].includes(t.id) ? 'not selected: passed in phase 1, not affected by the change' : 'in no group of this run' }) })) };
  const ledger = rc.parseLedger(read(path.join(root, REL.ledger))); const m = rc.buildMerge(mergeArgs(root, st, { run: '2', commit: 'beef002', ledger, now: '2026-01-13T09:00:00.000Z' })); yes('ok: ' + JSON.stringify(m.problems), m.ok); writeAll(m); P2 = root;
  const rep = read(path.join(root, REL.reports, 'TEST-RUN-REPORT-orders.md')); const bug = read(path.join(root, REL.reports, 'BUG-REPORT-orders.md'));
  eq('numbers', [m.phase, m.outcome, m.totals.passed, m.totals.failed, m.totals.not_run, m.executed, m.passRate, m.notSelected], [2, 'FAILURES', 2, 1, 10, 3, 67, 4]);
  yes('the earlier phase section is byte-identical', rep.includes(phase1.replace(/\n*$/, '\n')) && rep.indexOf('## Phase 2') > rep.indexOf('## Phase 1'));
  eq('run history: one row per phase, the Partial column kept', rep.split('\n').filter((l) => /^\| [12] \| 2026-01-1[23] \|/.test(l)).map((l) => rc.splitRow(l).length), [12, 12]);
  yes('header moved to phase 2', /^\*\*Latest phase:\*\* 2$/m.test(rep) && /^\*\*Latest results:\*\* 2 passed · 1 failed · 0 incomplete · 0 skipped · 10 not run of 13 TCs$/m.test(rep));
  yes('a not-selected case: NOT_RUN, its reason in the Skips table, not in the pass rate', /\| TC-003 \| REQ-2 \| [^|]+\| NOT_RUN \|/.test(rep.slice(rep.indexOf('## Phase 2'))) && rep.includes('| TC-003 | NOT_RUN | not selected: passed in phase 1, not affected by the change |') && rep.includes('- **Scope:** 3 executed of 13 · pass rate 67% (passed / executed) · 10 not run (4 not selected)'));
  eq('the same TC and symptom keep the bug id', [m.bugs.new, m.bugs.known.map((k) => k.bug), m.bugs.counts], [[], ['BUG-2'], { open: 1, resolved: 1, notChecked: 0, total: 2 }]);
  yes('BUG-1 resolved by the passing retest, BUG-2 history appended, entries not rewritten', /### BUG-1 —[^\n]*\n(?:- [^\n]*\n)*?- \*\*Status:\*\* resolved \(phase 2\)/.test(bug) && bug.includes('  - phase 2 — PASS: retest passed (group A)') && bug.includes('  - phase 2 — FAIL: seen again by group A (skill 13); re-check: reproduced') && bug.includes("### BUG-2 — The system doesn't stop a second cancellation when the user goes Back and cancels again") && bug.includes('  - phase 1 — FAIL: found by group A (skill 13); not re-checked — data consumed'));
  const led = rc.parseLedger(read(path.join(root, REL.ledger))); eq('the ledger moves only for a real execution', [led.get('TC-005'), led.get('TC-003').run, led.get('TC-003').commit, led.get('TC-013').run], [{ run: 'run-2', phase: '2', commit: 'beef002', result: 'PASS', hash: '—' }, 'run-1', 'c0ffee1', 'run-1']);
  // run 3: BUG-2's TC is not run → not-checked-this-run
  const st3 = { ...st, head: { ...st.head, Run: '3' }, tcs: st.tcs.map((t) => (t['TC-ID'] === 'TC-006' ? { ...t, Group: '—', Result: 'NOT_RUN', Note: 'group time limit reached' } : t)) };
  const m3 = rc.buildMerge(mergeArgs(root, st3, { run: '3', commit: 'beef003', ledger: led, now: '2026-01-14T09:00:00.000Z' })); eq('a bug whose TC did not run', [m3.phase, m3.bugs.counts], [3, { open: 0, resolved: 1, notChecked: 1, total: 2 }]);
});

test('a story report in 5.2\'s shape is never rewritten', ({ eq, yes }) => {
  const root = fresh('other-shape'); const rp = path.join(root, REL.reports, 'TEST-RUN-REPORT-orders.md'); fs.mkdirSync(path.dirname(rp), { recursive: true }); const old = read(path.join(root, REL.run, 'group-D/report/TEST-RUN-REPORT-orders.md')); fs.writeFileSync(rp, old);
  const m = rc.buildMerge(mergeArgs(root, statusOf(root))); eq('refused', [m.ok, codes(m), m.files.length, m.copies.length], [false, ['story-report-in-5.2-shape'], 0, 0]); yes('the old file is untouched', read(rp) === old);
  const f = path.join(root, 'RUN-STATUS.md'); fs.writeFileSync(f, rc.writeStatus(statusOf(root)));
  const c = cli(['merge', '--status', f, '--key', 'main', '--tc', path.join(root, REL.tc), '--root', root, '--automation-root', path.join(root, REL.auto), '--reports', path.join(root, REL.reports), '--write', '--strict']); eq('CLI: nothing written, exit 1', [c.code, c.json.written, fs.existsSync(path.join(root, REL.reports, '.runs'))], [1, false, false]);
  const inv = cli(['inventory', '--doc', 'main=' + path.join(root, REL.tc), '--reports', 'main=' + path.join(root, REL.reports)]); yes('the inventory says so before the plan', /^5.2 — never rewritten/.test(inv.json.docs.main.storyReport.shape));
});

test('the merged report passes skill 13\'s renderer with --strict (phase 1 and phase 2)', ({ eq }) => {
  const s13 = sibling('link-qc-13-run-manual-tests-with-playwright-cli', '13-run-manual-tests-with-playwright-cli'); if (!s13) return { skipped: 'skill 13 is not a sibling folder' };
  if (!P2) throw new Error('the merge cases did not run');
  const r = spawnSync(process.execPath, [path.join(s13, 'scripts', 'render-run-report.mjs'), '--report', path.join(P2, REL.reports, 'TEST-RUN-REPORT-orders.md'), '--bugs', path.join(P2, REL.reports, 'BUG-REPORT-orders.md'), '--runs', path.join(P2, REL.reports, '.runs'), '--strict'], { encoding: 'utf8' });
  let j = {}; try { j = JSON.parse(r.stdout); } catch { /* shown below */ }
  eq('renderer', [r.status, j.gate, (j.mismatches || []).length, (j.errors || []).length], [0, 'PASS', 0, 0]);
  eq('warnings', (j.warnings || []).map((w) => w.kind).filter((k) => k !== 'tracker-missing'), []);
});

test('inventory: one read of the documents for the lead', ({ eq, yes }) => {
  const root = fresh('inventory'); const strategy = path.join(root, 'plan.md'); fs.writeFileSync(strategy, ['# Detailed Testing Plan', '', '### 5.1 Traceability', '', '| Requirement IDs | TR | Priority | TA | E2E | Existing test cases | Gap |', '|---|---|---|---|---|---|---|', '| REQ-2 | TR-1 | Critical | TA-1 regression pack | E2E-1 | — | — |', '| REQ-4 | TR-2 | Low | — | — | — | — |', ''].join('\n'));
  const j = cli(['inventory', '--doc', 'main=' + path.join(root, REL.tc), '--strategy', strategy]).json; const t = (id) => j.docs.main.tcs.find((x) => x.id === id);
  eq('counts', j.docs.main.counts, { tcs: 13, smoke: 2, candidates: 9, human: 1, apiDb: 1, steps: 29, derived: 1 }); eq('strategy', [j.strategy, t('TC-003').priority, t('TC-003').core, t('TC-004').priority, t('TC-004').core, t('TC-001').priority], ['used', 'Critical', true, 'Low', false, null]);
  eq('a case that may use its data up is flagged for the data look', j.docs.main.tcs.filter((x) => x.mayConsume).map((x) => x.id), ['TC-006', 'TC-011']); yes('test data', j.docs.main.data.items.length === 4 && j.docs.main.storyReport.shape === 'none' && j.docs.main.selection === null);
});

test('unattended mode: the four skills and this script agree', ({ eq, yes }) => {
  const dir = (full) => sibling(full, full.replace(/^link-qc-/, '')); const d13 = dir('link-qc-13-run-manual-tests-with-playwright-cli'); const d4 = dir('link-qc-5.1-validate-test-cases-live-in-app-lite'); const d5 = dir('link-qc-5.2-automate-and-run-playwright-tests-lite'); const d3 = dir('link-qc-3L-design-manual-test-cases-lite');
  if (!d13 || !d4 || !d5 || !d3) return { skipped: 'skills 13, 5.1, 5.2 and 3L are not all sibling folders' };
  const u13 = read(path.join(d13, 'references', 'unattended.md')); const t4 = read(path.join(d4, 'SKILL.md')); const t5 = read(path.join(d5, 'SKILL.md')); const t3 = read(path.join(d3, 'SKILL.md'));
  const cut = (t, a, b) => { const i = t.indexOf(a); const j = t.indexOf(b, i + 1); return i < 0 || j < 0 ? '' : t.slice(i, j); };
  const b4 = cut(t4, '**Unattended** (`--answers', '## 3. Walk every TC'); const b5 = cut(t5, '**`--unattended [--answers <file>]`**', '## 3. '); const b3 = cut(t3, '**`--unattended`** (started', '## 3. ');
  yes('each skill has its unattended text', !!(b4 && b5 && b3 && u13));
  const asks = [['13 not approved', u13, /`approval`/], ['13 base URL', u13, /`base_url_E\{n\}`[\s\S]*BLOCKED/], ['13 username', u13, /`username_A\{n\}`/], ['13 login method', u13, /`login_A\{n\}`/], ['13 implementation status', u13, /`implementation_status`[\s\S]*not sure/], ['13 environment notes', u13, /`env_notes`/], ['13 data changes', u13, /`data_changes`/], ['13 attended login', u13, /attended login needs a person/], ['13 consent', u13, /no consent ask/], ['13 keep / clean up', u13, /no keep \/ clean-up question/], ['13 open questions', u13, /never asked; its TC is\s+`INCOMPLETE`/],
    ['5.1 base URL', b4, /`base_url_E\{n\}`[\s\S]*BLOCKED/], ['5.1 login', b4, /`login_A\{n\}`/], ['5.1 data changes', b4, /`data_changes: yes` \| no/], ['5.1 implementation status', b4, /`implementation_status` \| not sure/], ['5.1 username', b4, /`username_A\{n\}`/], ['5.1 revise approved', b4, /`authorize_revision: yes` \| no/],
    ['5.2 opening round', b5, /= `--pipeline`, always this PC/], ['5.2 not approved', b5, /missing: run unapproved/], ['5.2 credential names', b5, /`credential_vars_A\{n\}`/], ['5.2 result files', b5, /--reporter=line,json[\s\S]*## Result files/],
    ['3L approved document', b3, /write nothing: `BLOCKED — approved document, not overwritten`/], ['3L waits', b3, /→ the `\[HUMAN\]` step/], ['3L ambiguity', b3, /business ambiguity → no TC, an open question/], ['3L spec-folder copy', b3, /spec-folder copy → no/]];
  for (const [name, text, re] of asks) yes('a default for: ' + name, re.test(text));
  yes('Production is never defaulted away (13)', /treated as \*\*Production\*\*: no data change, no preparation/.test(u13) && /never, whatever the answers file says/.test(u13)); yes('Production is never defaulted away (5.1)', /anything else is Production: no data change/.test(b4));
  const line = '`Unattended defaults applied: point = default; …` — or `Unattended defaults applied: none`'; eq('the same return line in the four skills', [u13, b4, b5, b3].map((t) => t.includes(line)), [true, true, true, true]);
  eq('no model line and no script pointer in a lite skill', [t3, t4, t5].map((t) => /^model:/m.test(t)).concat([b3, b4, b5].map((t) => /\.mjs/.test(t))), Array(6).fill(false));
  const keys = { 13: ['approval', 'base_url_E{n}', 'env_class', 'env_notes', 'username_A{n}', 'login_A{n}', 'data_changes', 'implementation_status', 'data_D{n}', 'report_folder', 'session_tag', 'learning_notes', 'recheck_failures'], '5.1': ['base_url_E{n}', 'env_class', 'username_A{n}', 'login_A{n}', 'data_changes', 'implementation_status', 'data_D{n}', 'session_tag', 'learning_notes', 'authorize_revision'], '5.2': ['approval', 'env_class', 'base_url_E{n}', 'data_changes_tcs', 'credential_vars_A{n}', 'report_folder', 'learning_notes', 'session_tag'] };
  for (const [skill, text] of [['13', u13], ['5.1', b4], ['5.2', b5]]) for (const k of keys[skill]) { yes('skill ' + skill + ' names the key ' + k, text.includes(k)); yes('this script accepts the key ' + k, rc.ANSWER_KEYS.some(([re]) => re.test(k.replace('{n}', '1')))); }
  const named = new Set(Object.values(keys).flat().map((k) => k.replace('{n}', '1'))); eq('this script accepts no key the skills do not name', rc.ANSWER_KEYS.filter(([re]) => ![...named].some((k) => re.test(k))).length, 0);
});

// ---- project journeys: a sample project with three specs, one part file per spec
const JFIX = path.join(HERE, 'fixtures', 'journeys'); const STRAT = 'Testing/Test-Strategy/detailed-testing-plan.md'; const JSTORY = { 1: 'submit', 2: 'approve', 3: 'close' }; const JREQ = { 1: ['REQ-1', 'REQ-2'], 2: ['REQ-20'], 3: ['REQ-30'] };
const put = (root, rel, text) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); return p; };
const miniTc = (rows) => ['# Test Cases — x', '**Status:** APPROVED', '**Total test cases:** ' + rows.length, '', '## Summary', '| ID | Type | Requirement | Stage | Smoke |', '|---|---|---|---|---|', ...rows.map((x) => '| ' + [x[0], x[2] ? 'negative' : 'happy-path', x[1], x[2] ? '@negative' : '@positive', 'NO'].join(' | ') + ' |'), '', '## Test Cases', ...rows.flatMap((x) => ['### ' + x[0] + ' — case', '- **Type:** ' + (x[2] ? 'negative' : 'happy-path'), '- **Requirement:** ' + x[1], '- **Stage:** ' + (x[2] ? '@negative' : '@positive'), '- **Steps:**', '  1. Do it — confirm it.', '- **Smoke:** NO', ''])].join('\n');
const partText = (n) => { const spec = read(path.join(JFIX, 'specs', JSTORY[n] + '.md')); return read(path.join(JFIX, 'parts', 'US-' + n + '-' + JSTORY[n] + '.md')).replace('{hash}', rc.sha256(spec).slice(0, 12)); };
function addSpec(root, n, { result = 'PASS', part = true } = {}) {
  const k = JSTORY[n]; put(root, 'docs/specs/' + k + '.md', read(path.join(JFIX, 'specs', k + '.md'))); if (part) put(root, 'Testing/Journeys/specs/US-' + n + '-' + k + '.md', partText(n));
  put(root, 'Testing/Manual_Test/TestCases/US-' + n + '-' + k + '/TEST-CASES-' + k + '.md', miniTc([...JREQ[n].map((q, i) => ['TC-00' + (i + 1), q]), ['TC-009', JREQ[n][0], true]]));
  if (result) put(root, 'Testing/Test-Execution/US-' + n + '-' + k + '/TC-LEDGER-' + k + '.md', rc.writeLedger(k, new Map(JREQ[n].map((q, i) => ['TC-00' + (i + 1), { run: 'run-1', phase: '1', commit: 'c1', result, hash: '—' }])), []));
}
const project = (name) => { const root = path.join(TMP, name); put(root, STRAT, read(path.join(JFIX, 'detailed-testing-plan.md'))); put(root, 'docs/specs/profile.md', read(path.join(JFIX, 'specs', 'profile.md'))); return root; };
const run = (root, over = {}) => { const x = jn.runJourneys({ root, strategy: STRAT, specs: ['docs/specs'], date: '2026-01-12', ...over }); if (over.write && x.ok) for (const f of x.files) { fs.mkdirSync(path.dirname(f.path), { recursive: true }); fs.writeFileSync(f.path, f.content); } return x; };
const J1 = (x) => x.journeys.find((j) => j.id === 'E2E-001'); const JDOC = 'Testing/Manual_Test/TestCases/JOURNEY-E2E-001-a-request-is-approved-and/TEST-CASES-e2e-001-a-request-is-approved-and.md';

test('journeys: the list is the strategy\'s section 6 — read, never written; the journey grows spec by spec', ({ eq, yes }) => {
  const root = project('j-grow'); const strat = fs.readFileSync(path.join(root, STRAT)); const rows = jn.parseJourneyRows(read(path.join(root, STRAT)));
  eq('rows', rows.map((x) => [x.id, x.roles, x.steps.length, x.priority, x.question]), [['E2E-001', ['Requester', 'Approver'], 3, 'Critical', null], ['E2E-002', ['Requester', 'Approver'], 2, 'High', 'Q-004']]); eq('numbered steps', rows[1].steps, ['The requester submits a request', 'The approver returns it']);
  addSpec(root, 1, { part: false }); const p0 = run(root, { spec: 'docs/specs/submit.md', story: 'US-1' }); eq('before writing: spec 1 belongs to both journeys', p0.current.journeys.map((c) => [c.id, c.requirementIds, c.lastSpec, c.openSteps.length]), [['E2E-001', ['REQ-1', 'REQ-2'], false, 3], ['E2E-002', ['REQ-2'], false, 2]]);
  addSpec(root, 1); const a = run(root, { spec: 'docs/specs/submit.md', story: 'US-1', write: true }); eq('spec 1', [J1(a).state, J1(a).steps.map((s) => s.state), a.offer.length], ['growing', ['written', 'missing', 'missing'], 0]); eq('what is open', J1(a).requirements.filter((q) => q.state !== 'written').map((q) => q.id + ' ' + q.state), ['REQ-20 spec not here yet', 'REQ-30 spec not here yet']);
  yes('no document while it grows', !fs.existsSync(path.join(root, JDOC))); yes('the map says so', /\| E2E-001 \| A request is approved and closed \| Critical \| 1 of 3 \| 2 of 4 \| growing \| no \|/.test(read(path.join(root, 'Testing/Journeys/JOURNEY-MAP.md'))));
  eq('the profile spec is in no journey (REQ-200 is not REQ-20)', a.noJourney, ['docs/specs/profile.md']);
  addSpec(root, 2); eq('spec 2', [J1(run(root)).state, J1(run(root)).stories], ['growing', ['US-1', 'US-2']]);
  addSpec(root, 3, { part: false }); eq('spec 3 is known before its steps are written', J1(run(root)).requirements.find((q) => q.id === 'REQ-30').state, 'spec here, steps not written'); eq('… and it is the last one', run(root, { spec: 'docs/specs/close.md', story: 'US-3' }).current.journeys.map((c) => [c.id, c.lastSpec]), [['E2E-001', true]]);
  addSpec(root, 3); put(root, 'own.md', miniTc([['TC-001', 'REQ-30'], ['TC-002', 'REQ-20, REQ-30'], ['TC-003', 'REQ-30']]).replace('### TC-003 — case', '### TC-003 — case (E2E-001)')); eq('a case 3L already designed for the path is named, for reuse', run(root, { spec: 'docs/specs/close.md', story: 'US-3', tc: 'own.md' }).current.journeys[0].existingCases, [{ tc: 'TC-002', why: 'covers REQ-20, REQ-30' }, { tc: 'TC-003', why: 'names E2E-001' }]);
  const c = run(root, { spec: 'docs/specs/close.md', story: 'US-3', write: true }); eq('complete and offered', [J1(c).state, J1(c).readiness.ready, c.offer.map((x) => [x.id, x.why, x.needsApproval])], ['complete', 'yes', [['E2E-001', 'complete and never run', true]]]);
  const d = rc.parseTcDoc(read(path.join(root, JDOC))); const tc = d.byId.get('TC-9001'); eq('the document', [d.tcs.length, tc.steps, tc.smoke, tc.candidate, tc.dataEffect, tc.accounts, tc.data, tc.requirement, d.head.Status], [1, 7, false, true, 'creates', ['A1', 'A2'], ['D11'], 'REQ-1, REQ-2, REQ-20, REQ-30', 'PENDING HUMAN REVIEW']);
  const want = [1, 2, 3].flatMap((n) => partText(n).split('**Steps:**\n')[1].trim().split('\n').map((l) => l.replace(/^\d+\. /, ''))); eq('every step is the bytes of its spec file', d.blocks.get('TC-9001').split('\n').filter((l) => /^ {2}\d+\. /.test(l)).slice(1).map((l) => l.replace(/^ {2}\d+\. /, '')), want);
  eq('a failed step names its story', J1(c).steps.map((s) => [s.story, s.tcSteps]), [['US-1', '1-3'], ['US-2', '4-5'], ['US-3', '6-7']]); const td = rc.parseTestData(read(path.join(root, JDOC).replace('TEST-CASES-', 'TEST-DATA-'))); eq('accounts by role, one row each', td.accounts.map((x) => [x.id, x.role, x.username]), [['A1', 'Requester', 'requester.user'], ['A2', 'Approver', 'approver.user']]);
  { const p2 = 'Testing/Journeys/specs/US-2-approve.md'; const keep = read(path.join(root, p2)); put(root, p2, keep.replace('**Precondition:** —', '**Precondition:** The request of step 1 shows as "New".')); const j2 = jn.evalJourney(jn.parseJourneyRows(read(path.join(root, STRAT)))[0], jn.loadParts(path.join(root, 'Testing/Journeys')), { root }); eq('the result of an earlier step is no precondition of the journey', /shows as "New"\.\n- \*\*Steps/.test(jn.buildDoc(j2).tc), false); put(root, p2, keep); }
  yes('a slice of it is a normal slice', rc.sliceDoc(read(path.join(root, JDOC)), null, ['TC-9001']).ok); { const inv = cli(['inventory', '--doc', 'j=' + path.join(root, JDOC), '--strategy', path.join(root, STRAT)]).json.docs.j.tcs[0]; eq('inventory: the highest priority of its requirements, core regression', [inv.priority, inv.core], ['Critical', true]); } eq('routed as core regression', rc.route({ ...rc.factsOf(tc, { get: () => '' }), core: 'yes' }).skill, '5.1>5.2');
  yes('"Needs Clarification" is not offered and names its question', c.journeys[1].readiness.blockers.some((b) => /Q-004/.test(b.message)) && !c.offer.some((x) => x.id === 'E2E-002')); yes('the strategy file is byte-equal', Buffer.compare(strat, fs.readFileSync(path.join(root, STRAT))) === 0);
  const pj = run(root, { scope: 'project', summary: 'Testing/Journeys/run-1/JOURNEY-SUMMARY.md', write: true }); eq('project run', pj.offer.map((x) => x.id), ['E2E-001']); yes('summary: not ready while a journey was not run', /\*\*Overall:\*\* not ready — E2E-001 was not run/.test(read(path.join(root, 'Testing/Journeys/run-1/JOURNEY-SUMMARY.md'))));
  const it = run(root, { scope: 'iteration', iteration: 'sprint-1', stories: ['US-1', 'US-2'], write: true }); eq('iteration: the confirmed specs choose the journeys', [it.ok, it.journeys.map((j) => j.id)], [true, ['E2E-001']]); eq('the next iteration proposes the others', run(root).iteration.proposed, ['US-3']); eq('an unknown story is refused', codes(run(root, { scope: 'iteration', iteration: 'x', stories: ['US-77'] })), ['unknown-story']);
  const g = run(root, { gitignore: true, write: true }); yes('one .gitignore line, once', g.ok && read(path.join(root, '.gitignore')) === 'Testing/Journeys/JOURNEY-MAP.md\n' && run(root).gitignore.present);
});

test('journeys: each readiness check blocks with its reason; this run counts', ({ eq, yes }) => {
  const make = (name) => { const root = project(name); for (const n of [1, 2, 3]) addSpec(root, n); return root; }; const why = (root, over) => J1(run(root, over)).readiness; const has = (x, code) => x.blockers.some((b) => b.code === code);
  const root = make('j-ready'); eq('ready', why(root).ready, 'yes'); addSpec(root, 2, { result: 'FAIL' }); let x = why(root); yes('a positive case that failed: ' + JSON.stringify(x.blockers), x.ready === 'no' && has(x, 'positive-case-not-passed') && /US-2 REQ-20: waits for TC-001 \(FAIL\)/.test(x.blockers[0].message));
  const tc2 = 'Testing/Manual_Test/TestCases/US-2-approve/TEST-CASES-approve.md'; x = why(root, { live: [{ tc: tc2, planned: new Set(['TC-001']) }] }); eq('planned in this run', [x.ready, x.waitsFor], ['after this run', ['US-2 TC-001']]);
  eq('passed in this run', why(root, { live: [{ tc: tc2, rows: [{ id: 'TC-001', status: 'PASS', executed: true }], planned: new Set() }] }).ready, 'yes'); yes('failed in this run', why(root, { live: [{ tc: tc2, rows: [{ id: 'TC-001', status: 'FAIL', executed: true }], planned: new Set() }] }).ready === 'no');
  fs.rmSync(path.join(root, 'Testing/Test-Execution/US-2-approve/TC-LEDGER-approve.md')); yes('never tested', has(why(root), 'not-tested'));
  put(root, 'Testing/Automation/reports/US-2-approve/TEST-RUN-REPORT-approve.md', '# Test Run Report — approve\n**Latest phase:** 1\n\n## Phase 1\n\n### Results\n| TC-ID | Status | Classification | Evidence |\n|---|---|---|---|\n| TC-001 | PASS | — | — |\n'); eq('tested by hand: its report counts', why(root).ready, 'yes');
  put(root, 'Testing/Test-Execution/US-1-submit/TC-LEDGER-submit.md', rc.writeLedger('submit', new Map([['TC-001', { result: 'PASS', run: 'run-1' }], ['TC-002', { result: 'PASS', run: 'run-1' }], ['TC-009', { result: 'FAIL', run: 'run-1' }]]), [])); x = why(root); yes('a failed negative case is a warning', x.ready === 'yes' && x.warnings.some((w) => /TC-009 FAIL/.test(w)));
  yes('Production', has(why(root, { envClass: 'production' }), 'environment'));
  const p3 = 'Testing/Journeys/specs/US-3-close.md'; put(root, p3, partText(3).replace('**Implemented:** yes', '**Implemented:** no')); yes('not implemented', has(why(root), 'not-implemented')); put(root, p3, partText(3).replace('| Requester | requester.user |', '| Requester | other.user |')); yes('two usernames for one role', why(root).needs.some((n) => /requester\.user or other\.user/.test(n)));
  put(root, p3, partText(3).replace('Requester [A1]', 'Requester [A3]')); yes('an account with no role', has(why(root), 'needs-update')); put(root, p3, partText(3));
  put(root, 'docs/specs/close.md', '# Close a request\n\nREQ-30: only an Approved request can be closed.\n'); const j = J1(run(root)); eq('a changed spec', [j.state, j.steps.map((s) => s.state)], ['needs update', ['written', 'written', 'needs update']]);
  const root2 = make('j-row'); put(root2, STRAT, read(path.join(root2, STRAT)).replace('the approver approves it →', 'the approver approves it with a comment →')); eq('a changed strategy row: only that step', J1(run(root2)).steps.map((s) => s.state), ['written', 'needs update', 'written']);
  const root3 = make('j-none'); put(root3, STRAT, '# Detailed Testing Plan\n\n## 6. Detailed End-to-End Scenarios\n\nNone.\n'); eq('no section 6 rows', [run(root3).journeys.length, /no list was confirmed/.test(run(root3).source)], [0, true]); put(root3, 'Testing/Journeys/definitions.md', read(path.join(JFIX, 'detailed-testing-plan.md')).split('## 6. Detailed End-to-End Scenarios')[1].split('Paths not')[0]); eq('the confirmed fallback list', [run(root3).journeys.length, /definitions\.md/.test(run(root3).source)], [2, true]);
});

test('journeys: an approved document is never overwritten; wording fixes go back into the spec files', ({ eq, yes }) => {
  const root = project('j-approved'); for (const n of [1, 2, 3]) addSpec(root, n); run(root, { write: true }); run(root, { promote: ['E2E-001'], write: true }); let j = J1(run(root)); eq('approved', [j.state, rc.headKeys(read(path.join(root, JDOC))).Status], ['approved', 'APPROVED']); const old = read(path.join(root, JDOC));
  put(root, 'Testing/Automation/tests/journeys/e2e-001.spec.ts', "test('[TC-9001] Validate that a request is approved and closed', async () => {});\n"); eq('automated', J1(run(root)).state, 'automated');
  const p2 = 'Testing/Journeys/specs/US-2-approve.md'; put(root, p2, partText(2) + '3. Look at the history — confirm the name of the Approver shows.\n'); const x = run(root, { write: true }); eq('a new version without a draft folder is refused', codes(x), ['approved-journey-not-overwritten']); yes('the approved bytes stay', read(path.join(root, JDOC)) === old);
  const y = run(root, { draft: 'Testing/Test-Execution/US-2-approve/run-2/journeys', write: true }); yes('the draft is in the run folder', y.ok && y.built[0].draft && fs.existsSync(path.join(root, y.built[0].file)) && read(path.join(root, JDOC)) === old); eq('it is offered as a new version', y.offer.map((o) => [o.why, o.needsApproval]), [['a new version', true]]);
  run(root, { promote: ['E2E-001'], write: true }); eq('after the yes', [rc.parseTcDoc(read(path.join(root, JDOC))).byId.get('TC-9001').steps, J1(run(root)).state], [8, 'automated']);
  const slice = rc.sliceDoc(read(path.join(root, JDOC)), null, ['TC-9001']).tc.replace('and click "Approve"', 'and click "Approve request"').replaceAll('draft — not app-validated |', 'enhanced |'); put(root, 'slice/TEST-CASES-x.md', slice); const b = run(root, { back: 'slice/TEST-CASES-x.md', write: true });
  eq('the changed step and its story', b.back.changed.map((c) => [c.step, c.story]), [[5, 'US-2']]); yes('it is in the spec file', /click "Approve request"/.test(read(path.join(root, p2)))); eq('no second approval, nothing lost', [J1(run(root)).state, J1(run(root)).newVersion], ['automated', false]);
  put(root, 'slice/TEST-CASES-y.md', slice.replace(/^ {2}8\. .*\n/m, '')); eq('another number of steps is not guessed', codes(run(root, { back: 'slice/TEST-CASES-y.md' })), ['step-count-differs']);
  put(root, 'Testing/Automation/reports/' + path.basename(path.dirname(JDOC)) + '/BUG-REPORT-e2e-001-a-request-is-approved-and.md', '# Bug Report — x\n\n## Bugs\n\n### BUG-1 — The status stays New\n- **Status:** open\n- **Actual:** at step 5 the status stays "New"\n'); eq('a bug goes to the story of its step', J1(run(root)).bugs.map((q) => [q.id, q.story]), [['BUG-1', 'US-2']]);
  const bf = 'Testing/Automation/reports/' + path.basename(path.dirname(JDOC)) + '/BUG-REPORT-e2e-001-a-request-is-approved-and.md'; const bug = (body) => { put(root, bf, '# Bug Report — x\n\n## Bugs\n\n### BUG-1 — t\n- **Status:** open\n' + body); return J1(run(root)).bugs[0].story; }; eq('"failed at step" wins over a step named in the text', bug('- **Expected:** the item of step 1 is closed\n- **Evidence:** failed at step 8: still open\n'), 'US-3'); eq('no step number: the requirement decides', bug('- **Requirement:** REQ-20\n- **Expected:** the item of step 1 shows\n- **Actual:** it does not show\n'), 'US-2');
});

test('journeys: two testers on two branches — no conflict in real git, the same map, no step lost', ({ eq, yes }) => {
  const root = project('j-git'); const git = (...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...a], { cwd: root, encoding: 'utf8' }); return x; }; if (git('--version').status !== 0) return { skipped: 'git is not installed' };
  const save = (m) => { git('add', '-A'); return git('commit', '-qm', m); }; git('init', '-q', '-b', 'main'); addSpec(root, 1); run(root, { gitignore: true, write: true }); save('spec 1');
  git('checkout', '-qb', 'two'); addSpec(root, 2); run(root, { write: true }); save('spec 2'); git('checkout', '-q', 'main'); git('checkout', '-qb', 'three'); addSpec(root, 3); const alone = run(root, { write: true }); save('spec 3'); eq('neither branch sees it complete', J1(alone).state, 'growing');
  const m = git('merge', '-q', '--no-edit', 'two'); eq('merge without a conflict', m.status, 0); const c = run(root, { write: true }); eq('after the merge it is complete and offered', [J1(c).state, c.offer.length], ['complete', 1]); const map1 = read(path.join(root, 'Testing/Journeys/JOURNEY-MAP.md')); run(root, { write: true }); yes('the map is the same on every PC', map1 === read(path.join(root, 'Testing/Journeys/JOURNEY-MAP.md')) && !/2026-/.test(map1)); yes('the map is not in git', !/JOURNEY-MAP/.test(git('ls-files').stdout));
  run(root, { promote: ['E2E-001'], write: true }); save('approved'); git('branch', '-q', 'left'); git('checkout', '-qb', 'right'); const edit = (n, line) => put(root, 'Testing/Journeys/specs/US-' + n + '-' + JSTORY[n] + '.md', partText(n) + line + '\n');
  edit(3, '3. Open the archive — confirm the request shows.'); run(root, { promote: ['E2E-001'], write: true }); save('right'); git('checkout', '-q', 'left'); edit(2, '3. Look at the history — confirm the name shows.'); run(root, { promote: ['E2E-001'], write: true }); save('left');
  const m2 = git('merge', '-q', '--no-edit', 'right'); const parts = git('diff', '--name-only', '--diff-filter=U').stdout.trim().split('\n').filter(Boolean); yes('only the built document can conflict: ' + parts, m2.status === 0 || parts.every((p) => /JOURNEY-E2E-001/.test(p))); if (parts.length) { git('checkout', '--ours', '--', ...parts); save('merged'); }
  const z = run(root, { draft: 'draft', write: true }); eq('rebuilt with every step, approval asked again', [J1(z).newVersion, z.built[0].draft, z.built[0].steps, z.offer[0].needsApproval], [true, true, 9, true]);
});

test('plan check: a journey must be ready, confirmed, not smoke, and after everything that tests its specs', ({ eq, yes }) => {
  const root = project('j-plan'); for (const n of [1, 2, 3]) addSpec(root, n); run(root, { write: true }); const jd = rc.parseTcDoc(read(path.join(root, JDOC)));
  const plan = PLANTEXT.replace('## Routing', '| J | e2e-001 | 5.1>5.2 | sonnet | A | D, C | TC-9001 | 25 min | journey — core regression (strategy) |\n\n## Routing').replace('\n\n| J |', '\n| J |').replace('\n## Not run', '| e2e-001 | TC-9001 | ready | yes | none | no | no | yes | — | no | 10 | 5.1>5.2 | J | section 6 journey (strategy) |\n\n## Not run').replace(/\n\n\| e2e-001 \| TC-9001/, '\n| e2e-001 | TC-9001') + '\n## Journeys\n| Journey | Doc | Specs | State | Ready | Run | Group | Why |\n|---|---|---|---|---|---|---|---|\n| E2E-001 | e2e-001 | US-1, US-2, US-3 | complete | after this run | ask | J | complete and never run |\n';
  const docs = { main: doc(), 'e2e-001': jd }; const check = (t, o) => rc.checkPlan(rc.parsePlan(t), docs, o); const has = (t, code, o) => codes(check(t, o)).includes(code); yes('accepted before the approval: ' + JSON.stringify(codes(check(plan))), check(plan).ok);
  yes('after it: "ask" is not a yes', has(plan, 'journey-not-confirmed', { approved: true })); yes('yes', check(plan.replace('| ask |', '| yes |'), { approved: true }).ok); yes('no', has(plan.replace('| ask |', '| no |'), 'journey-not-confirmed')); yes('not ready', has(plan.replace('| after this run |', '| no |'), 'journey-not-ready')); yes('no row', has(plan.split('\n## Journeys')[0], 'journey-row-missing')); yes('too early', has(plan.replace('| A | D, C | TC-9001 |', '| A | B, C | TC-9001 |'), 'journey-too-early'));
  yes('a crash case may run after it', !has(plan.replace('| C | main | 13 | sonnet | D | — |', '| C | main | 13 | sonnet | D | J, L, A, B, D |').replace('| B | main | 5.1>5.2 | sonnet | A | A, C |', '| B | main | 5.1>5.2 | sonnet | A | A |').replace('| A | D, C | TC-9001 |', '| A | D | TC-9001 |'), 'journey-too-early'));
  const smoky = rc.parseTcDoc(read(path.join(root, JDOC)).replace('- **Smoke:** NO', '- **Smoke:** YES')); yes('never smoke', codes(rc.checkPlan(rc.parsePlan(plan), { ...docs, 'e2e-001': smoky })).includes('journey-is-smoke'));
  const users = { main: { A1: 'shared.user' }, other: { A2: 'Shared.User' } }; const other = rc.parseTcDoc(TCTEXT.replaceAll('[A1]', '[A2]')); const two = PLANTEXT.replace('\n## Routing', '| X | other | 13 | session | D | — | TC-006 | 9 min | x |\n\n## Routing').replace(/\n\n\| X \|/, '\n| X |'); const c2 = (u) => codes(rc.checkPlan(rc.parsePlan(two), { main: doc(), other }, { users: u })).includes('account-shared-while-changing-data');
  eq('one username in two documents is one account', [c2(users), c2({ main: { A1: 'one' }, other: { A2: 'two' } })], [true, false]);
});

// ---- form validation coverage by the developers' tests (read, not run)
const formsProject = (name) => { const root = fresh(name); for (const k of ['order-form', 'order-rules']) put(root, 'src/' + k + '.test.ts', read(path.join(HERE, 'fixtures', 'forms', k + '.test.txt'))); return root; }; const FORMS = () => read(path.join(HERE, 'fixtures', 'forms', 'FORM-VALIDATION-orders.md'));
test('form validation: what a developer test proves, the priority, the decision', ({ eq, yes }) => {
  const root = formsProject('forms'); const go = (text, o) => fv.checkForms({ text, doc: doc(), root, ...o }); const good = go(FORMS()); yes('accepted: ' + JSON.stringify(good.problems), good.ok); eq('counts', good.counts, { points: 7, covered: 3, partly: 1, notCovered: 1, wrong: 1, review: 1 });
  const row = (x, id) => rc.tables(x.text)[0].rows.find((q) => q.get('Check') === id); eq('left out only when every point is covered', [good.leftOut.map((l) => l.tc), good.devTest['TC-005'].cell], [['TC-005'], 'covered: src/order-form.test.ts › accepts quantity 1 (+3)']); eq('a smoke case is kept', [good.devTest['TC-001'].leftOut, good.devTest['TC-001'].keep], [false, 'a smoke case always runs']);
  eq('partly: no server test raises it', [row(good, 'TXT-4').get('Priority'), row(good, 'TXT-4').get('Raised by'), row(good, 'TXT-4').get('Decision')], ['High', 'no server test', 'runs']); eq('a High gap gets a case', [row(good, 'NUM-2').get('Priority'), row(good, 'NUM-2').get('Decision'), good.newCases], ['High', 'new test case', { Quantity: ['NUM-2'] }]); eq('a small gap is listed', [row(good, 'TXT-2').get('Priority'), row(good, 'TXT-2').get('Decision')], ['Medium', 'listed, not run']);
  eq('every gap goes to the developers', good.forDevelopers.map((g) => [g.check, g.status, g.missing]), [['TXT-4', 'partly', ['BE']], ['NUM-2', 'not covered', ['FE', 'BE']], ['TXT-2', 'wrong', ['BE']]]); eq('the strategy wins over the own rating', row(go(FORMS(), { strategy: new Map([['REQ-3', { priority: 'Critical' }]]) }), 'NUM-2').get('Priority'), 'Critical'); eq('a second check changes nothing', go(good.text).text, good.text);
  const bad = (a, b) => codes(go(FORMS().replace(a, b))); eq('a skipped test proves nothing', bad('| not covered | — | REQ-3 |', '| covered | FE: src/order-form.test.ts › rejects quantity 100; BE: src/order-rules.test.ts › quantity 0 is invalid | REQ-3 |'), ['test-not-usable']); eq('a test that is not there', bad('› rejects only spaces', '› refuses blanks'), ['test-not-usable']); eq('a missing file', bad('src/order-rules.test.ts › quantity 1 is valid', 'src/gone.test.ts › quantity 1 is valid'), ['test-not-usable']);
  eq('covered needs every level', bad('; BE: src/order-rules.test.ts › quantity 0 is invalid', ''), ['covered-without-a-level']); eq('unknown ID', bad('| GEN-6 |', '| GEN-99 |'), ['unknown-check']); eq('from run 2: a changed test is read again', go(FORMS(), { changedSince: (c) => (c === 'c0ffee1' ? new Set(['src/order-rules.test.ts']) : null) }).recheck, ['NUM-3 Quantity', 'NUM-4 Quantity']);
  const extra = go(FORMS() + '\n## Test cases that check more\n| Test case | Also checks |\n|---|---|\n| TC-005 | the total of the order |\n'); eq('a case that checks more is kept', [extra.leftOut.length, extra.devTest['TC-005'].keep], [0, 'it also checks the total of the order']); const q = go(FORMS().replace('| not covered | — | REQ-3 |', '| not covered | — | — |')); eq('no rule in the spec: an open question', [row(q, 'NUM-2').get('Decision'), q.newCases], ['open question — the spec gives no rule', {}]);
  const f = put(root, 'FV.md', FORMS()); const w = cli(['forms', '--file', f, '--root', root, '--tc', path.join(root, REL.tc), '--write']); yes('CLI fills priority and decision', w.json && w.json.written && /left out — covered by a developer test/.test(read(f)));
});

test('routing rule 5a: a covered case is left out, listed with its test, and never counted as passed', ({ eq, yes }) => {
  const base = { human: false, apiDb: false, smoke: false, candidate: true, data: 'ready', implemented: 'yes', automated: 'none', helper: 'no', changing: 'yes', core: 'yes', special: '—', consumes: 'no', devTest: 'covered' }; const r = (o) => { const x = rc.route({ ...base, ...o }); return [x.rule, x.skill]; }; eq('left out', r({}), ['5a', 'dev-covered']); eq('an automated unchanged case is still re-run', r({ automated: 'same' }), [5, 'lead']); eq('a changed automated case is left out too', r({ automated: 'changed' }), ['5a', 'dev-covered']);
  const root = formsProject('dev-covered'); const cell = 'covered: src/order-form.test.ts › rejects quantity 0'; const plan = (id, c) => PLANTEXT.replace('| Consumes | Rule |', '| Consumes | Dev test | Rule |').split('\n').map((l) => (/^\| main \| TC-/.test(l) && l.split('|').length > 12 ? l.split('|').toSpliced(11, 0, l.includes('| ' + id + ' |') ? ' ' + c + ' ' : ' none ').join('|') : l)).join('\n').replace(/(\|---){14}\|/, '|---'.repeat(15) + '|');
  const out = plan('TC-005', cell).replace(/^(\| main \| TC-005 .*?› rejects quantity 0 \|) 9 \| 13 \| A \|/m, '$1 5a | dev-covered | — |').replace('| B | L | TC-001, TC-005, TC-006', '| B | L | TC-001, TC-006').replace('\n## Data\n', '| main | TC-005 | covered by developer test src/order-form.test.ts › rejects quantity 0 | — |\n\n## Data\n').replace(/\n\n\| main \| TC-005 \| covered/, '\n| main | TC-005 | covered');
  const check = (t) => rc.checkPlan(rc.parsePlan(t), { main: doc() }, { root }); const g = check(out); yes('accepted: ' + JSON.stringify(g.problems), g.ok && g.counts.devCovered === 1); yes('a missing test file is refused', codes(check(out.replaceAll('order-form.test.ts', 'gone.test.ts'))).includes('dev-test-missing')); yes('no named test is refused', codes(check(out.replace(cell, 'covered'))).includes('dev-covered-without-a-test'));
  yes('a smoke case is refused', codes(check(plan('TC-001', cell).replace(/^(\| main \| TC-001 .*?› rejects quantity 0 \|) 11 \| 13 \| A \|/m, '$1 5a | dev-covered | — |'))).includes('must-run-case-left-out'));
  const st = rc.initStatus(rc.parsePlan(out), { main: doc() }, { now: NOW }); eq('status', st.tcs.filter((t) => t['TC-ID'] === 'TC-005').map((t) => [t.Result, t.Note])[0], ['NOT_RUN', 'covered by developer test src/order-form.test.ts › rejects quantity 0 (read, not run)']); eq('never unfinished', rc.readStatus(st).unfinished.some((u) => u.id === 'TC-005'), false);
  for (const [k, f] of [['L', '/group-L'], ['A', '/group-A'], ['C', '/group-C'], ['B', '/group-B'], ['D', '/group-D']]) rc.applyStatus(st, { group: k, state: 'done', folder: REL.run + f }, { now: NOW }); const m = rc.buildMerge(mergeArgs(root, st)); yes('merge ok ' + JSON.stringify(m.problems), m.ok); eq('counted apart', [m.devCovered, m.totals.failed, m.totals.not_run], [['TC-005'], 2, 3]); yes('the report says read, not run', /covered by developer test src\/order-form\.test\.ts › rejects quantity 0 \(read, not run\)/.test(m.files[0].content));
});

// ---- the plan a person reads: additional test cases, the task list, the strategy both ways
const FX = path.join(HERE, 'fixtures'); const DRAFT = read(path.join(FX, 'additional', 'TEST-CASES-orders.md')); const DRAFTDATA = read(path.join(FX, 'additional', 'TEST-DATA-orders.md')); const PLAN2 = read(path.join(FX, 'additional', 'RUN-PLAN-orders.md'));
const STRATEGY = read(path.join(FX, 'strategy', 'detailed-testing-plan.md')); const COMPANION = read(path.join(FX, 'strategy', 'test-strategy.md'));
const adds = (over = {}) => ad.addTcs({ tc: TCTEXT, data: DATATEXT, draft: DRAFT, draftData: DRAFTDATA, ids: ['TC-014', 'TC-015'], run: '1', why: { 'TC-014': 'sequence: src/orders/save.ts:41' }, ...over });
const docsOf = (tc) => ({ main: { path: REL.tc, doc: rc.parseTcDoc(tc) } }); const swap = (text, a, b) => { if (!text.includes(a)) throw new Error('fixture text not found: ' + a); return text.replace(a, () => b); };

test('additional cases: added to the TC file — the status and every old case keep their bytes', ({ eq, yes }) => {
  for (const status of ['APPROVED', 'PENDING HUMAN REVIEW']) {
    const tc = TCTEXT.replace('**Status:** APPROVED', '**Status:** ' + status); const r = adds({ tc }); const a = rc.parseTcDoc(tc); const b = rc.parseTcDoc(r.tc); yes(status + ' ok ' + JSON.stringify(r.problems), r.ok); eq(status + ' kept', b.head.Status, status); eq('added', [r.added, r.dataAdded, r.warnings], [['TC-014', 'TC-015'], ['D5'], []]);
    for (const t of a.tcs) yes(t.id + ' equal by bytes', b.blocks.get(t.id) === a.blocks.get(t.id) && b.rows.get(t.id).line === a.rows.get(t.id).line);
    eq('order', b.tcs.map((t) => t.id).slice(-3), ['TC-013', 'TC-014', 'TC-015']); const changed = Object.keys(a.head).filter((k) => a.head[k] !== b.head[k]); eq('only the counts change in the header', changed, ['Total test cases', 'MCP validation', 'App validation progress', 'Automation candidates', 'Manual-only scenarios']);
    eq('counts', [b.head['Total test cases'], b.head['Automation candidates'], b.head['Smoke TCs'], b.head['Manual-only scenarios'], b.head['App validation progress']], ['15 (8/4/3; 0 with a language pass)', '10 of 15', '2', '5 (High 2 · Medium 2 · Low 1)', '0/15 TCs observed live (0%)']);
  }
  const r = adds(); yes('coverage rows name the new cases', r.tc.includes('| AC2 | REQ-2 | TC-003, TC-010, TC-012, TC-014 | Fully Covered | — |') && r.tc.includes('| AC3 | REQ-3 | TC-005, TC-015 | Fully Covered | — |')); yes('a line outside the tables stays', r.tc.includes('- TC-004 — B1 inverse of a rule'));
  yes('the log says who added it and why', r.tc.includes('| TC-014 | draft — not app-validated | added by skill 4 with the approved run plan | sequence: src/orders/save.ts:41 | run 1 |') && !r.tc.includes('empty until skill 5.1 runs')); yes('manual-only and derived rows', /\| Sequence \| TC-014 \| Double click on Save \|/.test(r.tc) && /^- TC-014 — B2/m.test(r.tc) && rc.parseTcDoc(r.tc).derived.has('TC-014'));
  const d = rc.parseTestData(r.data); eq('data rows', [d.items.map((x) => x.id), d.items[4].usedBy, d.accounts[0].usedBy.slice(-2), d.accounts[1].usedBy, d.head['Data items']], [['D1', 'D2', 'D3', 'D4', 'D5'], ['TC-015'], ['TC-014', 'TC-015'], ['TC-004', 'TC-013'], '5 — ready 3 · missing 2 · impossible 0 · unknown 0']); yes('the detail block', /### D5 — "Low stock item"\nAn item with exactly 2 pieces/.test(r.data));
  const twice = adds({ tc: r.tc, data: r.data }); eq('a second run changes nothing', [twice.ok, twice.alreadyAdded, twice.tc === r.tc], [true, true, true]); const one = adds({ ids: ['TC-015'] }); eq('only the approved ones', [one.added, rc.parseTcDoc(one.tc).byId.has('TC-014'), /used by|TC-014/.test(one.data)], [['TC-015'], false, false]);
  const back = rc.sliceDoc(r.tc, r.data, ['TC-013', 'TC-014', 'TC-015']); yes('the new cases can be sliced', back.ok && back.check.byteEqual);
});

test('additional cases: a conflict is refused and nothing is written; line ends and the spec-folder copy', ({ eq, yes }) => {
  const taken = adds({ draft: DRAFT.replaceAll('TC-014', 'TC-013') , ids: ['TC-013'] }); eq('a taken id', [codes(taken), taken.tc === TCTEXT], [['tc-id-taken'], true]); eq('a data id that means something else', codes(adds({ draft: DRAFT.replaceAll('[D5]', '[D3]'), draftData: DRAFTDATA.replaceAll('D5', 'D3') })), ['data-id-conflict']);
  eq('not in the draft', codes(adds({ ids: ['TC-099'] })), ['additional-not-in-draft']); eq('a case marked as seen live', codes(adds({ draft: DRAFT.replace(/(- \*\*Tags:\*\* high\n- \*\*Validation:\*\*) draft — not app-validated/, '$1 validated') })), ['additional-not-draft']); eq('no TEST-DATA', codes(adds({ data: null })), ['no-test-data']); eq('a data row nobody has', codes(adds({ draftData: null })), ['data-row-missing']);
  eq('next free ids', ad.nextIds(doc(), rc.parseTestData(DATATEXT)), { tc: 'TC-014', env: 'E2', account: 'A3', data: 'D5' });
  const root = fresh('additional'); const tcFile = path.join(root, REL.tc); const crlf = TCTEXT.replace(/\n/g, '\r\n'); fs.writeFileSync(tcFile, crlf); const dir = path.join(root, REL.run, 'additional'); cp(path.join(FX, 'additional'), dir);
  const copy = path.join(root, 'docs/specs/orders/test-cases/TEST-CASES-orders.md'); fs.mkdirSync(path.dirname(copy), { recursive: true }); fs.writeFileSync(copy, '<!-- EXPORTED COPY — source: ' + REL.tc + ' · exported 2026-01-10 by skill 3L · do not edit: change the source and export again -->\n' + TCTEXT);
  const args = ['add-tcs', '--tc', tcFile, '--draft', path.join(dir, 'TEST-CASES-orders.md'), '--plan', path.join(dir, 'RUN-PLAN-orders.md'), '--run', '1', '--root', root, '--date', '2026-01-12']; const dry = cli(args).json; eq('a dry run writes nothing', [dry.ok, dry.written, fs.readFileSync(tcFile, 'utf8') === crlf], [true, false, true]);
  const w = cli([...args, '--write']).json; const raw = fs.readFileSync(tcFile, 'utf8'); eq('written, status reported', [w.ok, w.written, w.status, w.added], [true, true, 'APPROVED', ['TC-014', 'TC-015']]); yes('line ends kept', !/[^\r]\n/.test(raw) && /\r\n### TC-015/.test(raw));
  yes('the reason comes from the plan', raw.includes('| sequence: src/orders/save.ts:41 — the button stays active while saving | run 1 |')); const c = read(copy); yes('the existing copy is refreshed and marked', /^<!-- EXPORTED COPY — source: \S+TEST-CASES-orders\.md · exported 2026-01-12 by skill 4 · do not edit/.test(c) && c.slice(c.indexOf('\n') + 1) === read(tcFile)); eq('again: nothing', [cli([...args, '--write']).json.alreadyAdded, fs.readFileSync(tcFile, 'utf8') === raw], [true, true]);
  fs.writeFileSync(copy, 'the tester\'s own file\n'); fs.writeFileSync(tcFile, TCTEXT); const own = cli([...args, '--write']).json; eq('a file without the marker is not touched', [own.written, read(copy)], [true, 'the tester\'s own file\n']);
});

test('an old automated case keeps its hash after the addition', ({ eq }) => {
  const d = sibling('link-qc-5.2-automate-and-run-playwright-tests-lite', '5.2-automate-and-run-playwright-tests-lite'); const f = d && path.join(d, 'scripts', 'tc-hash.mjs'); if (!f || !fs.existsSync(f)) return { skipped: 'skill 5.2 is not a sibling folder' };
  const root = fresh('hash'); const r = adds(); const h = () => JSON.parse(spawnSync(process.execPath, [f, '--tc', path.join(root, REL.tc), '--data', path.join(root, REL.data), '--ids', doc().tcs.map((t) => t.id).join(',')], { encoding: 'utf8' }).stdout); const pick = (j) => JSON.stringify(j.tcs || j.hashes || j.results || j); const a = pick(h()); fs.writeFileSync(path.join(root, REL.tc), r.tc); fs.writeFileSync(path.join(root, REL.data), r.data); const b = pick(h()); const only = (s) => (s.match(/[0-9a-f]{64}/g) || []); eq('13 hashes', [only(a).length >= 13, only(a)], [true, only(b)]);
});

test('the task list: ordered, each task with its skill, always equal to the plan', ({ eq, yes }) => {
  const plan = rc.parsePlan(PLAN2); const docs = docsOf(adds().tc); const t = tk.buildTasks(plan, docs); eq('order', t.map((x) => x.kind + (x.group ? ' ' + x.group : '')), ['add-tcs', 'strategy', 'data', 'group L', 'group A', 'gate', 'group C', 'group B', 'group D', 'report']);
  eq('skills', t.map((x) => x.skill), ['4 (designed by 3L)', '4', '4 (data worker)', '4 (no worker)', '13 run-manual-tests', '4', '13 run-manual-tests', '5.1 validate-live, then 5.2 automate-and-run', '5.2 automate-and-run', '4 (page by 13)']); eq('starts after', t.map((x) => x.after), ['your approval', '1', '2', '2', '3, 4', '4, 5', '6', '3, 6, 7', '6, 8', 'all']);
  yes('the status is named', t[0].task === 'Add 2 additional test cases to TEST-CASES-orders.md (status stays APPROVED)'); eq('the fixture is current', tk.checkTasks(plan, docs, { drafts: { main: 'x' }, draftDocs: { main: rc.parseTcDoc(DRAFT) } }), []);
  const problems = (text, o = { drafts: { main: 'x' }, draftDocs: { main: rc.parseTcDoc(DRAFT) } }, d = docs) => codes({ problems: tk.checkTasks(rc.parsePlan(text), d, o) }); eq('no list', problems(PLAN2.replace(/## Tasks\n[\s\S]*?(?=\n## )/, '')), ['tasks-missing']); eq('an old list', problems(swap(PLAN2, '| TC-011 | 6, 8 |', '| TC-011 | 8 |')), ['tasks-outdated']);
  eq('another title than the draft', problems(swap(PLAN2, '| TC-015 | A quantity above the stock is rejected |', '| TC-015 | Stock |')), ['additional-row-differs']); eq('no draft given', problems(PLAN2, {}, docsOf(TCTEXT)).slice(0, 2), ['additional-without-draft', 'additional-without-draft']); eq('after the addition no draft is needed', problems(PLAN2, {}), []);
  const none = tk.buildTasks(rc.parsePlan(PLANTEXT), docsOf(TCTEXT)); eq('nothing to add: no such task', none.map((x) => x.kind).slice(0, 2), ['data', 'group']); yes('the steps are the draft\'s', PLAN2.includes('### TC-014 — A double click on "Save" creates one order\n- **Preconditions:**') && PLAN2.includes('then double-click "Save" — confirm "Order saved" shows.'));
  const st = rc.initStatus(plan, { main: docs.main.doc }, { now: NOW }); rc.applyStatus(st, { group: 'L', state: 'done', results: { 'TC-002': 'PASS' }, doc: 'main' }, { now: NOW }); rc.applyStatus(st, { group: 'A', state: 'done', results: { 'TC-001': 'PASS', 'TC-005': 'FAIL:app_bug', 'TC-006': 'PASS', 'TC-008': 'PASS', 'TC-010': 'PASS', 'TC-014': 'PASS' }, doc: 'main', dataState: 'done: D2 and D5 are ready' }, { now: NOW });
  const s = tk.buildTasks(plan, docs, { status: rc.parseStatus(rc.writeStatus(st)), applied: { done: 3, total: 3 } }); eq('state', s.map((x) => x.state), ['done', 'done', 'done', 'done', 'done', 'done', 'waiting', 'waiting', 'waiting', 'waiting']); eq('result', [s[0].result, s[1].result, s[2].result, s[4].result, s[5].result], ['2 of 2 added', '3 of 3 written', 'D2 and D5 are ready', '5 passed, 1 failed', 'passed (0 % failed)']); eq('progress', tk.progress(s)[4], 'Task 5 of 10 done: 13 run-manual-tests — 5 passed, 1 failed');
  const loop = swap(PLANTEXT, '| L | main | lead | — | B | — |', '| L | main | lead | — | B | D |'); yes('groups that wait for each other are refused', codes(rc.checkPlan(rc.parsePlan(loop), { main: doc() })).includes('runs-after-loop'));
});

test('test data is made without a question: no Approved column, an older plan is still read', ({ eq, yes }) => {
  const older = PLANTEXT.replace('| Doc | Item | State | Way | Records |\n|---|---|---|---|---|', '| Doc | Item | State | Way | Approved | Records |\n|---|---|---|---|---|---|').replace('| main | D2 | prepare | UI journey "New order" | 1 |', '| main | D2 | prepare | UI journey "New order" | no | 2 |'); yes('changed', older !== PLANTEXT); const p = rc.parsePlan(older); eq('older plan', [p.data.find((d) => d.item === 'D2').records, rc.checkPlan(p, { main: doc() }).ok], [2, true]); eq('new plan', rc.parsePlan(PLANTEXT).data.map((d) => d.records), [1, 1, 1]);
  const dir = path.join(HERE, '..'); const files = ['SKILL.md', 'INPUT.txt', ...fs.readdirSync(path.join(dir, 'references')).map((f) => 'references/' + f)]; const bad = files.filter((f) => /approved way|Approved: yes|"yes" (is )?per (named )?(data )?item|needs the tester's "yes"|approved data/i.test(read(path.join(dir, f)))); eq('no approval of test data in the instructions', bad, []);
});

test('strategy: every row of this spec is found and must be answered', ({ eq, yes }) => {
  const docs = { main: rc.parseTcDoc(adds().tc) }; const l = sg.linkedRows({ text: STRATEGY, docs, companion: COMPANION }); eq('rows', l.rows.map((r) => r.key), ['TR-001', 'TR-002', 'TR-003', 'TR-004', 'TA-001', 'TA-002', 'TA-003', 'TA-004', '4.1 Administrator', '4.1 Viewer', 'TD-001', 'OPT-001', 'RS-001', 'RS-002', '10.1 REQ-7 email', 'Strategy 8', 'Strategy 9']);
  eq('another spec\'s rows are not asked, a Not Applicable one neither', [l.rows.some((r) => /-006$/.test(r.key)), l.skipped], [false, [{ key: 'TR-005', why: 'Not Applicable' }]]); eq('a requirement only the spec names', sg.linkedRows({ text: STRATEGY, docs, specText: 'The profile (REQ-40) ...' }).rows.some((r) => r.key === 'TR-006'), true);
  const check = (text) => sg.checkStrategy({ text: STRATEGY, docs, plan: rc.parsePlan(text), companion: COMPANION }); const good = check(PLAN2); eq('the fixture passes', [good.problems, good.summary.rows, good.summary.results], [[], 17, { followed: 11, differs: 3, 'not covered': 3 }]);
  const miss = check(PLAN2.split('\n').filter((x) => !x.startsWith('| OPT-001 |')).join('\n')); eq('a row left out', [codes(miss), miss.problems[0].rows], [['strategy-row-missing'], ['OPT-001']]); eq('no section', codes(check(PLAN2.replace(/## Strategy check\n[\s\S]*?(?=## Proposed)/, ''))), ['strategy-check-missing']);
  eq('a difference with no reason', codes(check(swap(PLAN2, 'Chrome only | followed |', 'Chrome only | differs |'))), ['strategy-reason']); eq('an unknown word', codes(check(swap(PLAN2, 'Chrome only | followed |', 'Chrome only | ok |'))), ['strategy-result']); eq('an update that is not proposed', codes(check(swap(PLAN2, 'U-1, U-2, U-3 |', 'U-1, U-2, U-9 |'))), ['strategy-update-unknown']);
  const u = (a, b) => codes(check(swap(PLAN2, a, b))); const U1 = '| U-1 | 1 | TR-002 | Priority | Medium | High | src/orders/save.ts:41 and rules.ts:18: a second save and the stock are not guarded |'; eq('a bug is no evidence', u('a second save and the stock are not guarded', 'BUG-3 showed it'), ['strategy-update-evidence']); eq('a priority has one home', u(U1, U1.replace('| 1 | TR', '| 5.1 | TR')), ['priority-home']); eq('a lower priority says so', u(U1, '| U-1 | 1 | TR-001 | Priority | High | Low | simple list |'), ['strategy-update-lowers']); eq('a Severe row stays High', u(U1, '| U-1 | 1 | TR-004 | Priority | Critical | Medium | lowers: one role |'), ['protected-control']);
  eq('changed by somebody else', u('| Priority | Medium | High |', '| Priority | Low | High |'), ['strategy-changed']); eq('scope is skill 1\'s', u(U1, U1.replace('| 1 | TR', '| 11.2 | TR')), ['strategy-update-section']); eq('an ID never changes', u(U1, '| U-1 | 1 | TR-002 | ID | TR-002 | TR-009 | code |'), ['strategy-update-id']);
});

test('strategy: approved updates change only their cells; Approved stays Approved with one version row', ({ eq, yes }) => {
  const plan = rc.parsePlan(PLAN2); const go = (over = {}) => sg.applyUpdates({ text: STRATEGY, plan, companion: COMPANION, run: '1', date: '2026-01-12', ...over }); const r = go(); yes('ok ' + JSON.stringify(r.problems), r.ok); eq('written', r.results.map((x) => x.state), ['written', 'written', 'written']);
  const A = STRATEGY.split('\n'); const B = r.text.split('\n'); eq('the same number of lines', B.length, A.length); const diff = A.map((x, i) => (x === B[i] ? null : x.split('|')[1].trim())).filter(Boolean); eq('only these rows', diff, ['TR-002', 'TR-002', 'TA-002', 'REQ-2, REQ-3', 'RS-002']);
  const pr = rc.parseStrategy(r.text); eq('the priority other skills read', [pr.get('REQ-2').priority, pr.get('REQ-3').priority, pr.get('REQ-1').priority], ['High', 'High', 'High']); eq('it agrees everywhere', B.filter((x) => /^\| (TR-002|TA-002|RS-002|REQ-2, REQ-3) /.test(x)).map((x) => /\| High \|/.test(x)), [true, true, true, true, true]); yes('the reason is in the justification', /A wrong order can be corrected\. \(2026-01-12, run plan US-7 run 1: src\/orders\/save\.ts:41/.test(r.text));
  yes('status stays, one version row', /^\*\*Status:\*\* Approved$/m.test(r.companion) && r.version === '00.02' && /\| 00\.02 \| 2026-01-12 \| Detailed Testing Plan updated from run plan US-7 run 1, approved by the tester \(U-1, U-2, U-3\): 1 TR-002 Priority; [^|]+Status unchanged\. \| Skill 4 \(run control\) \|/.test(r.companion)); eq('one line more', r.companion.split('\n').length, COMPANION.split('\n').length + 1);
  const draft = go({ companion: COMPANION.replace('**Status:** Approved', '**Status:** Draft') }); eq('a draft gets no version row', [draft.version, /00\.02/.test(draft.companion), draft.ok], [null, false, true]); const again = go({ text: r.text, companion: r.companion }); eq('a second run changes nothing', [again.results.map((x) => x.state), again.text === r.text, again.companion === r.companion], [['already', 'already', 'already'], true, true]); eq('applied', sg.appliedUpdates(r.text, plan), { total: 3, done: 3 });
  const moved = go({ text: STRATEGY.replace('| Save an order; quantity limits | Medium |', '| Save an order | Medium |') }); eq('one was changed by somebody else: refused, the others written', [moved.ok, moved.results.map((x) => x.state)], [false, ['written', 'refused', 'written']]); yes('… and their text is kept', /\| Save an order \| High \|/.test(moved.text));
  const add = rc.parsePlan(PLAN2.replace(/\| U-3 \|[^\n]+/, '| U-3 | 4.2 | new | row | — | Data item = Low stock item ; What it proves = The stock limit ; Environment = QC ; Owner = QC team ; Priority = High ; Status = Missing ; Linked TA / E2E = TA-002 | src/orders/rules.ts:18 reads the stock |')); const n = sg.applyUpdates({ text: STRATEGY, plan: add, companion: COMPANION, run: '1', date: '2026-01-12' }); eq('a new row gets the next ID', [n.results[2], /\| TD-002 \| Low stock item \| The stock limit \| QC \| — \| QC team \| High \| Missing \| TA-002 \|/.test(n.text)], [{ id: 'U-3', state: 'written', row: 'TD-002' }, true]);
});

test('the whole start of a run through the commands: check, add, update, status, slice', ({ eq, yes }) => {
  const root = fresh('flow'); const p = (r) => path.join(root, r); const dir = REL.run + '/additional'; cp(path.join(FX, 'additional'), p(dir)); cp(path.join(FX, 'strategy'), p('Testing/Test-Strategy')); const plan = p(dir + '/RUN-PLAN-orders.md'); const strat = p('Testing/Test-Strategy/detailed-testing-plan.md'); const D = ['--doc', 'main=' + p(REL.tc)]; const before = read(p(REL.tc));
  const inv = cli(['inventory', ...D, '--strategy', strat]).json; eq('next ids', inv.docs.main.nextIds, { tc: 'TC-014', env: 'E2', account: 'A3', data: 'D5' }); const c = cli(['check', '--plan', plan, ...D, '--add', 'main=' + p(dir + '/TEST-CASES-orders.md'), '--strategy', strat, '--strict']); eq('check before the approval', [c.code, c.json.problems, c.json.counts.tcs, c.json.strategy.updates], [0, [], 15, 3]); yes('… changes nothing', read(p(REL.tc)) === before);
  eq('the strategy must be given', codes(cli(['check', '--plan', plan, ...D, '--add', 'main=' + p(dir + '/TEST-CASES-orders.md')]).json), ['strategy-not-given']); eq('add', cli(['add-tcs', '--tc', p(REL.tc), '--draft', p(dir + '/TEST-CASES-orders.md'), '--plan', plan, '--run', '1', '--root', root, '--write']).json.written, true); eq('update', cli(['strategy', '--apply', '--strategy', strat, '--plan', plan, ...D, '--run', '1', '--write']).json.files.length, 2);
  const again = cli(['check', '--plan', plan, ...D, '--strategy', strat, '--approved', '--strict']); eq('check after it, with no draft', [again.code, again.json.problems], [0, []]); const S = p(REL.run + '/RUN-STATUS-orders.md'); eq('status', cli(['status', '--file', S, '--init', '--plan', plan, ...D, '--data-state', 'done: D2, D5', '--write']).json.counts['—'], 13);
  eq('slice', cli(['slice', '--tc', p(REL.tc), '--ids', 'TC-001,TC-014', '--out', p('g'), '--write']).json.check.byteEqual, true); const sum = p('SUMMARY.md'); fs.writeFileSync(sum, '# Execution Summary\n**State:** running\n\n## Bugs\nnone\n'); const t = cli(['tasks', '--plan', plan, ...D, '--status', S, '--strategy', strat, '--into', sum, '--write']).json; eq('the list with state', t.tasks.slice(0, 4).map((x) => x.state), ['done', 'done', 'done', 'waiting']); yes('in the summary, first', /^# Execution Summary\n\*\*State:\*\* running\n\n## Tasks\n\| # \| Task \| Skill \| Test cases \| State \| Result \|/.test(read(sum)) && /\n## Bugs\nnone/.test(read(sum)));
});

test('placeholders only: no real host in the folder', ({ eq }) => {
  const bad = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(md|mjs|json|txt)$/.test(e.name)) for (const m of read(p).matchAll(/https?:\/\/(?:[^@\/\s]*@)?([A-Za-z0-9.-]+)/g)) if (!/(^|\.)example\.test$|^127\.0\.0\.1$|^localhost$/.test(m[1])) bad.push(path.relative(path.join(HERE, '..'), p) + ': ' + m[1]); } };
  walk(path.join(HERE, '..')); eq('hosts', bad, []);
});

if (process.env.QC18_KEEP) process.stderr.write('kept: ' + TMP + '\n'); else try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* best effort */ }
const failed = cases.filter((c) => !c.ok); const payload = { ok: failed.length === 0, cases: cases.length, passed: cases.length - failed.length - skipped.length, failed: failed.length, skipped, results: cases };
process.stdout.write((pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload)) + '\n');
process.exit(failed.length ? 1 : 0);
