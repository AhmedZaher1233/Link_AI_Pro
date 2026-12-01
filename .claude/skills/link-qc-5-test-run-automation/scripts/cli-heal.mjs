#!/usr/bin/env node
// cli-heal.mjs — the automatic playwright-cli healing of a TC that keeps failing (link-qc-5 3.4)
//
// The SCRIPT decides when a TC is due and keeps the book; the MODEL investigates, fixes test code and re-runs — without a
// question to the user (references/cli-investigation.md, loaded only on a `cli_heal` key in a stage payload).
//
//   trigger   the same TC FAILED in two CONSECUTIVE commands of the active story run (every phase in the story's progress
//             folder; one failure per stage call — the alone re-check of the isolation step and burn-in repeats belong to
//             their call). A PASS in between ends the sequence. Never counted: a failure recorded for another definition
//             of the TC (tc-hash), a superseded attempt, a non-verdict (INCOMPLETE / NOT_RUN / SKIP), an archived run.
//             Decided at the END of the stage call that holds the second failure — the model acts before the next stage.
//   one cycle per TC per story run (the book, artifacts/progress/cli-heal.json — it moves away with `archive`). Only a skip
//             the tool or the machine caused (no playwright-cli, no sign-in, no slot, another heal running) is tried again
//             on a later failing command.
//   never     an install, a question, a wait or a block: no playwright-cli → the key is absent and the skip is on record.
//   result    `record --result fixed` is only a claim; the NEXT verdict of the TC from a stage call decides
//             `Automation healed` (PASS) or `Healing failed` (FAIL). The TC's status always comes from its attempts.
//
// Usage:
//   node cli-heal.mjs start  --results-root <story folder> --cwd <automation root> --tc <TC-ID> [--pretty]
//   node cli-heal.mjs record --results-root <story folder> --cwd <automation root> --tc <TC-ID>
//        --result fixed --root-cause "<one sentence>" --files <changed test files, comma separated>
//      | --result skipped --reason <application-defect|environment|inconclusive|no-root-cause|no-heal-iteration|
//                                   sign-in-unavailable|no-capacity> [--note "<text>"]
//   node cli-heal.mjs status --results-root <story folder> [--pretty]
// Always exits 0 — the payload's `outcome` decides (GO · SKIP · RECORDED · REFUSED · OK).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, print } from './scan-lib.mjs';

export const CLI_HEAL_FILE = 'cli-heal.json';
export const CLI_HEAL_SCHEMA = 'skill5-cli-heal/2';
export const HEAL_LOCK = 'qa-cli-heal.lock';          // {automation root}/test-results/ — one heal at a time per code base
export const LOCK_STALE_MS = 30 * 60 * 1000;
export const LIVE_WINDOW_MS = 120000;
export const HEAL_LABEL = Object.freeze({ healed: 'Automation healed', failed: 'Healing failed', skipped: 'Healing skipped' });
/** Why a heal did not happen. `retry: true` = caused by the tool or the machine, tried again on a later failing command. */
export const SKIP_REASONS = Object.freeze({
  'cli-unavailable': { text: 'playwright-cli is not available', retry: true },
  'sign-in-unavailable': { text: 'no sign-in with the existing secrets', retry: true },
  'no-capacity': { text: 'no free browser slot', retry: true },
  busy: { text: 'a stage or another heal was running', retry: true },
  'application-defect': { text: 'application defect — the failure stands', retry: false },
  environment: { text: 'environment failure — the failure stands', retry: false },
  inconclusive: { text: 'classification inconclusive — the failure stands', retry: false },
  'no-root-cause': { text: 'no automation root cause found', retry: false },
  'no-heal-iteration': { text: 'no heal iteration left in the phase', retry: false },
  'not-investigated': { text: 'not investigated', retry: false },
  'not-needed': { text: 'passed again before the investigation', retry: false },
});
const MODEL_REASONS = ['application-defect', 'environment', 'inconclusive', 'no-root-cause', 'no-heal-iteration', 'sign-in-unavailable', 'no-capacity'];

