#!/usr/bin/env node
// selftest-cli-heal.mjs — regression harness for cli-heal.mjs (the automatic playwright-cli healing: trigger, book, lock).
//
// THIS SCRIPT EXITS NON-ZERO ON MISMATCH, ON PURPOSE. Everything runs in temporary folders on hand-written stage
// summaries; no browser, no playwright-cli (the probe is injected). What the MODEL does between `start` and `record` —
// the investigation and the code fix — cannot be exercised here; the cases cover what the script decides around it.
// Run: node selftest-cli-heal.mjs [--pretty]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as H from './cli-heal.mjs';
import { archiveStory } from './run-data.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cases = []; const fail = [];
function check(name, problems, detail) { cases.push({ case: name, ok: problems.length === 0, problems, detail }); if (problems.length) fail.push({ case: name, problems }); }
const eq = (p, what, got, want) => { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) p.push(what + ': got ' + a + ', want ' + b); };
const YES = () => ({ ok: true, via: 'playwright-cli' }); const NO = () => ({ ok: false });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-cli-heal-'));
let n = 0;
/** A story folder + automation root; `add()` writes the next stage summary and returns what the stage call would get. */
function story() {
  const root = fs.mkdtempSync(path.join(TMP, 's' + (++n) + '-'));
  const rr = path.join(root, 'reports', 'US-1-demo'); const prog = path.join(rr, 'artifacts', 'progress');
  fs.mkdirSync(prog, { recursive: true }); fs.mkdirSync(path.join(rr, '.runs'), { recursive: true });
  fs.mkdirSync(path.join(root, 'pages'), { recursive: true }); fs.writeFileSync(path.join(root, 'pages', 'products.page.ts'), '// page\n');
  let seq = 0;
  const add = (tcs, { phase = 1, run = 'first', stage = 'positive', probe = YES, defs = {}, groups = undefined, extra = {} } = {}) => {
    seq++;
    const file = run + '-' + stage + '-' + seq + '.summary.json';
    const s = { stage, run, phase, seq, startedAt: new Date(Date.UTC(2026, 0, 1, 0, seq)).toISOString(), tcs, ...(groups ? { groups } : {}), ...(Object.keys(defs).length ? { tc_def: defs } : {}), ...extra };
    const due = H.evaluate({ progressDir: prog, resultsRoot: rr, cwd: root, current: { ...s, _file: file }, summaries: H.storySummaries(prog), defs, probe, now: new Date(Date.UTC(2026, 0, 1, 0, seq, 30)) });
    fs.writeFileSync(path.join(prog, file), JSON.stringify(s));
    return due;
  };
  const book = () => H.loadBook(prog).tcs;
  const at = (min) => Date.UTC(2026, 0, 1, 0, seq, 45) + (min || 0) * 60000;
  return { root, rr, prog, add, book, at };
}
const tcsOf = (o) => (o ? o.tcs : null);

