// link-qc-4 — journeys.mjs: project journeys (command `journeys` of run-control.mjs). Zero dependencies.
//
// The list of journeys is the strategy's: detailed-testing-plan.md section 6 (E2E-###) — read, never written. Every spec
// has its OWN part file with the steps it adds; the map and the test-case document of a complete journey are built from
// those files, so two testers never edit one file while a journey grows. Format: references/journeys.md.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as rc from './run-control.mjs';

const { lf, DASH, sha256, posix, uniq, exists, readText, firstTable, section, tables, headKeys, bullets, mdTable, fail } = rc;
export const JOURNEY_ID = /E2E-\d+/;
export const DEFAULTS = { dir: 'Testing/Journeys', tcRoot: 'Testing/Manual_Test/TestCases', execRoot: 'Testing/Test-Execution', automationRoot: 'Testing/Automation' };
const h12 = (s) => sha256(lf(s)).slice(0, 12);
const listOf = (v) => String(v ?? '').split(/\s*[,;]\s*/).map((x) => x.replace(/`/g, '').trim()).filter((x) => x && x !== DASH);
const same = (a, b) => String(a).replace(/\s+/g, ' ').trim().toLowerCase() === String(b).replace(/\s+/g, ' ').trim().toLowerCase();
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 5).join('-').slice(0, 40).replace(/-$/, '') || 'journey';
const kids = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const walk = (d, re, out = []) => { for (const e of kids(d)) { if (/^(node_modules|\.git|test-results|dist|build)$/.test(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p, re, out); else if (re.test(e.name)) out.push(p); } return out; };
/** TC id of a journey: E2E-003 → TC-9003. Unique in the project, so one Playwright run can hold several journeys. */
export const journeyTcId = (id) => 'TC-9' + String(Number(id.replace(/^E2E-/, ''))).padStart(3, '0');
const holdsId = (text, id) => new RegExp('(?<![A-Za-z0-9-])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9]|-[A-Za-z0-9])').test(text);

// ------------------------------------------------------------------------------------------------- reading the inputs
export function splitMainSteps(cell) {
  const s = String(cell ?? '').trim(); if (!s || s === DASH) return [];
  const nums = [...s.matchAll(/(?:^|\s|>)\d+[.)]\s+/g)];
  const parts = nums.length >= 2 ? s.split(/(?:^|\s|(?<=>))\d+[.)]\s+/) : /<br\s*\/?>/i.test(s) ? s.split(/<br\s*\/?>/i) : /→|->/.test(s) ? s.split(/→|->/) : s.split(/;/);
  return parts.map((x) => x.replace(/<br\s*\/?>/gi, ' ').replace(/^[\s,;→]+|[\s,;→]+$/g, '').trim()).filter(Boolean);
}
/** The journey rows: section 6 of the detailed testing plan — or the confirmed fallback list, the same table in definitions.md. */
export function parseJourneyRows(text) {
  const src = section(lf(text), 2, /^6\b/) ?? lf(text);
  const t = tables(src).find((x) => x.header.some((c) => /^Journey\b/i.test(c)) && x.header.some((c) => /^Requirement IDs?$/i.test(c)));
  return (t ? t.rows : []).filter((r) => JOURNEY_ID.test(r.get('ID'))).map((r) => ({
    id: JOURNEY_ID.exec(r.get('ID'))[0], name: r.get('Scenario'), roles: r.get(/^Roles/i).split(/→|->|,|;/).map((x) => x.trim()).filter((x) => x && x !== DASH), steps: splitMainSteps(r.get(/^Journey\b/i)),
    reqs: listOf(r.get(/^Requirement IDs?$/i)), data: r.get(/^Test data/i), priority: r.get('Priority') || DASH, status: r.get('Status') || DASH, question: (/Q-\d+/.exec(r.get('Status')) || [])[0] || null, hash: h12(r.line),
  })).map((j) => ({ ...j, roles: uniq(j.roles) }));
}
/** Requirement → journeys, from the `E2E` column of section 5.1. */
export function parseE2eColumn(text) {
  const t = firstTable(section(lf(text), 3, /^5\.1\b/)); const m = new Map();
  for (const r of t ? t.rows : []) for (const q of listOf(r.get(/^Requirement IDs?$/i))) m.set(q, uniq([...(m.get(q) || []), ...(r.get('E2E').match(/E2E-\d+/g) || [])]));
  return m;
}
/** One spec's own part file: the steps it adds to each journey it belongs to. */
export function parsePart(text, file) {
  const src = lf(text); const head = headKeys(src.split(/^## /m)[0]); const [specPath, specHash] = (() => { const m = /^(.*?)\s+—\s+sha256\s+([0-9a-f]{12})\b/.exec(head.Spec || ''); return m ? [m[1].replace(/`/g, '').trim(), m[2]] : [(head.Spec || '').trim() || null, null]; })();
  const acc = firstTable(section(src, 2, /^Accounts\b/)); const dat = firstTable(section(src, 2, /^Data\b/));
  const sections = src.split(/^(?=## )/m).filter((s) => /^## E2E-\d+ · step \d+/.test(s)).map((s) => {
    const m = /^## (E2E-\d+) · step (\d+)/.exec(s); const h = headKeys(s); const lines = s.split('\n'); const at = lines.findIndex((l) => /^\*\*Steps:\*\*/.test(l));
    const steps = at < 0 ? [] : lines.slice(at + 1).filter((l) => /^\s*\d+\.\s/.test(l)).map((l) => l.replace(/^\s*\d+\.\s/, ''));
    return { journey: m[1], step: Number(m[2]), mainStep: h['Main step'] || '', reqs: listOf(h['Requirement IDs']), roles: listOf(h.Role), precondition: h.Precondition || DASH, checkpoint: h.Checkpoint || '', reuses: h.Reuses || DASH, steps, raw: s.trimEnd() };
  });
  return { file: posix(file), story: (head.Story || path.basename(file, '.md')).split(' — ')[0].trim(), title: head.Story || path.basename(file, '.md'), spec: specPath, specHash, reqs: listOf(head['Requirement IDs']), tcDoc: head['TC document'] || null, ledger: head.Ledger || null, reports: head.Reports || null,
    implemented: (head.Implemented || 'yes').toLowerCase(), baseUrl: head['Base URL'] || DASH, locale: head.Locale || 'en', accounts: (acc ? acc.rows : []).map((r) => ({ role: r.get('Role'), username: r.get('Username'), note: r.get('Note') })), data: (dat ? dat.rows : []).map((r) => ({ id: r.get('ID'), name: r.get(/^Data item/i), look: r.get(/^Must look like/i), way: r.get(/^Best way/i) || DASH })), sections };
}
export function loadParts(dir) { return kids(path.join(dir, 'specs')).filter((e) => e.isFile() && /\.md$/i.test(e.name)).map((e) => path.join(dir, 'specs', e.name)).sort().map((f) => parsePart(readText(f), f)); }
export function loadIterations(dir) { return kids(path.join(dir, 'iterations')).filter((e) => /\.md$/i.test(e.name)).map((e) => { const t = tables(readText(path.join(dir, 'iterations', e.name)))[0]; return { name: e.name.replace(/\.md$/i, ''), stories: (t ? t.rows : []).map((r) => r.get('Story')).filter(Boolean) }; }).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })); }