const ms = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? t : null; };
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const readdirSafe = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const posix = (p) => String(p).replace(/\\/g, '/');
const byId = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const oneLine = (s, max = 200) => String(s ?? '').replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const SECRET_RE = /(pass(?:word|wd)?|pwd|token|secret|api[_-]?key|authorization|bearer)\s*[:=]\s*\S+|\bbearer\s+[\w.~+/-]{12,}/i;

/** Is playwright-cli usable here? Never installs. QA_PLAYWRIGHT_CLI_PROBE=ok|missing is the harness seam. */
export function probePlaywrightCli(cwd) {
  const forced = process.env.QA_PLAYWRIGHT_CLI_PROBE;
  if (forced) return forced === 'ok' ? { ok: true, via: 'playwright-cli' } : { ok: false };
  for (const [cmd, args, via] of [['playwright-cli', ['--version'], 'playwright-cli'], ['npx', ['--no-install', 'playwright-cli', '--version'], 'npx --no-install playwright-cli']]) {
    try {
      const r = spawnSync(cmd, args, { cwd, timeout: 5000, windowsHide: true, shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' });
      if (r.status === 0 && /\d+\.\d+/.test(String(r.stdout || ''))) return { ok: true, via };
    } catch { /* not installed */ }
  }
  return { ok: false };
}

/** Every stage summary of the story run (all phases, setup left out), oldest first — each with its file name. */
export function storySummaries(progressDir, exceptFile = null) {
  const out = [];
  for (const f of readdirSafe(progressDir).filter((x) => /^(first|rerun)-[a-z]+-\d+\.summary\.json$/.test(x))) {
    if (exceptFile && path.resolve(progressDir, f) === path.resolve(exceptFile)) continue;
    const s = readJson(path.join(progressDir, f));
    if (!s || s.stage === 'setup') continue;
    out.push({ ...s, _file: f });
  }
  return sortSummaries(out);
}
const sortSummaries = (list) => list.slice().sort((x, y) => (ms(x.startedAt) || 0) - (ms(y.startedAt) || 0) || (x.seq || 0) - (y.seq || 0));

/** phase → Set of superseded attempt ids, from every run file of the story (published and draft). Skill 5 writes none. */
export function supersededIds(resultsRoot) {
  const out = new Map();
  const take = (file) => {
    const run = readJson(file);
    const m = path.basename(file).match(/^phase-(\d+)\.json$/);
    if (!run || !m || !Array.isArray(run.superseded_attempts)) return;
    const set = out.get(Number(m[1])) || new Set();
    for (const r of run.superseded_attempts) if (r && typeof r.attempt === 'string') set.add(r.attempt);
    out.set(Number(m[1]), set);
  };
  if (!resultsRoot) return out;
  for (const f of readdirSafe(path.join(resultsRoot, '.runs'))) if (/^phase-\d+\.json$/.test(f)) take(path.join(resultsRoot, '.runs', f));
  for (const d of readdirSafe(path.join(resultsRoot, 'artifacts', 'drafts'))) {
    const dir = path.join(resultsRoot, 'artifacts', 'drafts', d, '.runs');
    for (const f of readdirSafe(dir)) if (/^phase-\d+\.json$/.test(f)) take(path.join(dir, f));
  }
  return out;
}
// every command of this summary that ran the TC is superseded → the summary's verdict for it is history, not counted
function supersededIn(s, tc, sup) {
  const set = sup.get(Number(s.phase));
  if (!set || !set.size) return false;
  const ids = (s.groups || []).filter((g) => (g.tcs || []).includes(tc) && (!g.onlyTcs || g.onlyTcs.includes(tc)))
    .map((g) => (g.progressFile ? path.basename(String(g.progressFile)).replace(/\.jsonl$/i, '') : null)).filter(Boolean);
  return ids.length > 0 && ids.every((id) => set.has(id));
}
const refOf = (s) => ({ phase: s.phase ?? null, run: s.run || null, stage: s.stage || null, seq: s.seq ?? null, summary: s._file || null, at: s.startedAt || null });

/** The TC's run of consecutive FAIL commands at the end of the story run so far (references, oldest first). */
export function failureStreak(tc, summaries, { def = '', superseded = new Map() } = {}) {
  let streak = [];
  for (const s of summaries) {
    const st = s.tcs ? s.tcs[tc] : undefined;
    if (st !== 'PASS' && st !== 'FAIL') continue;                          // not run here, or no verdict
    if (supersededIn(s, tc, superseded)) continue;
    if (st === 'PASS') { streak = []; continue; }
    const was = (s.tc_def && typeof s.tc_def[tc] === 'string') ? s.tc_def[tc] : '';
    if (was !== (def || '')) { streak = []; continue; }                    // another definition of the TC
    streak.push(refOf(s));
  }
  return streak;
}

/** TC → hash of its CURRENT definition in the approved document the run file names ({} when it cannot be read). */
export async function tcDefinitions({ runFile, cwd, ids = [] }) {
  try {
    if (!ids.length) return {};
    const run = readJson(runFile) || {};
    const v = run.source_tc_doc;
    if (!v) return {};
    const cands = [];
    if (path.isAbsolute(String(v))) cands.push(String(v));
    else for (let d = path.resolve(cwd || path.dirname(runFile)), i = 0; i < 6; i++) { cands.push(path.join(d, String(v))); const up = path.dirname(d); if (up === d) break; d = up; }
    const doc = cands.find((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } });
    if (!doc) return {};
    const { hashDocument } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'tc-hash.mjs')).href);
    const h = hashDocument(fs.readFileSync(doc, 'utf8'), '', ids);
    return Object.fromEntries(Object.entries(h).map(([id, x]) => [id, x.hash]));
  } catch { return {}; }
}