/* 1 — two failures in the same phase: first run → re-run */
{
  const p = []; const s = story();
  eq(p, 'one failure is not due', s.add({ 'TC-01': 'FAIL', 'TC-02': 'PASS' }), null);
  // the alone re-check and burn-in repeats belong to their call: still ONE failure
  eq(p, 'failed beside others and again alone = one failure', [s.book()['TC-01'], fs.existsSync(path.join(s.prog, H.CLI_HEAL_FILE))], [undefined, false]);
  const due = s.add({ 'TC-01': 'FAIL', 'TC-02': 'PASS' }, { run: 'rerun', extra: { isolation: { failed_alone: ['TC-01'] } } });
  eq(p, 'second consecutive failure → due, required', [tcsOf(due), due && due.required, due && due.tool, due && due.reference, due && due.failures['TC-01']], [['TC-01'], true, 'playwright-cli', 'references/cli-investigation.md', ['phase 1 first-positive-1', 'phase 1 rerun-positive-2']]);
  eq(p, 'the book records both failures and the tool', [s.book()['TC-01'].state, s.book()['TC-01'].failures.map((f) => f.summary), s.book()['TC-01'].cli], ['triggered', ['first-positive-1.summary.json', 'rerun-positive-2.summary.json'], true]);
  const one = story();
  eq(p, 'two failing TCs in ONE call are one failure each', one.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL' }, { extra: { isolation: { failed_alone: ['TC-01', 'TC-02'] }, burnIn: { 'TC-01': { repeats: 3, failed: 2 } } } }), null);
  check('1 two failures of one TC in the same phase (first run, re-run) → due; the alone re-check / burn-in repeats never count twice', p, {});
}

/* 2 — two failures across phases of the story run */
{
  const p = []; const s = story();
  s.add({ 'TC-05': 'FAIL' }, { phase: 1 });
  const due = s.add({ 'TC-05': 'FAIL', 'TC-06': 'PASS' }, { phase: 2 });
  eq(p, 'phase 1 + phase 2', [tcsOf(due), due && due.failures['TC-05'], s.book()['TC-05'].phase], [['TC-05'], ['phase 1 first-positive-1', 'phase 2 first-positive-2'], 2]);
  check('2 two failures across different phases of the same story run → due', p, {});
}

/* 3 — across stages; a non-verdict neither counts nor ends the sequence */
{
  const p = []; const s = story();
  s.add({ 'TC-07': 'FAIL' }, { stage: 'smoke' });
  eq(p, 'INCOMPLETE / NOT_RUN / SKIP are not failures', [s.add({ 'TC-07': 'INCOMPLETE' }, { stage: 'smoke', run: 'rerun' }), s.add({ 'TC-07': 'NOT_RUN' }), s.add({ 'TC-07': 'SKIP' })], [null, null, null]);
  eq(p, 'smoke failure + positive failure', tcsOf(s.add({ 'TC-07': 'FAIL' }, { stage: 'positive' })), ['TC-07']);
  check('3 two failures across different stages → due; INCOMPLETE / NOT_RUN / SKIP in between change nothing', p, {});
}

/* 4 — a PASS between two failures ends the sequence */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL' }); s.add({ 'TC-01': 'PASS' }, { run: 'rerun' });
  eq(p, 'fail · pass · fail', [s.add({ 'TC-01': 'FAIL' }, { phase: 2 }), s.book()['TC-01']], [null, undefined]);
  eq(p, 'fail · pass · fail · fail', tcsOf(s.add({ 'TC-01': 'FAIL' }, { phase: 2, run: 'rerun' })), ['TC-01']);
  check('4 a PASS between failures resets the consecutive-failure sequence', p, {});
}