// ------------------------------------------------------------------------------------------------ one journey, evaluated
/** Joins the parts of one journey: which main steps and requirement IDs are written, by which story, and what is stale. */
export function evalJourney(row, parts, { root = '.', specs = [] } = {}) {
  const problems = []; const secs = parts.flatMap((p) => p.sections.filter((s) => s.journey === row.id).map((s) => ({ ...s, part: p }))).sort((a, b) => a.step - b.step);
  const steps = row.steps.map((text, i) => {
    const mine = secs.filter((s) => s.step === i + 1); const n = i + 1;
    if (!mine.length) return { n, text, state: 'missing', story: null, reqs: [], role: DASH, why: 'its steps are not written yet' };
    if (mine.length > 1) problems.push({ code: 'step-written-twice', message: row.id + ' step ' + n + ' is written in ' + mine.map((s) => path.basename(s.part.file)).join(' and ') });
    const s = mine[0]; const why = [];
    if (!s.steps.length) why.push('it holds no test steps'); if (!s.checkpoint) why.push('it has no checkpoint');
    if (!same(s.mainStep, text)) why.push('the strategy row changed this step');
    for (const r of s.roles) if (!row.roles.some((x) => same(x, r))) why.push('the role "' + r + '" is not in the strategy row');
    for (const q of s.reqs) if (!row.reqs.includes(q)) why.push(q + ' is no longer in the strategy row');
    if (s.part.specHash) { const f = path.resolve(root, s.part.spec); if (!exists(f)) why.push('its spec file is not found: ' + s.part.spec); else if (sha256(fs.readFileSync(f)).slice(0, 12) !== s.part.specHash) why.push('its spec changed since the steps were written'); }
    const toks = s.steps.join('\n').match(/\[[AD]\d+\]/g) || [];
    for (const t of uniq(toks)) { const k = Number(t.slice(2, -1)); if (t[1] === 'A' && (k < 1 || k > row.roles.length)) why.push(t + ' has no role in the strategy row'); if (t[1] === 'D' && (Math.floor(k / 10) !== n || !s.part.data.some((d) => d.id === 'D' + k))) why.push(t + ' is not a data row of step ' + n); }
    return { n, text, state: why.length ? 'needs update' : 'written', why: why.join('; ') || null, story: s.part.story, reqs: s.reqs, role: s.roles.join(', ') || DASH, sec: s };
  });
  for (const s of secs) if (s.step < 1 || s.step > row.steps.length) problems.push({ code: 'step-not-in-the-row', message: path.basename(s.part.file) + ' writes step ' + s.step + ' of ' + row.id + ', the strategy row has ' + row.steps.length });
  const claimed = new Map(); for (const s of secs) for (const q of s.reqs) if (row.reqs.includes(q)) claimed.set(q, uniq([...(claimed.get(q) || []), s.part.story]));
  const reqs = row.reqs.map((id) => { if (claimed.has(id)) return { id, state: 'written', by: claimed.get(id) }; const hit = specs.filter((f) => holdsId(f.text, id)); return { id, state: hit.length ? 'spec here, steps not written' : 'spec not here yet', by: [], specs: hit.map((f) => f.path), ambiguous: hit.length > 1 }; });
  const missing = steps.filter((s) => s.state === 'missing').length + reqs.filter((r) => r.state !== 'written').length; const stale = steps.filter((s) => s.state === 'needs update');
  if (!row.steps.length) problems.push({ code: 'row-without-steps', message: row.id + ' has no main steps in its "Journey" cell' }); if (!row.reqs.length) problems.push({ code: 'row-without-requirements', message: row.id + ' has no requirement IDs — completeness cannot be decided' });
  let at = 0; for (const s of steps) { const k = s.sec ? s.sec.steps.length : 0; s.tcSteps = k ? (at + 1) + (k > 1 ? '-' + (at + k) : '') : DASH; s.from = at + 1; s.to = at + k; at += k; }
  const stories = uniq(secs.map((s) => s.part.story)); const open = !row.steps.length || !row.reqs.length || problems.some((p) => /twice|not-in-the-row/.test(p.code));
  return { id: row.id, name: row.name, row, steps, reqs, stories, problems, state: missing || open ? 'growing' : stale.length ? 'needs update' : 'complete', stale: stale.map((s) => ({ step: s.n, story: s.story, why: s.why })), human: steps.some((s) => s.sec && s.sec.steps.some((x) => /^\[HUMAN\]/.test(x))), secs };
}
/** Fingerprint of what the test-case document is built from: the row, every section and its data rows. */
export const builtFrom = (j) => h12([j.row.roles.join('>'), ...j.steps.map((s) => (s.sec ? s.sec.raw : '')), ...j.secs.flatMap((s) => s.part.data.filter((d) => Math.floor(Number(d.id.slice(1)) / 10) === s.step).map((d) => [d.id, d.name, d.look].join('|')))].join('\n\u0000\n'));

