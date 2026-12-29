// link-qc-4 — strategy.mjs: the QC strategy and the run plan, both ways. Loaded by run-control.mjs (`strategy`, `check
// --strategy`, `tasks`). It finds every row of the detailed testing plan that belongs to this spec, checks that the run
// plan answers each one, and applies the updates the tester approved with the plan. Skill 1 owns the files: only approved
// cells and new rows change; columns, IDs, other rows and the strategy's status stay as they are.
import { DASH, cellOf, headKeys, highest, lf, section, tables, uniq } from './run-control.mjs';
import { setCell } from './additional.mjs';

const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const listOf = (v) => String(v ?? '').split(/\s*[,;]\s*/).map((x) => x.replace(/`/g, '').trim()).filter((x) => x && x !== DASH);
const ids = (v) => String(v ?? '').match(/\b(?:TR|TA|E2E|OPT|RS|TD|RR)-\d+\b/g) || [];
const same = (a, b) => { const n = (v) => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return s === '-' || s === '' ? DASH : s; }; return n(a) === n(b); };
const holds = (text, id) => new RegExp('(^|[^A-Za-z0-9_-])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9_-])').test(text);
const retired = (r) => /\|\s*Retired\b/i.test(r.line);

/** Every table with the number of the section it stands in ("5.1"). Row indexes are line numbers of the whole text. */
function numbered(text) {
  const lines = lf(text).split('\n'); const at = []; let cur = ''; lines.forEach((l, i) => { const m = /^#{2,4} (\d+(?:\.\d+)*)\.?\s/.exec(l); if (m) cur = m[1]; at[i] = cur; });
  return tables(text).map((t) => ({ ...t, sec: at[t.start] }));
}
const rowsIn = (all, sec) => all.filter((t) => t.sec === sec || (sec === '3' && t.sec.startsWith('3.'))).flatMap((t) => t.rows.map((r) => ({ ...r, table: t })));

/** The strategy rows of this spec: requirement IDs → TR → TA / E2E → data, reductions, run sheet, gaps. */
export function linkedRows({ text, docs, specText = null, companion = null }) {
  const all = numbered(text); const trace = rowsIn(all, '5.1'); const known = uniq(trace.flatMap((r) => listOf(r.get(/^Requirement IDs?$/i))));
  const story = Object.values(docs).filter((d) => !d.head.Journey); const used = uniq(story.flatMap((d) => d.tcs.flatMap((t) => listOf(t.requirement)))); const reqs = uniq([...used, ...(specText ? known.filter((q) => holds(specText, q)) : [])]);
  const hitReq = (cell) => listOf(cell).some((q) => reqs.includes(q)); const mine = trace.filter((r) => hitReq(r.get(/^Requirement IDs?$/i)));
  const link = new Set(mine.flatMap((r) => [...ids(r.get('TR')), ...ids(r.get('TA')), ...ids(r.get('E2E'))])); const out = []; const skipped = [];
  const push = (key, section, asks, r, extra = {}) => { if (retired(r)) skipped.push({ key, why: 'retired' }); else out.push({ key, section, asks: String(asks).replace(/\s+/g, ' ').trim(), priority: r.get('Priority') || null, ...extra }); };
  for (const r of rowsIn(all, '1')) if (link.has(r.get('ID')) || hitReq(r.get(/^Requirement IDs?$/i))) { link.add(r.get('ID')); if (/not applicable/i.test(r.get('Applicability'))) skipped.push({ key: r.get('ID'), why: 'Not Applicable' }); else push(r.get('ID'), '1', r.get('Testing Type') + ': ' + r.get('Expected Coverage'), r); }
  for (const r of rowsIn(all, '3')) if (link.has(r.get('ID')) || hitReq(r.get(/^Requirement IDs?$/i))) { link.add(r.get('ID')); push(r.get('ID'), '3', [r.get('Test Level'), r.get('Testing Approach'), r.get(/^Tool/i)].filter((x) => x && x !== DASH).join(' · '), r, { owner: r.get('Owner') || null, status: r.get('Status') || null, environment: r.get('Environment') || null }); }
  for (const r of rowsIn(all, '6')) if (link.has(r.get('ID')) || hitReq(r.get(/^Requirement IDs?$/i))) { link.add(r.get('ID')); push(r.get('ID'), '6', 'journey: ' + r.get('Scenario'), r, { status: r.get('Status') || null }); }
  const names = (cell) => ids(cell).some((i) => link.has(i)) || reqs.some((q) => holds(cell, q));
  for (const r of rowsIn(all, '4.1')) if (names(r.get(/^Needed for/i))) push('4.1 ' + r.get('Role'), '4.1', 'account: ' + r.get('Role') + ' (' + (r.get('Status') || 'status not given') + ')', r, { owner: r.get('Owner') || null });
  for (const r of rowsIn(all, '4.2')) if (names(r.get(/^Linked/i))) push(r.get('ID'), '4.2', 'data: ' + r.get(/^Data item/i), r, { status: r.get('Status') || null });
  for (const r of rowsIn(all, '5.4')) if (names(r.line)) push('5.4 ' + r.cells[0], '5.4', 'customization impact: ' + r.get(/^Impact path/i), r);
  for (const r of rowsIn(all, '7')) if (names(r.get(/^Affected/i))) push(r.get('ID'), '7', 'effort: ' + r.get(/^Optimization/i), r);
  for (const r of rowsIn(all, '8.1')) if (names(r.get(/^Linked/i)) || reqs.some((q) => holds(r.get('Scope'), q))) push(r.get('Order'), '8.1', 'run ' + r.get('Skill') + ' on ' + r.get('Scope') + (listOf(r.get(/^Runs after/i)).length ? ', after ' + r.get(/^Runs after/i) : ''), r, { status: r.get('Ready') || null });
  for (const r of rowsIn(all, '10.1')) if (names(r.line)) push('10.1 ' + r.cells[0], '10.1', 'known gap: ' + r.get('Gap'), r);
  const context = [...rowsIn(all, '10.2'), ...rowsIn(all, '10.3')].filter((r) => names(r.line) && !retired(r)).map((r) => ({ section: r.table.sec, text: r.cells.filter((c) => c && c !== DASH).join(' · ') }));
  if (companion) for (const [n, name] of [[8, 'languages'], [9, 'browsers']]) { const body = section(companion, 2, new RegExp('^' + n + '\\. ')); const t = body == null ? '' : body.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((l) => l.trim() && !/^#/.test(l) && !/^\s*\|[\s:|-]+\|\s*$/.test(l)).join(' ').replace(/\s+/g, ' ').trim(); if (t && out.length) out.push({ key: 'Strategy ' + n, section: 'Strategy ' + n, asks: name + ': ' + t.slice(0, 300), priority: null }); }
  return { requirements: reqs, notInStrategy: used.filter((q) => !known.includes(q)), rows: out, skipped, context };
}

// ------------------------------------------------------------------------------------------------------- the updates
const NEW_ID = { 1: ['ID', 'TR'], 3: ['ID', 'TA'], '4.2': ['ID', 'TD'], 6: ['ID', 'E2E'], '8.1': ['Order', 'RS'] };
const SECTIONS = ['1', '2', '3', '4.1', '4.2', '5.1', '6', '8.1', '10.1'];
const HOME = { 2: 'section 1 (TR) or 6 (E2E)', 3: 'section 1 (its TR)', '5.1': 'section 1 (its TR)', '8.1': 'section 1 (its TR)' };
const frozen = (sec, h) => /^(ID|Order)$/i.test(h) || (sec === '2' && /^Item\b/i.test(h)) || (sec === '4.1' && /^Role$/i.test(h)) || (sec === '10.1' && /^Item$/i.test(h)) || (sec === '5.1' && /^Requirement IDs?$/i.test(h));
const secOf = (v) => String(v ?? '').replace(/^(plan|section)\s+/i, '').trim();
const isNew = (u) => /^new( row)?$/i.test(u.row.trim());
const DEFECT = /\bBUG-\d+|\bbugs?\b|\bdefects?\b|\bTC-\d+[a-z]?\s+(?:failed|passed|fails)|\b(?:failed|passed) (?:test|case|run)/i;
/** The row an update names, in the text as it stands now: its ID, or its first cell; in 5.1 also its TR or a requirement ID. */
function find(all, sec, key) {
  const k = String(key).trim(); const rows = rowsIn(all, sec);
  return rows.find((r) => same(r.cells[0], k)) || (sec === '5.1' ? rows.find((r) => ids(r.get('TR')).includes(k) || listOf(r.get(/^Requirement IDs?$/i)).includes(k)) : null) || null;
}
const colOf = (t, name) => { const n = String(name).trim().toLowerCase(); const k = t.header.findIndex((h) => h.toLowerCase() === n); return k >= 0 ? k : t.header.findIndex((h) => h.toLowerCase().startsWith(n)); };
const parseNew = (v) => String(v).split(/\s+;\s+/).map((p) => { const i = p.indexOf('='); return i < 0 ? [p.trim(), null] : [p.slice(0, i).trim(), p.slice(i + 1).trim()]; });

/** Checks one update against the text. Returns { problems, state: ready | already | refused, row, col }. */
function examine(all, u) {
  const problems = []; const P = (code, message) => problems.push({ code, message: u.id + ': ' + message, update: u.id }); const sec = secOf(u.section);
  if (!SECTIONS.includes(sec)) { P('strategy-update-section', 'section "' + u.section + '" is not updated from a run plan — recommend it to the QC lead (skill 1)'); return { problems, state: 'refused' }; }
  if (!u.why || u.why === DASH) P('strategy-update-no-evidence', 'no evidence is given'); else if (DEFECT.test(u.why)) P('strategy-update-evidence', 'a bug or a test result is never evidence in the strategy — name the code, the spec or the requirement');
  if (isNew(u)) {
    const t = all.find((x) => x.sec === sec || (sec === '3' && x.sec.startsWith('3.'))); if (!t) { P('strategy-update-no-table', 'section ' + sec + ' has no table'); return { problems, state: 'refused' }; }
    if (sec === '5.1') P('strategy-update-new-row', 'a new row is not added to the table 5.1: every requirement is already in exactly one row');
    const cells = parseNew(u.proposed); for (const [h, v] of cells) if (v == null || colOf(t, h) < 0) P('strategy-update-column', 'a new row is written "Column = value ; Column = value"; "' + h + '" is not a column of section ' + sec);
    if (NEW_ID[sec] && cells.some(([h]) => frozen(sec, h))) P('strategy-update-id', 'the ID of a new row is given by the script');
    const has = rowsIn(all, sec).some((r) => cells.length && cells.every(([h, v]) => v != null && colOf(r.table, h) >= 0 && same(r.cells[colOf(r.table, h)], v)));
    return { problems, state: problems.length ? 'refused' : has ? 'already' : 'ready', table: t, cells };
  }
  const row = find(all, sec, u.row); if (!row) { P('strategy-update-no-row', 'section ' + sec + ' has no row "' + u.row + '"'); return { problems, state: 'refused' }; }
  const col = colOf(row.table, u.column); if (col < 0) { P('strategy-update-column', 'section ' + sec + ' has no column "' + u.column + '"'); return { problems, state: 'refused' }; }
  const head = row.table.header[col]; if (frozen(sec, head)) P('strategy-update-id', '"' + head + '" is the key of the row and never changes');
  const now = row.cells[col] ?? ''; const already = same(now, u.proposed);
  if (/^Priority$/i.test(head)) {
    if (HOME[sec]) P('priority-home', 'a priority is changed in ' + HOME[sec] + '; the script carries it to the other sections');
    if (!PRIORITIES.includes(u.proposed)) P('strategy-update-priority', '"' + u.proposed + '" is not Critical, High, Medium or Low');
    const lowers = PRIORITIES.indexOf(u.proposed) > PRIORITIES.indexOf(now) && PRIORITIES.includes(now); const risk = find(all, '2', u.row);
    if (lowers && !already) { if (!/\blowers\b/i.test(u.why)) P('strategy-update-lowers', 'it lowers the priority ' + now + ' → ' + u.proposed + ' — say "lowers" in its reason, so the tester sees it');
      if (risk && /severe/i.test(risk.get('Consequence')) && ['Medium', 'Low'].includes(u.proposed)) P('protected-control', 'a row with a Severe consequence is never below High');
      if (risk && /release|block/i.test(risk.get('Override')) && u.proposed !== 'Critical') P('protected-control', 'a release-blocking row stays Critical'); }
  }
  if (!already && !same(now, u.now)) P('strategy-changed', 'section ' + sec + ', ' + u.row + ', ' + head + ' holds "' + (now || DASH) + '", not "' + u.now + '" — somebody changed it since the plan was written');
  return { problems, state: problems.length ? 'refused' : already ? 'already' : 'ready', row, col, sec };
}
export function appliedUpdates(text, plan) { const all = numbered(text); return { total: plan.updates.length, done: plan.updates.filter((u) => examine(all, u).state === 'already').length }; }

const RESULT = /^(followed|differs|not covered|not in this run)\b\s*(.*)$/i;
/** Is every strategy row of this spec answered in the plan, and can every proposed update be written? */
export function checkStrategy({ text, docs, plan, specText = null, companion = null }) {
  const problems = []; const P = (code, message, extra = {}) => problems.push({ code, message, ...extra }); const linked = linkedRows({ text, docs, specText, companion }); const count = {}; const seen = new Set();
  if (linked.rows.length && !plan.hasStrategyCheck) P('strategy-check-missing', 'the plan has no "Strategy check" section, and ' + linked.rows.length + ' strategy rows belong to this spec');
  for (const x of plan.strategyCheck) {
    const keys = linked.rows.filter((r) => (/^[A-Z0-9]+-\d+$/.test(r.key) ? holds(x.row, r.key) : x.row.toLowerCase().includes(r.key.toLowerCase()))).map((r) => r.key); for (const k of keys) seen.add(k);
    const m = RESULT.exec(x.result || ''); if (!m) { P('strategy-result', x.row + ': the result is "' + x.result + '" — use followed · differs · not covered · not in this run'); continue; }
    const kind = m[1].toLowerCase(); count[kind] = (count[kind] || 0) + (keys.length || 1); const rest = m[2].replace(/^[→:—\s-]+/, '');
    if (kind !== 'followed' && !rest) P('strategy-reason', x.row + ': "' + m[1] + '" needs its reason, or the update it leads to (U-n)');
    for (const u of rest.match(/\bU-\d+\b/g) || []) if (!plan.updates.some((y) => y.id === u)) P('strategy-update-unknown', x.row + ' names ' + u + ', which is not in "Proposed strategy updates"');
  }
  if (plan.hasStrategyCheck) { const miss = linked.rows.filter((r) => !seen.has(r.key)); if (miss.length) P('strategy-row-missing', 'strategy rows of this spec with no answer in "Strategy check": ' + miss.map((r) => r.key).join(', '), { rows: miss.map((r) => r.key) }); }
  const all = numbered(text); const updates = plan.updates.map((u) => { const e = examine(all, u); problems.push(...e.problems); return { id: u.id, state: e.state }; }); const twice = plan.updates.map((u) => u.id).filter((x, i, a) => a.indexOf(x) !== i); if (twice.length) P('strategy-update-twice', uniq(twice).join(', ') + ' is used for two updates');
  return { problems, updates, summary: { rows: linked.rows.length, results: count, updates: plan.updates.length, notInStrategy: linked.notInStrategy } };
}

/** Applies the approved updates one by one; one that no longer fits is refused and the others are written. */
export function applyUpdates({ text, plan, companion = null, run, date }) {
  const src = lf(text); let out = src; const results = []; const touched = []; const label = 'run plan ' + ((plan.head.Story || plan.head.Feature || '').split(' — ')[0] || 'of the story') + ' run ' + run;
  const edit = (sec, key, column, value) => { const r = find(numbered(out), sec, key); if (!r) return null; const c = colOf(r.table, column); if (c < 0 || same(r.cells[c], value)) return null; const L = out.split('\n'); L[r.index] = setCell(L[r.index], c, String(value).replace(/\\\|/g, '|')); out = L.join('\n'); touched.push(sec + ' ' + key + ' ' + r.table.header[c]); return r.cells[c]; };
  for (const u of plan.updates) {
    const e = examine(numbered(out), u); if (e.state !== 'ready') { results.push({ id: u.id, state: e.state, why: e.problems.map((p) => p.message).join(' · ') || null }); continue; }
    if (isNew(u)) {
      const sec = secOf(u.section); const [idCol, prefix] = NEW_ID[sec] || []; const id = prefix ? prefix + '-' + String(Math.max(0, ...(out.match(new RegExp('\\b' + prefix + '-\\d+', 'g')) || []).map((x) => Number(x.split('-').pop()))) + 1).padStart(3, '0') : null;
      const t = e.table; const cells = t.header.map(() => DASH); for (const [h, v] of e.cells) cells[colOf(t, h)] = v; if (id) cells[t.header.findIndex((h) => h === idCol)] = id;
      const own = t.header.findIndex((h) => /^Owner$/i.test(h)); const peers = own < 0 ? [] : t.rows.filter((r) => same(r.cells[own], cells[own])); const at = peers.length ? peers[peers.length - 1].index : t.end;
      const L = out.split('\n'); L.splice(at + 1, 0, '| ' + cells.map((c) => cellOf(String(c).replace(/\\\|/g, '|'))).join(' | ') + ' |'); out = L.join('\n'); touched.push(sec + ' new row ' + (id || cells[0])); results.push({ id: u.id, state: 'written', row: id || cells[0] }); continue;
    }
    const head = e.row.table.header[e.col]; edit(e.sec, u.row, head, u.proposed);
    if (/^Priority$/i.test(head)) carry(u, e.sec);
    results.push({ id: u.id, state: 'written' });
  }
  /** One priority, everywhere the plan shows it: 2 and 5.1, and what inherits it (TA in 3, RS in 8.1). */
  function carry(u, sec) {
    const all = () => numbered(out); const risk = find(all(), '2', u.row); edit('2', u.row, 'Priority', u.proposed);
    if (risk && colOf(risk.table, 'Justification') >= 0) { const c = risk.cells[colOf(risk.table, 'Justification')]; edit('2', u.row, 'Justification', (c && c !== DASH ? c.replace(/\s*$/, ' ') : '') + '(' + date + ', ' + label + ': ' + u.why + ')'); }
    if (sec !== '1') return; const prio = (id) => { const r = find(all(), '1', id); return r ? r.get('Priority') : null; };
    const rows = rowsIn(all(), '5.1').filter((r) => ids(r.get('TR')).includes(u.row)); for (const r of rows) { const p = highest(ids(r.get('TR')).map(prio).filter((x) => PRIORITIES.includes(x))); if (p) edit('5.1', r.cells[0], 'Priority', p); }
    const tas = uniq(rows.flatMap((r) => ids(r.get('TA')))); for (const ta of tas) { const trs = uniq(rowsIn(all(), '5.1').filter((r) => ids(r.get('TA')).includes(ta)).flatMap((r) => ids(r.get('TR')))); const p = highest(trs.map(prio).filter((x) => PRIORITIES.includes(x))); if (p) edit('3', ta, 'Priority', p); }
    for (const r of rowsIn(all(), '8.1').filter((x) => ids(x.get(/^Linked/i)).some((i) => tas.includes(i)))) { const p = highest(ids(r.get(/^Linked/i)).map((i) => { const y = find(all(), i.startsWith('E2E') ? '6' : '3', i); return y ? y.get('Priority') : null; }).filter((x) => PRIORITIES.includes(x))); if (p) edit('8.1', r.cells[0], 'Priority', p); }
  }
  const written = results.filter((r) => r.state === 'written'); const warnings = []; let comp = companion; let version = null;
  if (written.length) {
    const status = companion == null ? null : headKeys(companion).Status || null;
    if (!status) warnings.push({ code: 'strategy-status-unknown', message: 'test-strategy.md or its Status line was not found — no version row was added' });
    else if (!/^draft\b/i.test(status)) {
      const t = numbered(companion).find((x) => x.sec === '0' && x.header.some((h) => /^Version/i.test(h))); if (!t) warnings.push({ code: 'no-version-table', message: 'test-strategy.md has no Version History table — no version row was added' });
      else { const last = t.rows.length ? t.rows[t.rows.length - 1].cells[0] : '00.01'; const m = /^(.*?)(\d+)$/.exec(last) || [null, '00.', '01']; version = m[1] + String(Number(m[2]) + 1).padStart(m[2].length, '0'); const what = 'Detailed Testing Plan updated from ' + label + ', approved by the tester (' + written.map((r) => r.id).join(', ') + '): ' + uniq(touched).join('; ') + '. Status unchanged.'; const val = (h) => (/^Version/i.test(h) ? version : /^Date/i.test(h) ? date : /^Description/i.test(h) ? what : /^Modified/i.test(h) ? 'Skill 4 (run control)' : DASH); const L = lf(companion).split('\n'); L.splice(t.end + 1, 0, '| ' + t.header.map((h) => cellOf(val(h))).join(' | ') + ' |'); comp = L.join('\n'); }
    }
  }
  const refused = results.filter((r) => r.state === 'refused'); return { ok: refused.length === 0, problems: refused.map((r) => ({ code: 'strategy-update-refused', message: r.why, update: r.id })), warnings, results, changed: uniq(touched), version, text: out, companion: comp };
}