/* 5 — superseded attempts, archived runs and older TC definitions never count */
{
  const p = [];
  // (a) superseded: the first failing command is superseded in the phase's run file
  const a = story();
  const g = (id) => [{ name: 'positive-parallel', tcs: ['TC-01'], progressFile: 'artifacts/progress/' + id + '.jsonl' }];
  a.add({ 'TC-01': 'FAIL' }, { groups: g('positive-parallel') });
  fs.writeFileSync(path.join(a.rr, '.runs', 'phase-1.json'), JSON.stringify({ superseded_attempts: [{ attempt: 'positive-parallel', superseded_by: 'positive-parallel-attempt2' }] }));
  eq(p, 'superseded + one live failure', a.add({ 'TC-01': 'FAIL' }, { run: 'rerun', groups: g('positive-parallel-attempt2') }), null);
  eq(p, 'a third, live failure makes two', tcsOf(a.add({ 'TC-01': 'FAIL' }, { run: 'rerun', groups: g('positive-parallel-attempt3') })), ['TC-01']);
  const d = story();
  d.add({ 'TC-01': 'FAIL' }, { groups: g('positive-parallel') });
  fs.mkdirSync(path.join(d.rr, 'artifacts', 'drafts', 'phase-1', '.runs'), { recursive: true });
  fs.writeFileSync(path.join(d.rr, 'artifacts', 'drafts', 'phase-1', '.runs', 'phase-1.json'), JSON.stringify({ superseded_attempts: [{ attempt: 'positive-parallel', superseded_by: 'x' }] }));
  eq(p, 'a supersession in the DRAFT run file counts too', d.add({ 'TC-01': 'FAIL' }, { run: 'rerun', groups: g('x') }), null);
  // (b) older definition: the earlier failure was recorded for another hash
  const b = story();
  b.add({ 'TC-01': 'FAIL' }, { defs: { 'TC-01': 'aaa' } });
  eq(p, 'failure under another definition', b.add({ 'TC-01': 'FAIL' }, { phase: 2, defs: { 'TC-01': 'bbb' } }), null);
  eq(p, 'two failures under the current definition', tcsOf(b.add({ 'TC-01': 'FAIL' }, { phase: 2, run: 'rerun', defs: { 'TC-01': 'bbb' } })), ['TC-01']);
  const u = story();
  u.add({ 'TC-01': 'FAIL' });                                              // recorded without a hash (an older engine)
  eq(p, 'an unhashed earlier failure is not counted once the definition is known', u.add({ 'TC-01': 'FAIL' }, { defs: { 'TC-01': 'bbb' } }), null);
  // the hash follows the approved document
  const doc = (step) => '# Test cases\n\n### TC-01 — Open products\n- **Steps:**\n  1. ' + step + '\n- **Expected Result:** The list is shown\n';
  const docDir = fs.mkdtempSync(path.join(TMP, 'doc-'));
  const runFile = path.join(docDir, 'auto', 'reports', 'US-1', '.runs', 'phase-1.json'); fs.mkdirSync(path.dirname(runFile), { recursive: true });
  fs.writeFileSync(runFile, JSON.stringify({ source_tc_doc: 'TEST-CASES-demo.md' }));
  const defsOf = async () => H.tcDefinitions({ runFile, cwd: path.join(docDir, 'auto'), ids: ['TC-01'] });
  fs.writeFileSync(path.join(docDir, 'TEST-CASES-demo.md'), doc('Open Products'));
  const h1 = await defsOf(); const h1b = await defsOf();
  fs.writeFileSync(path.join(docDir, 'TEST-CASES-demo.md'), doc('Open Products and sort by name'));
  const h2 = await defsOf();
  eq(p, 'tcDefinitions: stable for one text, different after an edit, {} without a document', [/^[0-9a-f]{64}$/.test(h1['TC-01'] || ''), h1['TC-01'] === h1b['TC-01'], h1['TC-01'] === h2['TC-01'], await H.tcDefinitions({ runFile: path.join(docDir, 'none.json'), cwd: docDir, ids: ['TC-01'] })], [true, true, false, {}]);
  // (c) archived: the run state moved away → the count starts again
  const c = story();
  c.add({ 'TC-01': 'FAIL' }); c.add({ 'TC-01': 'FAIL' }, { run: 'rerun' });
  fs.utimesSync(path.join(c.prog, 'first-positive-1.summary.json'), new Date(Date.now() - 3600000), new Date(Date.now() - 3600000));
  fs.utimesSync(path.join(c.prog, 'rerun-positive-2.summary.json'), new Date(Date.now() - 3600000), new Date(Date.now() - 3600000));
  fs.utimesSync(path.join(c.prog, H.CLI_HEAL_FILE), new Date(Date.now() - 3600000), new Date(Date.now() - 3600000));
  const arch = archiveStory({ resultsRoot: c.rr, automationRoot: c.root, write: true });
  eq(p, 'archived', [arch.outcome, fs.existsSync(path.join(c.prog, H.CLI_HEAL_FILE))], ['ARCHIVED', false]);
  fs.mkdirSync(c.prog, { recursive: true });
  eq(p, 'after the archive one failure is one failure, the book is new', [c.add({ 'TC-01': 'FAIL' }), Object.keys(c.book())], [null, []]);
  check('5 superseded attempts, archived runs and failures of an older TC definition never trigger', p, {});
}