// ------------------------------------------------------------------------------------- the test-case document of a journey
const roleAccounts = (j) => j.row.roles.map((role, i) => { const hits = j.secs.flatMap((s) => s.part.accounts).filter((a) => same(a.role, role) && a.username && a.username !== DASH && !/^unknown$/i.test(a.username)); return { id: 'A' + (i + 1), role, username: hits.length ? hits[0].username : 'unknown', note: hits.length ? hits[0].note || DASH : DASH, conflict: uniq(hits.map((h) => h.username)).length > 1 ? uniq(hits.map((h) => h.username)) : null }; });
export const featureName = (row) => row.id.toLowerCase() + '-' + slug(row.name);
export function buildDoc(j, { date = new Date().toISOString().slice(0, 10), status = 'PENDING HUMAN REVIEW' } = {}) {
  const id = journeyTcId(j.id); const feature = featureName(j.row); const secs = j.steps.map((s) => s.sec); const parts = uniq(secs.map((s) => s.part)); const steps = secs.flatMap((s) => s.steps);
  const reqs = j.row.reqs.join(', '); const locale = parts[0].locale; const cand = j.human ? 'NO' : 'YES'; const tags = 'journey, ' + j.id; const title = j.id + ' ' + j.row.name; const pre = uniq(secs.filter((s) => s.step === 1 || !/\bstep\s+\d/i.test(s.precondition)).map((s) => s.precondition).filter((x) => x !== DASH)); const expected = secs[secs.length - 1].checkpoint.replace(/\.?$/, '.');
  const val = 'draft — not app-validated'; const data = parts.flatMap((p) => p.data).filter((d) => steps.some((x) => x.includes('[' + d.id + ']')));
  const tc = ['# Test Cases — ' + feature, '**Status:** ' + status, '**Journey:** ' + j.id + ' — ' + j.row.name, '**Built from:** ' + builtFrom(j) + ' — ' + parts.map((p) => path.basename(p.file)).join(', '), '**Scope:** One journey through ' + parts.map((p) => p.story).join(', ') + '. Built by skill 4 from Testing/Journeys/specs — change the steps there, not here.', '**Generated:** ' + date,
    '**Source version:** ' + parts.filter((p) => p.spec).map((p) => p.spec + (p.specHash ? ' — sha256 ' + p.specHash : ' — not versioned')).join(' ; '), '**Spec-folder copy:** ' + DASH, '**Review page language:** English — no review page (lite)', '**Entry case:** journey', '**Implementation status:** Cannot be validated — not yet checked live',
    '**Requirement IDs covered:** ' + reqs, '**Total test cases:** 1 (1/0/0; 0 with a language pass)', '**Run-stage mapping:** happy-path + edge-case → @positive · rejection/guard assertions → @negative', '**Patterns applied / skipped:** journey — one path over several specs; error guessing belongs to the test cases of each spec',
    '**MCP validation:** 0 validated / 0 enhanced / 0 inferred / 0 discrepancy / 0 not-implemented / 1 draft — not app-validated (optional: link-qc-5.1-validate-test-cases-live-in-app-lite)', '**App validation progress:** 0/1 TCs observed live (0%)', '**Smoke TCs:** 0', '**Automation candidates:** ' + (j.human ? 0 : 1) + ' of 1', '**Requirement coverage (weighted):** not computed (journey)', '**Manual-only scenarios:** ' + (j.human ? '1 (High 1 · Medium 0 · Low 0)' : '0 (High 0 · Medium 0 · Low 0)'), '**Tag convention:** ' + DASH, '',
    '## Summary', ...mdTable(['ID', 'Type', 'Locale', 'Requirement', 'Stage', 'Smoke', 'Automation Candidate', 'Data effect', 'Shared data', 'Tags', 'Validation', 'Description'], [{ ID: id, Type: 'happy-path', Locale: locale, Requirement: reqs, Stage: '@positive', Smoke: 'NO', 'Automation Candidate': cand, 'Data effect': 'creates', 'Shared data': DASH, Tags: tags, Validation: val, Description: title }]), '',
    '## Test Cases', '### ' + id + ' — ' + title, '- **Type:** happy-path', '- **Locale:** ' + locale, '- **Requirement:** ' + reqs, '- **Stage:** @positive', '- **Preconditions:**', ...(pre.length ? pre : ['The application is running.']).map((x, i) => '  ' + (i + 1) + '. ' + x), '- **Steps:**', ...steps.map((x, i) => '  ' + (i + 1) + '. ' + x),
    '- **Expected Result:** ' + expected, '- **Data Oracle:** ' + DASH, '- **Smoke:** NO', '- **Automation Candidate:** ' + cand, '- **Data effect:** creates', '- **Shared data:** ' + DASH, '- **Tags:** ' + tags, '- **Validation:** ' + val, '',
    '## Enhancement Log', '| TC-ID | Validation | What changed | Why | Run |', '|---|---|---|---|---|', '', '## Traceability Matrix', ...mdTable(['AC', 'REQ-ID', 'TC-IDs'], j.row.reqs.map((q) => ({ AC: q, 'REQ-ID': q, 'TC-IDs': id }))), '',
    '## Journey Steps', 'A failed step belongs to the story of its row.', '', ...mdTable(['Main step', 'Story', 'Role', 'Steps', 'Requirement IDs', 'Checkpoint'], j.steps.map((s) => ({ 'Main step': s.n + '. ' + s.text, Story: s.story, Role: s.role, Steps: s.tcSteps, 'Requirement IDs': s.reqs.join(', '), Checkpoint: s.sec.checkpoint }))), '',
    '## Manual-Only Scenarios', '| Category | TC-ID | Scenario | Why manual | Priority |', '|---|---|---|---|---|', ...(j.human ? ['| Human step | ' + id + ' | ' + title + ' | it holds a [HUMAN] step | High |'] : ['none — every TC is an automation candidate']), '', '## Potential Bugs', 'none — written only by skill 5.1', '', '## Open Questions', 'none', ''].join('\n');
  const acc = roleAccounts(j); const base = (parts.find((p) => p.baseUrl !== DASH) || { baseUrl: 'unknown' }).baseUrl; const known = acc.filter((a) => a.username !== 'unknown').length;
  const td = ['# Test Data — ' + feature, '**Story:** ' + j.id + ' · **TC document:** TEST-CASES-' + feature + '.md (' + date + ') · **Environment:** not checked', '**Data items:** ' + data.length + ' — ready 0 · missing 0 · impossible 0 · unknown ' + data.length, '**Accounts needed:** ' + acc.length + ' accounts — ' + known + ' confirmed · ' + (acc.length - known) + ' unknown', '**Environment rows:** 1 — ' + (base === 'unknown' ? '0 ready · 1 unknown' : '1 ready · 0 unknown'), '',
    '## 0. Environment', ...mdTable(['ID', 'What', 'Value', 'Status'], [{ ID: 'E1', What: 'Application base URL', Value: base, Status: base === 'unknown' ? 'UNKNOWN' : 'READY' }]), '', '## 1. Accounts', ...mdTable(['ID', 'Role', 'Username', 'Status', 'Used by TCs', 'Note'], acc.map((a) => ({ ID: a.id, Role: a.role, Username: a.username, Status: a.username === 'unknown' ? 'UNKNOWN' : 'READY', 'Used by TCs': id, Note: a.note }))), '',
    '## 2. Test data at a glance', ...mdTable(['#', 'Data item (plain name)', 'Must look like', 'Used by TCs', 'Status', 'Best way to get it'], data.map((d) => ({ '#': d.id, 'Data item (plain name)': d.name, 'Must look like': d.look, 'Used by TCs': id, Status: 'UNKNOWN', 'Best way to get it': d.way }))), ''].join('\n');
  return { feature, tcId: id, tc, data: td, accounts: acc };
}
const folderOf = (j, tcRoot) => { const pre = 'JOURNEY-' + j.id + '-'; const old = kids(tcRoot).find((e) => e.isDirectory() && e.name.startsWith(pre)); return path.join(tcRoot, old ? old.name : pre + slug(j.row.name)); };
/** The document on disk against the parts: none · same · different (needs a new approval). */
export function docState(j, tcRoot) {
  const dir = folderOf(j, tcRoot); const f = kids(dir).map((e) => e.name).find((n) => /^TEST-CASES-.*\.md$/.test(n)); const file = path.join(dir, f || 'TEST-CASES-' + featureName(j.row) + '.md');
  if (!f) return { dir, file, exists: false, approved: false, current: false }; const h = headKeys(readText(file));
  return { dir, file, exists: true, approved: /^APPROVED\b/.test(h.Status || ''), current: j.state === 'complete' && (h['Built from'] || '').startsWith(builtFrom(j)) };
}