export function loadBook(progressDir) {
  const b = readJson(path.join(progressDir, CLI_HEAL_FILE));
  return b && b.schema === CLI_HEAL_SCHEMA && b.tcs && typeof b.tcs === 'object' ? b : { schema: CLI_HEAL_SCHEMA, tcs: {} };
}
function saveBook(progressDir, book) {
  fs.mkdirSync(progressDir, { recursive: true });
  const file = path.join(progressDir, CLI_HEAL_FILE);
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(book, null, 2) + '\n');
  fs.renameSync(tmp, file);
}
const isFinal = (e) => !!e && !(e.state === 'skipped' && SKIP_REASONS[e.reason] && SKIP_REASONS[e.reason].retry) && e.state !== undefined;

// a recorded fix is decided by the TC's next verdict from a stage call that started after the fix was recorded
function resolveFixes(book, summaries) {
  let changed = false;
  for (const [tc, e] of Object.entries(book.tcs)) {
    if (e.state !== 'fixed') continue;
    const t0 = ms(e.fixed_at) || 0;
    const v = summaries.find((s) => (ms(s.startedAt) || 0) >= t0 && s.tcs && (s.tcs[tc] === 'PASS' || s.tcs[tc] === 'FAIL'));
    if (!v) continue;
    e.state = v.tcs[tc] === 'PASS' ? 'healed' : 'failed';
    e.validation = { ...refOf(v), status: v.tcs[tc] };
    changed = true;
  }
  return changed;
}

/** End of a stage call: settle recorded fixes, find the TCs now due, probe the tool once, keep the book.
    → { tcs[], failures{}, tool, required, reference, rule } for the stage payload, or null (nothing to do). */