/* 6 — application bugs and uncertain classifications: recorded skipped, the failure stands, final */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL', 'TC-03': 'FAIL' }); s.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL', 'TC-03': 'FAIL' }, { run: 'rerun' });
  const before = fs.readFileSync(path.join(s.prog, 'rerun-positive-2.summary.json'), 'utf8');
  eq(p, 'application defect', [H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'skipped', reason: 'application-defect' }).outcome, s.book()['TC-01'].state, H.labelOf(s.book()['TC-01'])], ['RECORDED', 'skipped', 'Healing skipped — application defect — the failure stands']);
  eq(p, 'inconclusive / environment', [H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-02', result: 'skipped', reason: 'inconclusive', note: 'two different errors' }).outcome, H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-03', result: 'skipped', reason: 'environment' }).outcome, s.book()['TC-02'].note], ['RECORDED', 'RECORDED', 'two different errors']);
  eq(p, 'an unknown reason / a made-up outcome is refused', [H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'skipped', reason: 'flaky' }).outcome, H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'healed' }).outcome], ['REFUSED', 'REFUSED']);
  eq(p, 'the failures stay failures; a later failure never triggers again', [s.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL', 'TC-03': 'FAIL' }, { phase: 2 }), fs.readFileSync(path.join(s.prog, 'rerun-positive-2.summary.json'), 'utf8') === before, s.book()['TC-01'].state], [null, true, 'skipped']);
  eq(p, 'the report line', H.healLine(s.rr, 1), 'TC-01 Healing skipped — application defect — the failure stands · TC-02 Healing skipped — classification inconclusive — the failure stands · TC-03 Healing skipped — environment failure — the failure stands');
  check('6 application defects, environment failures and uncertain classifications are recorded skipped — never healed, never re-triggered', p, {});
}

/* 7 — no playwright-cli / no sign-in: skipped without a key, a question or a block; tried again later */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL' }, { probe: NO });
  eq(p, 'no tool → no key, the skip on record', [s.add({ 'TC-01': 'FAIL' }, { run: 'rerun', probe: NO }), s.book()['TC-01'].state, s.book()['TC-01'].reason, s.book()['TC-01'].cli, H.labelOf(s.book()['TC-01'])], [null, 'skipped', 'cli-unavailable', false, 'Healing skipped — playwright-cli is not available']);
  eq(p, 'start for a TC that is not triggered', H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01' }).outcome, 'SKIP');
  eq(p, 'the tool appears later → the next failing command triggers', tcsOf(s.add({ 'TC-01': 'FAIL' }, { phase: 2 })), ['TC-01']);
  eq(p, 'no sign-in with the existing secrets → skipped, tried again on a later failure', [H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', now: s.at() }).outcome, H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'skipped', reason: 'sign-in-unavailable' }).outcome, tcsOf(s.add({ 'TC-01': 'FAIL' }, { phase: 2, run: 'rerun' }))], ['GO', 'RECORDED', ['TC-01']]);
  const forced = (v) => { const old = process.env.QA_PLAYWRIGHT_CLI_PROBE; process.env.QA_PLAYWRIGHT_CLI_PROBE = v; try { return H.probePlaywrightCli(s.root).ok; } finally { if (old === undefined) delete process.env.QA_PLAYWRIGHT_CLI_PROBE; else process.env.QA_PLAYWRIGHT_CLI_PROBE = old; } };
  eq(p, 'the probe seam', [forced('ok'), forced('missing')], [true, false]);
  check('7 playwright-cli missing or no sign-in → skipped silently (no key), on record, retried on a later failing command', p, {});
}

/* 8 — a recorded fix + a passing re-run of the TC = Automation healed */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL' }); s.add({ 'TC-01': 'FAIL' }, { run: 'rerun' });
  eq(p, 'a fix without start is refused', H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'x', files: ['pages/products.page.ts'] }).outcome, 'REFUSED');
  const go = H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', now: s.at() });
  eq(p, 'start', [go.outcome, go.tool, go.failures.length, fs.existsSync(path.join(s.root, 'test-results', H.HEAL_LOCK))], ['GO', 'playwright-cli', 2, true]);
  eq(p, 'a fix needs its cause and its files', [H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', files: ['pages/products.page.ts'] }).outcome, H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'stale locator' }).outcome], ['REFUSED', 'REFUSED']);
  const rec = H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'the Save button locator matched two buttons', files: ['pages/products.page.ts'], now: s.at() });
  eq(p, 'recorded — a claim, not a result', [rec.outcome, rec.state, H.labelOf(s.book()['TC-01']), fs.existsSync(path.join(s.root, 'test-results', H.HEAL_LOCK))], ['RECORDED', 'fixed', 'Healing failed — the fix was not validated by a re-run', false]);
  eq(p, 'a non-verdict re-run decides nothing', [s.add({ 'TC-01': 'INCOMPLETE' }, { run: 'rerun' }), s.book()['TC-01'].state], [null, 'fixed']);
  eq(p, 'the passing re-run decides', [s.add({ 'TC-01': 'PASS' }, { run: 'rerun' }), s.book()['TC-01'].state, s.book()['TC-01'].validation.status, s.book()['TC-01'].validation.summary], [null, 'healed', 'PASS', 'rerun-positive-4.summary.json']);
  eq(p, 'the report line', H.healLine(s.rr, 1), 'TC-01 Automation healed — the Save button locator matched two buttons');
  check('8 successful repair: start → record fixed → the targeted re-run passes → Automation healed (only the re-run decides)', p, {});
}