// ---------------------------------------------------------------------------------------------------------- readiness
/** Last real result per test case of one story: this run first, then its ledger, then its report folder (tested by hand). */
function storyResults(part, root, live) {
  const at = (p) => (p && p !== DASH ? path.resolve(root, p.replace(/`/g, '')) : null); const tcFile = at(part.tcDoc); if (!tcFile || !exists(tcFile)) return { doc: null, results: new Map(), from: 'no test-case document' };
  const doc = rc.parseTcDoc(readText(tcFile)); const results = new Map(); let from = []; const feature = rc.featureOf(tcFile);
  const rep = at(part.reports); if (rep && exists(path.join(rep, 'TEST-RUN-REPORT-' + feature + '.md'))) { const five = /^## Run \d+/m.test(readText(path.join(rep, 'TEST-RUN-REPORT-' + feature + '.md'))); const g = five ? rc.readGroup52(rep, feature, root) : rc.readGroup13(rep, feature); for (const [id, r] of g.results) if (!/^(NOT_RUN|SKIP)/.test(r.status)) results.set(id, r.status); if (g.results.size) from.push('report'); }
  const led = at(part.ledger); if (led && exists(led)) { for (const [id, r] of rc.parseLedger(readText(led))) if (r.result && r.result !== DASH) results.set(id, r.result); from.push('ledger'); }
  const now = live.find((l) => path.resolve(root, l.tc) === tcFile); let planned = new Set(); const left = new Set();
  if (now) { if (now.rows) { for (const r of now.rows) if (r.executed) results.set(r.id, r.status); from.push('this run'); } if (now.planned) planned = now.planned; for (const id of now.left || []) left.add(id); }
  return { doc, results, planned, left, from: from.join(' + ') || 'never executed' };
}
export function readiness(j, { root = '.', live = [], envClass = null } = {}) {
  const blockers = []; const warnings = []; const needs = []; const waits = []; const cache = new Map();
  if (/clarification/i.test(j.row.status)) blockers.push({ code: 'needs-clarification', message: 'the strategy row needs clarification' + (j.row.question ? ' (' + j.row.question + ')' : '') });
  for (const r of j.reqs) if (r.state !== 'written') blockers.push({ code: 'spec-missing', message: r.id + ': ' + r.state + (r.ambiguous ? ' (found in ' + r.specs.length + ' specs)' : '') });
  for (const s of j.steps) { if (s.state === 'missing') blockers.push({ code: 'step-missing', message: 'step ' + s.n + ' "' + s.text + '": ' + s.why }); if (s.state === 'needs update') blockers.push({ code: 'needs-update', message: 'step ' + s.n + ' (' + s.story + '): ' + s.why }); }
  for (const p of j.problems) blockers.push(p);
  for (const p of uniq(j.secs.map((s) => s.part))) { if (/^no\b/.test(p.implemented)) blockers.push({ code: 'not-implemented', message: p.story + ' is not implemented' }); else if (/^part/.test(p.implemented)) warnings.push(p.story + ' is only partly implemented'); }
  for (const s of j.secs) {
    if (!cache.has(s.part)) cache.set(s.part, storyResults(s.part, root, live)); const r = cache.get(s.part); const who = s.part.story;
    if (!r.doc) { blockers.push({ code: 'not-tested', message: who + ': not tested yet (' + r.from + ')' }); continue; }
    for (const q of s.reqs) {
      const tcs = r.doc.tcs.filter((t) => listOf(t.requirement).includes(q)); const good = tcs.filter((t) => t.runStage !== 'negative' && !/^@?negative/.test(t.stage)); const passed = good.filter((t) => r.results.get(t.id) === 'PASS'); const bad = good.filter((t) => r.results.has(t.id) && r.results.get(t.id) !== 'PASS'); const open = good.filter((t) => r.planned && r.planned.has(t.id));
      const stuck = bad.filter((t) => !open.includes(t));
      if (stuck.length) blockers.push({ code: 'positive-case-not-passed', message: who + ' ' + q + ': waits for ' + stuck.map((t) => t.id + ' (' + r.results.get(t.id) + ')').join(', ') });
      else if (open.length) waits.push(...open.map((t) => who + ' ' + t.id)); else if (!passed.length && good.some((t) => r.left && r.left.has(t.id))) warnings.push(who + ' ' + q + ': only a developer test covers it, no run');
      else if (!passed.length) blockers.push({ code: 'not-tested', message: who + ' ' + q + ': not tested yet (' + (good.length ? good.map((t) => t.id).join(', ') + ' never passed' : 'no positive test case') + ')' });
      const other = tcs.filter((t) => !good.includes(t) && /^(FAIL|INCOMPLETE)/.test(r.results.get(t.id) || '')); if (other.length) warnings.push(who + ' ' + q + ': ' + other.map((t) => t.id + ' ' + r.results.get(t.id)).join(', '));
    }
  }
  if (j.state === 'complete') { for (const a of roleAccounts(j)) { if (a.username === 'unknown') needs.push('the username of ' + a.role + ' [' + a.id + ']'); if (a.conflict) needs.push('which account is ' + a.role + ': ' + a.conflict.join(' or ')); } if (!j.secs.some((s) => s.part.baseUrl !== DASH)) needs.push('the base URL [E1]'); }
  if (envClass && !/^(test|staging)$/.test(envClass)) blockers.push({ code: 'environment', message: 'a journey creates data — not on ' + envClass });
  const u = (a) => uniq(a.map((x) => JSON.stringify(x))).map((x) => JSON.parse(x)); return { ready: blockers.length ? 'no' : waits.length ? 'after this run' : 'yes', blockers: u(blockers), waitsFor: uniq(waits), warnings: uniq(warnings), needs: uniq(needs) };
}

// ----------------------------------------------------------------------------------------------- the map and the summary
export function writeMap({ source, journeys, parts, iterations, specs, noJourney }) {
  const itOf = (s) => iterations.filter((i) => i.stories.includes(s)).map((i) => i.name).join(', ') || DASH;
  return ['# Journey Map', '', 'Built by skill 4 from the strategy and `specs/` — never edit it; `--journeys map` builds it again. Not in git.', '', '**Journey list:** ' + source, '', '## Specs', '',
    ...mdTable(['Story', 'Spec', 'Version', 'Iteration', 'Implemented', 'In journeys'], parts.map((p) => ({ Story: p.title, Spec: p.spec || DASH, Version: p.specHash || 'not versioned', Iteration: itOf(p.story), Implemented: p.implemented, 'In journeys': uniq(p.sections.map((s) => s.journey)).join(', ') || DASH }))), '', '## Journeys', '',
    ...mdTable(['ID', 'Name', 'Priority', 'Steps written', 'Requirements covered', 'State', 'Ready', 'Last result', 'TC document'], journeys.map((j) => ({ ID: j.id, Name: j.name, Priority: j.row.priority, 'Steps written': j.steps.filter((s) => s.state === 'written').length + ' of ' + j.steps.length, 'Requirements covered': j.reqs.filter((r) => r.state === 'written').length + ' of ' + j.reqs.length, State: j.state, Ready: j.readiness.ready, 'Last result': j.last, 'TC document': j.doc.exists ? posix(j.doc.rel) : DASH }))), '',
    ...journeys.flatMap((j) => ['### ' + j.id + ' — ' + j.name, '', ...mdTable(['Step', 'Story', 'Requirement IDs', 'Role', 'Action and checkpoint', 'TC steps', 'State'], j.steps.map((s) => ({ Step: String(s.n), Story: s.story || 'expected', 'Requirement IDs': s.reqs.join(', ') || DASH, Role: s.role, 'Action and checkpoint': s.text, 'TC steps': s.tcSteps, State: s.state + (s.why ? ' — ' + s.why : '') }))), ...(j.reqs.some((r) => r.state !== 'written') ? ['', ...j.reqs.filter((r) => r.state !== 'written').map((r) => '- ' + r.id + ': ' + r.state)] : []), ...(j.readiness.blockers.length ? ['', 'Not ready: ' + j.readiness.blockers.map((b) => b.message).join(' · ')] : []), '']),
    '## Not covered', '', ...(noJourney.length ? noJourney.map((s) => '- ' + s + ' — holds no requirement ID of any journey') : ['- none' + (specs.length ? '' : ' — no spec files were given to compare')]), ''].join('\n');
}
export function writeSummary({ title, journeys, noJourney, date }) {
  const ran = journeys.filter((j) => j.last !== DASH); const pass = ran.filter((j) => j.last.startsWith('PASS')); const bad = ran.filter((j) => !j.last.startsWith('PASS')); const not = journeys.filter((j) => j.last === DASH);
  const why = [...bad.map((j) => j.id + ' is ' + j.last), ...not.map((j) => j.id + ' was not run (' + (j.state === 'growing' || j.state === 'needs update' ? j.state : (j.readiness.blockers[0] || { message: 'not confirmed' }).message) + ')'), ...journeys.filter((j) => j.last.startsWith('PASS') && j.state === 'needs update').map((j) => j.id + ' passed, but on an older version')];
  return ['# Journey Summary — ' + title, '**Date:** ' + date, '**Journeys:** ' + pass.length + ' passed · ' + bad.length + ' not passed · ' + not.length + ' not run of ' + journeys.length, '**Overall:** ' + (journeys.length && !why.length ? 'ready — every journey passed' : 'not ready — ' + (why.join('; ') || 'there is no journey')), '', 'Information for the tester and the QC lead — not a release decision.', '', '## Journeys', '',
    ...mdTable(['ID', 'Name', 'Priority', 'State', 'Last result', 'Open bugs'], journeys.map((j) => ({ ID: j.id, Name: j.name, Priority: j.row.priority, State: j.state, 'Last result': j.last, 'Open bugs': j.bugs.map((b) => b.id + ' (' + b.story + ')').join(', ') || DASH }))), '', '## Bugs per story', '',
    ...mdTable(['Story', 'Journey', 'Bug', 'Failed step', 'Title'], journeys.flatMap((j) => j.bugs.map((b) => ({ Story: b.story, Journey: j.id, Bug: b.id, 'Failed step': b.step || DASH, Title: b.title })))), '', '## Specs in no journey', '', ...(noJourney.length ? noJourney.map((s) => '- ' + s) : ['- none']), ''].join('\n');
}
/** Cases of a story's own document that already walk (a part of) the journey: they name it, or span it with another spec. */
export function existingCases(row, doc, ownReqs) {
  return doc.tcs.flatMap((t) => { const mine = listOf(t.requirement).filter((q) => row.reqs.includes(q)); const names = (doc.blocks.get(t.id) || '').match(/E2E-\d+/g) || []; if (names.includes(row.id)) return [{ tc: t.id, why: 'names ' + row.id }]; return mine.length > 1 && mine.some((q) => !ownReqs.includes(q)) ? [{ tc: t.id, why: 'covers ' + mine.join(', ') }] : []; });
}
function openBugs(j, reports, feature) {
  const f = path.join(reports, 'BUG-REPORT-' + feature + '.md'); if (!exists(f)) return [];
  return rc.parseBugs(readText(f)).filter((b) => !/^resolved/i.test(String(b.fields.Status || ''))).map((b) => { const all = b.text || Object.values(b.fields).join('\n'); const m = /\bfail(?:ed|s|ure)?\s+(?:at|in|on)\s+step\s+(\d+)/i.exec(all) || /\bstep\s+(\d+)/i.exec(String(b.fields.Actual || '')); const n = m ? Number(m[1]) : null; const q = listOf(b.fields.Requirement); const own = j.steps.filter((x) => q.length && x.reqs.some((r) => q.includes(r)));
    const s = (n ? j.steps.find((x) => x.sec && n >= x.from && n <= x.to) : null) || (own.length === 1 ? own[0] : null); return { id: b.id, title: b.title, step: n ? String(n) : null, story: s ? s.story : 'story not known' }; });
}
/** Files under Testing/Journeys that the last fetched main branch has newer. Never fetches, never pulls. */
export function newerOnMain(root, dir) {
  for (const ref of ['origin/HEAD', 'origin/main', 'origin/master']) { try { return uniq(execFileSync('git', ['-C', root, 'log', '--name-only', '--format=', 'HEAD..' + ref, '--', dir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((s) => s.trim()).filter(Boolean)); } catch { /* the next ref */ } }
  return null;
}

// ------------------------------------------------------------------------------------------------------------ the command
export function runJourneys(o) {
  const root = path.resolve(o.root || '.'); const at = (p, d) => path.resolve(root, p || d); const dir = at(o.dir, DEFAULTS.dir); const tcRoot = at(o.tcRoot, DEFAULTS.tcRoot); const execRoot = at(o.execRoot, DEFAULTS.execRoot); const auto = at(o.automationRoot, DEFAULTS.automationRoot); const reportsRoot = at(o.reportsRoot, path.join(o.automationRoot || DEFAULTS.automationRoot, 'reports')); const rel = (p) => posix(path.relative(root, p));
  const problems = []; const files = []; const strategyText = o.strategy && exists(at(o.strategy)) ? readText(at(o.strategy)) : null; let rows = strategyText ? parseJourneyRows(strategyText) : []; let source = 'strategy section 6 (' + rel(at(o.strategy || '.')) + ')'; const defs = path.join(dir, 'definitions.md');
  if (!rows.length) { if (exists(defs)) { rows = parseJourneyRows(readText(defs)); source = 'the confirmed list in ' + rel(defs) + ' — the strategy has no section 6 rows'; } else source = 'none — the strategy has no section 6 rows and no list was confirmed'; }
  const dup = rows.map((r) => r.id).filter((id, i, a) => a.indexOf(id) !== i); if (dup.length) problems.push({ code: 'journey-id-twice', message: uniq(dup).join(', ') + ' has two rows' });
  const parts = loadParts(dir); const iterations = loadIterations(dir); const specs = (o.specs || []).flatMap((p) => { const f = at(p); return exists(f) ? [f] : walk(f, /\.md$/i); }).filter((f) => !/[\\/]test-cases[\\/]/i.test(f)).map((f) => ({ path: rel(f), text: readText(f) }));
  const e2e = strategyText ? parseE2eColumn(strategyText) : new Map(); const tests = walk(auto, /\.(ts|js|mjs|cjs)$/).map((f) => readText(f)).join('\n');
  const journeys = rows.map((row) => {
    const j = evalJourney(row, parts, { root, specs }); const doc = docState(j, tcRoot); doc.rel = rel(doc.file); const id = journeyTcId(j.id); const feature = path.basename(doc.file).replace(/^TEST-CASES-/, '').replace(/\.md$/, ''); const leaf = path.basename(doc.dir);
    const led = path.join(execRoot, leaf, 'TC-LEDGER-' + feature + '.md'); const l = exists(led) ? rc.parseLedger(readText(led)).get(id) : null; const automated = tests.includes('[' + id + ']'); const reports = path.join(reportsRoot, leaf);
    const newVersion = j.state === 'complete' && doc.exists && !doc.current; const state = j.state !== 'complete' ? j.state : doc.exists && doc.current && doc.approved ? (automated ? 'automated' : 'approved') : 'complete';
    const r = readiness(j, { root, live: o.live || [], envClass: o.envClass }); return { ...j, state, doc, feature, leaf, tcId: id, automated, newVersion, readiness: r, last: l ? l.result + ' (' + l.run + ')' : DASH, ledger: rel(led), reports: rel(reports), bugs: openBugs(j, reports, feature) };
  });
  const noJourney = specs.filter((s) => !rows.some((r) => r.reqs.some((q) => holdsId(s.text, q)))).map((s) => s.path);
  // which journeys the current spec belongs to, and which one it completes
  let current = null;
  if (o.spec) {
    const text = readText(at(o.spec)); const story = o.story || null; const tcFile = o.tc || (parts.find((p) => p.story === story) || {}).tcDoc; const own = tcFile && exists(at(tcFile)) ? rc.parseTcDoc(readText(at(tcFile))) : null;
    current = { spec: rel(at(o.spec)), specHash: sha256(fs.readFileSync(at(o.spec))).slice(0, 12), story, journeys: journeys.flatMap((j) => {
      const mine = j.row.reqs.filter((q) => holdsId(text, q)); const by51 = mine.some((q) => (e2e.get(q) || []).includes(j.id)); const wrote = story && j.stories.includes(story); if (!mine.length && !wrote) return [];
      const others = j.reqs.filter((r) => r.state !== 'written' && !mine.includes(r.id)); const openSteps = j.steps.filter((s) => s.state !== 'written');
      return [{ id: j.id, name: j.name, requirementIds: mine, in51: by51, existingCases: own ? existingCases(j.row, own, mine) : [], alsoIn: uniq(mine.filter((q) => !j.reqs.find((r) => r.id === q && r.state === 'written')).flatMap((q) => specs.filter((s) => s.path !== rel(at(o.spec)) && holdsId(s.text, q)).map((s) => q + ' in ' + s.path))), openSteps: openSteps.map((s) => ({ step: s.n, text: s.text, state: s.state, why: s.why })), waitsForOtherSpecs: others.map((r) => r.id + ': ' + r.state), lastSpec: others.length === 0 }];
    }) };
  }
  let picked = journeys; const itStories = o.stories || (iterations.find((i) => i.name === o.iteration) || {}).stories || null;
  if (o.scope === 'iteration') picked = itStories ? journeys.filter((j) => j.stories.some((s) => itStories.includes(s))) : []; if (o.only) picked = journeys.filter((j) => o.only.includes(j.id));
  const offer = picked.filter((j) => ['complete', 'approved', 'automated'].includes(j.state) && j.readiness.ready !== 'no' && (o.scope === 'project' || o.scope === 'iteration' || o.only || j.last === DASH || !j.last.startsWith('PASS') || j.newVersion || (current && current.journeys.some((c) => c.id === j.id)))).map((j) => ({ id: j.id, name: j.name, why: j.newVersion && j.doc.approved ? 'a new version' : j.last === DASH ? 'complete and never run' : !j.last.startsWith('PASS') ? 'last result ' + j.last : o.scope ? o.scope + ' run' : 'this spec belongs to it — regression', ready: j.readiness.ready, needsApproval: !(j.doc.approved && j.doc.current) }));

  // the test-case documents: only of complete journeys; an approved one is never overwritten
  const built = [];
  if (!o.promote && !o.back) for (const j of picked.filter((x) => x.state === 'complete')) {
    if (j.doc.exists && j.doc.current) { built.push({ id: j.id, file: j.doc.rel, unchanged: true }); continue; }
    const b = buildDoc(j, { date: o.date }); const toDraft = j.doc.exists && j.doc.approved; if (toDraft && !o.draft) { built.push({ id: j.id, blocked: 'an approved journey is never overwritten — give --draft {run folder}' }); if (o.write) problems.push({ code: 'approved-journey-not-overwritten', message: j.id + ': its approved document stays; the new version needs --draft {run folder} and your approval' }); continue; }
    const base = toDraft ? path.join(at(o.draft), j.leaf) : j.doc.dir; files.push({ path: path.join(base, path.basename(j.doc.file)), content: b.tc }, { path: path.join(base, path.basename(j.doc.file).replace(/^TEST-CASES-/, 'TEST-DATA-')), content: b.data }); built.push({ id: j.id, file: rel(path.join(base, path.basename(j.doc.file))), draft: toDraft, steps: j.steps.at(-1).to });
  }
  // after the tester's yes: the (new) document becomes the approved one
  for (const id of o.promote || []) {
    const j = journeys.find((x) => x.id === id); if (!j || !['complete', 'approved', 'automated'].includes(j.state)) { problems.push({ code: 'journey-not-complete', message: id + ' cannot be approved: ' + (j ? j.state : 'it is not in the journey list') }); continue; }
    if (j.doc.exists && j.doc.current && j.doc.approved) continue; const b = buildDoc(j, { date: o.date, status: 'APPROVED' }); files.push({ path: j.doc.file, content: b.tc }, { path: path.join(j.doc.dir, path.basename(j.doc.file).replace(/^TEST-CASES-/, 'TEST-DATA-')), content: b.data }); built.push({ id, file: j.doc.rel, approved: true });
  }
  // 5.1's wording fixes go back into the spec files, so a later build keeps them
  let back = null;
  if (o.back) {
    const slice = rc.parseTcDoc(readText(at(o.back))); const j = journeys.find((x) => slice.byId.has(x.tcId)); if (!j) throw fail('not-a-journey-document', 'the document holds no journey test case');
    const block = slice.blocks.get(j.tcId); const lines = block.split('\n'); const s0 = lines.findIndex((l) => l.startsWith('- **Steps:**')); const texts = []; for (let i = s0 + 1; i < lines.length && /^\s+\d+\.\s/.test(lines[i]); i++) texts.push(lines[i].replace(/^\s+\d+\.\s/, '')); const mine = j.steps.flatMap((s) => (s.sec ? s.sec.steps.map((text) => ({ s, text })) : []));
    if (texts.length !== mine.length) problems.push({ code: 'step-count-differs', message: j.id + ': the validated copy has ' + texts.length + ' steps, the spec files ' + mine.length + ' — carry the change into the spec file by hand' });
    else {
      const changed = texts.map((t, i) => ({ i, from: mine[i].text, to: t, sec: mine[i].s.sec })).filter((c) => c.from !== c.to); const texts2 = new Map();
      for (const c of changed) { const f = c.sec.part.file; const src = texts2.get(f) ?? readText(f); const a = src.indexOf(c.sec.raw.split('\n')[0]); const e = src.indexOf('\n## ', a + 3); const seg = src.slice(a, e < 0 ? undefined : e); const k = seg.split('\n'); const at2 = k.findIndex((l) => /^\s*\d+\.\s/.test(l) && l.replace(/^\s*\d+\.\s/, '') === c.from); k[at2] = k[at2].replace(c.from, () => c.to); texts2.set(f, src.slice(0, a) + k.join('\n') + (e < 0 ? '' : src.slice(e))); }
      const parts2 = parts.map((p) => (texts2.has(p.file) ? parsePart(texts2.get(p.file), p.file) : p)); const j2 = evalJourney(j.row, parts2, { root, specs }); const oldStatus = j.doc.exists ? headKeys(readText(j.doc.file)).Status : 'PENDING HUMAN REVIEW'; const b = buildDoc(j2, { date: o.date, status: oldStatus }); const nd = rc.parseTcDoc(b.tc);
      const tc = b.tc.replace(nd.blocks.get(j.tcId), () => block.trimEnd() + '\n\n').replace(nd.rows.get(j.tcId).line, () => slice.rows.get(j.tcId).line); for (const [f, t] of texts2) files.push({ path: f, content: t }); files.push({ path: j.doc.file, content: tc }); back = { journey: j.id, changed: changed.map((c) => ({ step: c.i + 1, story: c.sec.part.story, from: c.from, to: c.to })) };
    }
  }
  const tested = parts.filter((p) => !iterations.some((i) => i.stories.includes(p.story))).map((p) => p.story);
  if (o.iteration && o.stories) { const unknown = o.stories.filter((s) => !parts.some((p) => p.story === s)); if (unknown.length) problems.push({ code: 'unknown-story', message: unknown.join(', ') + ' has no file under ' + rel(path.join(dir, 'specs')) }); else { const f = path.join(dir, 'iterations', o.iteration + '.md'); files.push({ path: f, content: ['# Iteration — ' + o.iteration, '', 'Confirmed by the tester in the plan.', '', ...mdTable(['Story', 'Spec'], o.stories.map((s) => ({ Story: s, Spec: parts.find((p) => p.story === s).spec || DASH }))), ''].join('\n') }); iterations.push({ name: o.iteration, stories: o.stories }); } }
  // the map shows the state after the files above are written
  const mapPath = path.join(dir, 'JOURNEY-MAP.md'); const shown = journeys.map((j) => { const b = built.find((x) => x.id === j.id); return b && b.file && !b.draft ? { ...j, state: b.approved ? (j.automated ? 'automated' : 'approved') : j.state, doc: { ...j.doc, exists: true } } : j; });
  if (rows.length) files.push({ path: mapPath, content: writeMap({ source, journeys: shown, parts, iterations, specs, noJourney }) });
  const ign = path.join(root, '.gitignore'); const line = rel(mapPath); const has = exists(ign) && readText(ign).split('\n').some((l) => l.trim().replace(/^\//, '') === line); if (o.gitignore && !has) files.push({ path: ign, content: (exists(ign) ? readText(ign).replace(/\n*$/, '\n') : '') + line + '\n' });
  if (o.summary) files.push({ path: at(o.summary), content: writeSummary({ title: o.iteration || o.scope || 'project', journeys: picked, noJourney, date: o.date || new Date().toISOString().slice(0, 10) }) });
  const pub = (j) => ({ id: j.id, name: j.name, priority: j.row.priority, roles: j.row.roles.map((r, i) => 'A' + (i + 1) + ' ' + r), state: j.state, newVersion: j.newVersion, automated: j.automated, human: j.human, stories: j.stories, steps: j.steps.map((s) => ({ n: s.n, text: s.text, state: s.state, story: s.story, tcSteps: s.tcSteps, why: s.why || undefined })), requirements: j.reqs.map((r) => ({ id: r.id, state: r.state, by: r.by, specs: r.specs })), readiness: j.readiness, last: j.last, tcId: j.tcId, tcDocument: j.doc.rel, ledger: j.ledger, reports: j.reports, bugs: j.bugs });
  return { ok: problems.length === 0, problems, source, counts: { journeys: journeys.length, complete: journeys.filter((j) => !['growing', 'needs update'].includes(j.state)).length, growing: journeys.filter((j) => j.state === 'growing').length, needsUpdate: journeys.filter((j) => j.state === 'needs update').length }, journeys: picked.map(pub), current, offer, iteration: { known: iterations.map((i) => i.name), proposed: tested, chosen: itStories }, noJourney, built, back, newerOnMain: newerOnMain(root, rel(dir)), gitignore: { line, present: has }, files };
}