export function evaluate({ progressDir, resultsRoot = null, cwd = null, current = null, summaries = null, defs = {}, probe = probePlaywrightCli, now = new Date() } = {}) {
  // the call's own summary carries the definition hash of its failing TCs (`tc_def`), so a later call can compare
  const cur = current ? { ...current, tc_def: { ...(current.tc_def || {}), ...defs } } : null;
  const all = sortSummaries([...(summaries || storySummaries(progressDir)), ...(cur ? [cur] : [])]);
  const verdict = (s, tc) => !!s.tcs && (s.tcs[tc] === 'PASS' || s.tcs[tc] === 'FAIL');
  const book = loadBook(progressDir);
  let changed = resolveFixes(book, all);
  const sup = supersededIds(resultsRoot);
  const at = now.toISOString();
  const due = [];
  for (const tc of Object.keys((cur && cur.tcs) || {}).sort(byId)) {
    const st = cur.tcs[tc];
    const e = book.tcs[tc];
    if (e && e.state === 'triggered' && st === 'PASS') { book.tcs[tc] = { ...e, state: 'skipped', reason: 'not-needed', at }; changed = true; continue; }
    if (st !== 'FAIL' || isFinal(e)) continue;
    const streak = failureStreak(tc, all, { def: defs[tc] || '', superseded: sup });
    if (streak.length < 2 || all.filter((s) => verdict(s, tc)).pop() !== cur) continue;       // the second failure is THIS call's
    due.push({ tc, failures: streak.slice(-2) });
  }
  let tool = null;
  if (due.length) {
    tool = probe(cwd);
    for (const d of due) {
      const base = { failures: d.failures, phase: cur.phase ?? null, stage: cur.stage || null, at, cli: !!(tool && tool.ok) };
      book.tcs[d.tc] = tool && tool.ok ? { state: 'triggered', ...base, tool: tool.via } : { state: 'skipped', reason: 'cli-unavailable', ...base };
    }
    changed = true;
  }
  if (changed) saveBook(progressDir, book);
  // newly due + triggered earlier and still not recorded (a reminder — the cycle is the same one)
  const open = Object.keys(book.tcs).filter((tc) => book.tcs[tc].state === 'triggered').sort(byId);
  if (!open.length) return null;
  return {
    required: true, tcs: open, tool: book.tcs[open[0]].tool,
    failures: Object.fromEntries(open.map((tc) => [tc, (book.tcs[tc].failures || []).map((f) => 'phase ' + f.phase + ' ' + f.run + '-' + f.stage + '-' + f.seq)])),
    reference: 'references/cli-investigation.md',
    rule: 'now, before the next stage, no question: per TC `cli-heal.mjs start` → GO: classify from the evidence; an automation defect is investigated with playwright-cli (Chrome), fixed in test code only and re-run through impact.mjs; anything else is recorded skipped. Every TC ends with `cli-heal.mjs record`',
  };
}

/** Is a stage call running in this story right now? (a heartbeat / status file newer than the newest summary, still warm) */
export function stageLive(progressDir, now = Date.now()) {
  let newest = 0;
  const files = readdirSafe(progressDir);
  for (const f of files) if (/\.summary\.json$/.test(f)) { try { newest = Math.max(newest, fs.statSync(path.join(progressDir, f)).mtimeMs); } catch { /* vanished */ } }
  for (const f of files) {
    if (!/\.jsonl$/.test(f) && f !== 'status.json') continue;
    try { const m = fs.statSync(path.join(progressDir, f)).mtimeMs; if (m > newest + 5000 && now - m < LIVE_WINDOW_MS) return f; } catch { /* vanished */ }
  }
  return null;
}
const lockFile = (cwd) => path.join(cwd, 'test-results', HEAL_LOCK);
function takeLock(cwd, owner, tc, now) {
  const file = lockFile(cwd);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let i = 0; i < 2; i++) {
    try { const fd = fs.openSync(file, 'wx'); fs.writeFileSync(fd, JSON.stringify({ owner, tc, at: new Date(now).toISOString() }) + '\n'); fs.closeSync(fd); return { ok: true }; }
    catch (err) {
      if (err.code !== 'EEXIST') return { ok: false, holder: 'the lock could not be written' };
      const cur = readJson(file);
      if (cur && cur.owner === owner && cur.tc === tc) return { ok: true };
      const age = now - (ms(cur && cur.at) || (() => { try { return fs.statSync(file).mtimeMs; } catch { return now; } })());
      if (age < LOCK_STALE_MS) return { ok: false, holder: cur ? posix(cur.owner) + ' ' + cur.tc : 'another heal' };
      try { fs.rmSync(file, { force: true }); } catch { /* raced */ }
    }
  }
  return { ok: false, holder: 'another heal' };
}
function dropLock(cwd, owner, tc) {
  const cur = readJson(lockFile(cwd));
  if (cur && cur.owner === owner && cur.tc === tc) { try { fs.rmSync(lockFile(cwd), { force: true }); } catch { /* gone */ } }
}