/* 9 — a recorded fix + a failing re-run = Healing failed; the original failure evidence is untouched */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL' }); s.add({ 'TC-01': 'FAIL' }, { run: 'rerun' });
  const before = ['first-positive-1.summary.json', 'rerun-positive-2.summary.json'].map((f) => fs.readFileSync(path.join(s.prog, f), 'utf8'));
  H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', now: s.at() });
  H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'wait for the grid', files: ['pages/products.page.ts'], now: s.at() });
  eq(p, 'the failing re-run decides; no second cycle', [s.add({ 'TC-01': 'FAIL' }, { run: 'rerun' }), s.book()['TC-01'].state, H.labelOf(s.book()['TC-01'])], [null, 'failed', 'Healing failed — the TC still fails after the fix (wait for the grid)']);
  eq(p, 'the two triggering failures stay on record, their summaries unchanged', [s.book()['TC-01'].failures.map((f) => f.summary), ['first-positive-1.summary.json', 'rerun-positive-2.summary.json'].map((f) => fs.readFileSync(path.join(s.prog, f), 'utf8') === before[['first-positive-1.summary.json', 'rerun-positive-2.summary.json'].indexOf(f)])], [['first-positive-1.summary.json', 'rerun-positive-2.summary.json'], [true, true]]);
  check('9 failed repair: the re-run still fails → Healing failed; the original failures and their evidence are preserved', p, {});
}

/* 10 — one healing cycle per TC per story run */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL' }); s.add({ 'TC-01': 'FAIL' }, { run: 'rerun' });
  H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', now: s.at() });
  H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'locator', files: ['pages/products.page.ts'], now: s.at() });
  s.add({ 'TC-01': 'PASS' }, { run: 'rerun' });
  eq(p, 'healed, then two new failures in later phases', [s.add({ 'TC-01': 'FAIL' }, { phase: 2 }), s.add({ 'TC-01': 'FAIL' }, { phase: 2, run: 'rerun' }), s.add({ 'TC-01': 'FAIL' }, { phase: 3 }), s.book()['TC-01'].state], [null, null, null, 'healed']);
  eq(p, 'start / record after the cycle', [H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01' }).outcome, H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'skipped', reason: 'inconclusive' }).outcome], ['SKIP', 'REFUSED']);
  // a triggered TC nobody recorded is named again (a reminder, the same cycle), and settles itself when it passes
  const r = story();
  r.add({ 'TC-01': 'FAIL' }); r.add({ 'TC-01': 'FAIL' }, { run: 'rerun' });
  eq(p, 'reminder while not recorded', [tcsOf(r.add({ 'TC-02': 'PASS' }, { stage: 'negative' })), H.labelOf(r.book()['TC-01'])], [['TC-01'], 'Healing skipped — not investigated']);
  eq(p, 'it passed before anyone looked', [r.add({ 'TC-01': 'PASS' }, { run: 'rerun' }), r.book()['TC-01'].reason], [null, 'not-needed']);
  check('10 only one healing cycle per TC per story run; an unrecorded trigger is repeated, never doubled', p, {});
}

/* 11 — safety beside running work: no heal while a stage runs, one heal at a time per code base, test code only */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL' }); s.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL' }, { run: 'rerun' });
  const old = new Date(Date.now() - 600000);
  for (const f of fs.readdirSync(s.prog)) fs.utimesSync(path.join(s.prog, f), old, old);
  // a stage call is running: a heartbeat file newer than every summary
  const hb = path.join(s.prog, 'negative-parallel.jsonl'); fs.writeFileSync(hb, '{"event":"test-start"}\n');
  const ledgerBefore = fs.readdirSync(s.prog).sort().join(',');
  const live = H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01' });
  eq(p, 'a stage in flight → SKIP, nothing of the running stage touched', [live.outcome, live.recorded, s.book()['TC-01'].reason, fs.readFileSync(hb, 'utf8'), fs.readdirSync(s.prog).sort().join(',') === ledgerBefore || fs.readdirSync(s.prog).includes(H.CLI_HEAL_FILE), fs.existsSync(path.join(s.root, 'test-results', H.HEAL_LOCK))], ['SKIP', true, 'busy', '{"event":"test-start"}\n', true, false]);
  eq(p, 'stageLive: the heartbeat counts until it is older than every summary or cold', [H.stageLive(s.prog), H.stageLive(s.prog, Date.now() + H.LIVE_WINDOW_MS + 1000)], ['negative-parallel.jsonl', null]);
  fs.utimesSync(hb, old, old);
  // another story heals on the same automation root
  const lock = path.join(s.root, 'test-results', H.HEAL_LOCK); fs.mkdirSync(path.dirname(lock), { recursive: true });
  fs.writeFileSync(lock, JSON.stringify({ owner: '/other/reports/US-2', tc: 'TC-09', at: new Date().toISOString() }));
  const held = H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-02' });
  eq(p, 'another heal on this code base → SKIP, its lock untouched', [held.outcome, /heal lock held by \/other\/reports\/US-2 TC-09/.test(held.reason), JSON.parse(fs.readFileSync(lock, 'utf8')).tc], ['SKIP', true, 'TC-09']);
  // busy is retried on the next failing command; a stale lock is taken over; the same TC may call start twice
  fs.writeFileSync(lock, JSON.stringify({ owner: '/other/reports/US-2', tc: 'TC-09', at: new Date(Date.now() - H.LOCK_STALE_MS - 1000).toISOString() }));
  eq(p, 'busy → due again on the next failing command', tcsOf(s.add({ 'TC-01': 'FAIL', 'TC-02': 'FAIL' }, { phase: 2 })), ['TC-01', 'TC-02']);
  for (const f of fs.readdirSync(s.prog)) fs.utimesSync(path.join(s.prog, f), old, old);
  eq(p, 'stale lock taken over; start is re-entrant for its TC; a second TC waits its turn', [H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01' }).outcome, H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01' }).outcome, H.start({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-02' }).outcome, JSON.parse(fs.readFileSync(lock, 'utf8')).tc], ['GO', 'GO', 'SKIP', 'TC-01']);
  // test code only, no credential in the record
  fs.writeFileSync(path.join(path.dirname(s.root), 'app.controller.ts'), '// application\n');
  eq(p, 'a file outside the automation root / a missing file is refused', [H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'x', files: ['../app.controller.ts'] }).outcome, H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'x', files: ['pages/none.ts'] }).outcome, s.book()['TC-01'].state], ['REFUSED', 'REFUSED', 'triggered']);
  eq(p, 'a credential-looking text is refused', H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'login needs password=Secret123', files: ['pages/products.page.ts'] }).outcome, 'REFUSED');
  eq(p, 'the record releases the lock', [H.record({ resultsRoot: s.rr, cwd: s.root, tc: 'TC-01', result: 'fixed', rootCause: 'locator', files: ['pages/products.page.ts'] }).outcome, fs.existsSync(lock)], ['RECORDED', false]);
  check('11 parallel safety: no heal while a stage runs (workers untouched), one heal at a time per automation root, only files of the automation root, no credential text', p, {});
}