/** Before the investigation of one TC: GO only for a triggered TC, with no stage running and no other heal on this code. */
export function start({ resultsRoot, cwd, tc, now = Date.now() }) {
  const progressDir = path.join(resultsRoot, 'artifacts', 'progress');
  const book = loadBook(progressDir);
  const e = book.tcs[tc];
  if (!e || e.state !== 'triggered') return { outcome: 'SKIP', tc, reason: e ? 'already ' + e.state + ' — one healing cycle per TC per story run' : 'not triggered — the script decides which TC is due', recorded: false };
  const skip = (detail) => {
    book.tcs[tc] = { ...e, state: 'skipped', reason: 'busy', note: detail, at: new Date(now).toISOString() };
    saveBook(progressDir, book);
    return { outcome: 'SKIP', tc, reason: SKIP_REASONS.busy.text + ' (' + detail + ')', recorded: true, next: 'continue the normal flow — nothing else to do for this TC now' };
  };
  const live = stageLive(progressDir, now);
  if (live) return skip('stage in flight: ' + live);
  const lock = takeLock(path.resolve(cwd), posix(path.resolve(resultsRoot)), tc, now);
  if (!lock.ok) return skip('heal lock held by ' + lock.holder);
  book.tcs[tc] = { ...e, started_at: new Date(now).toISOString() };
  saveBook(progressDir, book);
  return { outcome: 'GO', tc, tool: e.tool, failures: e.failures, next: 'classify from the two failures\' evidence, then record — fixed (root cause + files) or skipped (reason)' };
}

/** The model's report for one TC: a fix it applied (a claim — the next verdict decides) or why nothing was changed. */
export function record({ resultsRoot, cwd, tc, result, reason = null, note = null, rootCause = null, files = [], now = Date.now() }) {
  const progressDir = path.join(resultsRoot, 'artifacts', 'progress');
  const book = loadBook(progressDir);
  const e = book.tcs[tc];
  const refuse = (why) => ({ outcome: 'REFUSED', tc, reason: why });
  if (!e || e.state !== 'triggered') return refuse(e ? 'already ' + e.state : 'not triggered');
  const root = path.resolve(cwd);
  const at = new Date(now).toISOString();
  if ([rootCause, note].some((t) => t && SECRET_RE.test(String(t)))) return refuse('the text looks like it carries a credential — describe the cause without one');
  if (result === 'fixed') {
    if (!e.started_at) return refuse('no `start` for this TC — a fix is recorded only for an investigation that started');
    if (!oneLine(rootCause)) return refuse('--root-cause "<one sentence>" is required');
    if (!files.length) return refuse('--files <changed test files> is required');
    const outside = files.filter((f) => { const abs = path.resolve(root, f); const rel = path.relative(root, abs); return rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(abs); });
    if (outside.length) return refuse('not a file of the automation root: ' + outside.join(', ') + ' — only test code is fixed, never the application');
    book.tcs[tc] = { ...e, state: 'fixed', root_cause: oneLine(rootCause), files: files.map((f) => posix(path.relative(root, path.resolve(root, f)))), fixed_at: at };
  } else if (result === 'skipped') {
    if (!MODEL_REASONS.includes(reason)) return refuse('--reason must be one of ' + MODEL_REASONS.join(' | '));
    book.tcs[tc] = { ...e, state: 'skipped', reason, ...(oneLine(note) ? { note: oneLine(note) } : {}), at };
  } else return refuse('--result must be fixed or skipped');
  saveBook(progressDir, book);
  dropLock(root, posix(path.resolve(resultsRoot)), tc);
  return {
    outcome: 'RECORDED', tc, state: book.tcs[tc].state,
    next: result === 'fixed' ? 'validate now: Checkpoint A on the changed files, impact.mjs select, the impacted re-run — its verdict decides healed / failed' : 'the failure stands as it is — continue the normal flow',
  };
}

/** What the report says about one book entry. */
export function labelOf(e) {
  if (!e) return null;
  if (e.state === 'healed') return HEAL_LABEL.healed + (e.root_cause ? ' — ' + e.root_cause : '');
  if (e.state === 'failed') return HEAL_LABEL.failed + ' — the TC still fails after the fix' + (e.root_cause ? ' (' + e.root_cause + ')' : '');
  if (e.state === 'fixed') return HEAL_LABEL.failed + ' — the fix was not validated by a re-run';
  if (e.state === 'triggered') return HEAL_LABEL.skipped + ' — ' + SKIP_REASONS['not-investigated'].text;
  const r = SKIP_REASONS[e.reason];
  return HEAL_LABEL.skipped + ' — ' + (r ? r.text : String(e.reason || 'no reason recorded'));
}
/** The phase's `Automation healing` bullet value (the TCs triggered or validated in that phase), or null. */
export function healLine(resultsRoot, phase) {
  const book = loadBook(path.join(resultsRoot, 'artifacts', 'progress'));
  const mine = Object.keys(book.tcs).filter((tc) => { const e = book.tcs[tc]; return Number(e.phase) === Number(phase) || (e.validation && Number(e.validation.phase) === Number(phase)); }).sort(byId);
  return mine.length ? mine.map((tc) => tc + ' ' + labelOf(book.tcs[tc])).join(' · ') : null;
}

/* ---------------- CLI ---------------- */
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const a = parseArgs(process.argv.slice(2));
  const cmd = a._[0];
  const str = (k) => (typeof a[k] === 'string' ? a[k] : null);
  const rr = str('results-root') ? path.resolve(str('results-root')) : null;
  let out;
  if (!rr) out = { outcome: 'REFUSED', reason: '--results-root <story folder> is required' };
  else if (cmd === 'status') { const b = loadBook(path.join(rr, 'artifacts', 'progress')); out = { outcome: 'OK', schema: b.schema, tcs: Object.fromEntries(Object.entries(b.tcs).map(([tc, e]) => [tc, { state: e.state, label: labelOf(e), phase: e.phase ?? null }])) }; }
  else if (!str('tc') || !str('cwd')) out = { outcome: 'REFUSED', reason: '--tc <TC-ID> and --cwd <automation root> are required' };
  else if (cmd === 'start') out = start({ resultsRoot: rr, cwd: str('cwd'), tc: str('tc') });
  else if (cmd === 'record') out = record({ resultsRoot: rr, cwd: str('cwd'), tc: str('tc'), result: str('result'), reason: str('reason'), note: str('note'), rootCause: str('root-cause'), files: str('files') ? str('files').split(',').map((s) => s.trim()).filter(Boolean) : [] });
  else out = { outcome: 'REFUSED', reason: 'usage: cli-heal.mjs start | record | status' };
  print({ tool: 'cli-heal', ...out }, a);
}