/* 12 — the CLI: always exit 0, one JSON line */
{
  const p = []; const s = story();
  s.add({ 'TC-01': 'FAIL' }); s.add({ 'TC-01': 'FAIL' }, { run: 'rerun' });
  const old = new Date(Date.now() - 600000);
  for (const f of fs.readdirSync(s.prog)) fs.utimesSync(path.join(s.prog, f), old, old);
  const cli = (...a) => { const r = spawnSync(process.execPath, [path.join(here, 'cli-heal.mjs'), ...a], { encoding: 'utf8' }); let j = null; try { j = JSON.parse(r.stdout); } catch { j = null; } return [r.status, j && j.outcome]; };
  eq(p, 'start / record / status / bad calls', [cli('start', '--results-root', s.rr, '--cwd', s.root, '--tc', 'TC-01'), cli('record', '--results-root', s.rr, '--cwd', s.root, '--tc', 'TC-01', '--result', 'skipped', '--reason', 'no-root-cause'), cli('status', '--results-root', s.rr), cli('start', '--results-root', s.rr), cli('start')], [[0, 'GO'], [0, 'RECORDED'], [0, 'OK'], [0, 'REFUSED'], [0, 'REFUSED']]);
  eq(p, 'recorded through the CLI', [s.book()['TC-01'].state, s.book()['TC-01'].reason], ['skipped', 'no-root-cause']);
  check('12 the command line: start · record · status, exit 0 always (a heal never fails a run)', p, {});
}

fs.rmSync(TMP, { recursive: true, force: true });
const out = { tool: 'selftest-cli-heal', ran: cases.length, ok: fail.length === 0, cases, mismatches: fail,
  note: fail.length ? 'cli-heal.mjs disagrees with its documented behaviour — do not rely on the healing trigger until this passes.' : 'The trigger, the book and the lock behave as documented.' };
process.stdout.write(JSON.stringify(out, null, process.argv.includes('--pretty') ? 2 : 0) + '\n');
process.exit(fail.length ? 1 : 0);
