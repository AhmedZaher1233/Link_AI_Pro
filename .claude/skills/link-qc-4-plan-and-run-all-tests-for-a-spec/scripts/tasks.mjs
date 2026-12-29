// link-qc-4 — tasks.mjs: the run plan as one ordered list of tasks, each with its skill. Loaded by run-control.mjs
// (`tasks`, `check`). The list is computed from the plan's own tables, so it can never disagree with them; `check` refuses
// a plan whose list is missing or old. With a run status the same list shows State and Result.
import path from 'node:path';
import { DASH, mdTable, readStatus, section, uniq } from './run-control.mjs';

const SKILL = { 13: '13 run-manual-tests', '5.2': '5.2 automate-and-run', '5.1>5.2': '5.1 validate-live, then 5.2 automate-and-run', lead: '4 (no worker)', 6: '6 audit-ui', 9: '9 check-spelling', 10: '10 audit-implementation' };
const TEXT = { 13: 'Run in the browser, step by step', '5.2': 'Automate and run', '5.1>5.2': 'Validate live, then automate and run', lead: 'Run the existing automated tests again' };
export const skillLabel = (s) => SKILL[String(s).trim()] || String(s).trim();
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

/** Groups in the order they can start: a group after the ones it waits for; of those that can start, smoke first. */
function ordered(groups, rank) {
  const out = []; const left = [...groups];
  while (left.length) { const ready = left.filter((g) => g.after.every((a) => !left.some((x) => x.name === a))); const from = ready.length ? ready : left; const g = [...from].sort((a, b) => rank(a) - rank(b))[0]; out.push(g); left.splice(left.indexOf(g), 1); }
  return out;
}

/** `docs`: { key: { path, doc } }. `status`: a parsed run status. `applied`: { done, total } of the strategy updates. */
export function buildTasks(plan, docs, { status = null, applied = null } = {}) {
  const tasks = []; const tcOf = (g) => g.tcs.map((id) => docs[g.doc] && docs[g.doc].doc.byId.get(id)).filter(Boolean);
  const add = (t) => { const n = tasks.length + 1; tasks.push({ n, tcs: DASH, after: [], state: null, result: DASH, ...t }); return n; };
  const st = status ? readStatus(status) : null; const started = !!st; const setup = [];
  if (plan.additional.length) {
    const main = docs.main || Object.values(docs)[0]; const ids = plan.additional.map((x) => x.id); const inFile = ids.filter((id) => main.doc.byId.has(id)).length;
    setup.push(add({ kind: 'add-tcs', task: 'Add ' + plural(ids.length, 'additional test case') + ' to ' + path.basename(main.path) + ' (status stays ' + (main.doc.head.Status || DASH) + ')', skill: '4 (designed by 3L)', tcs: ids.join(', '), state: started ? (inFile === ids.length ? 'done' : 'not done') : null, result: started ? inFile + ' of ' + ids.length + ' added' : DASH }));
  }
  if (plan.updates.length) setup.push(add({ kind: 'strategy', task: 'Update the detailed testing plan: ' + plural(plan.updates.length, 'change') + ' (' + plan.updates.map((u) => u.id).join(', ') + ')', skill: '4', after: setup.slice(-1), state: started ? (applied ? (applied.done === applied.total ? 'done' : 'partly done') : 'see the summary') : null, result: applied ? applied.done + ' of ' + applied.total + ' written' : DASH }));
  const before = setup.slice(-1); const make = plan.data.filter((d) => /^prepare/i.test(d.state)); let dataTask = null;
  if (make.length) dataTask = add({ kind: 'data', task: 'Prepare test data: ' + make.map((d) => (d.doc === 'main' ? '' : d.doc + ' ') + d.item + (d.way && d.way !== DASH ? ' — ' + d.way : '') + (d.records > 1 ? ' (' + d.records + ' records)' : '')).join('; '), skill: '4 (data worker)', after: before, state: started ? (status.head['Data preparation'] ? status.head['Data preparation'].split(':')[0].trim() : 'waiting') : null, result: started && status.head['Data preparation'] ? status.head['Data preparation'].split(':').slice(1).join(':').trim() || DASH : DASH });
  const isSmokeGate = (g) => ['lead', '13'].includes(g.skill) && tcOf(g).some((t) => t.smoke); const journey = (g) => docs[g.doc] && docs[g.doc].doc.head.Journey;
  const gateGroups = plan.groups.filter(isSmokeGate); const order = ordered(plan.groups, (g) => (isSmokeGate(g) ? (g.skill === 'lead' ? 0 : 1) : 2)); const at = new Map(); let gate = null;
  const usesData = (g) => make.some((d) => d.doc === g.doc && tcOf(g).some((t) => t.data.includes(d.item)));
  for (const g of order) {
    const tcs = tcOf(g); const smoke = tcs.filter((t) => t.smoke).length; const gated = gate != null && !isSmokeGate(g) && g.tcs.length > 0;
    let after = g.after.map((a) => at.get(a)).filter(Boolean); if (gated) after = [...after.filter((n) => !gateGroups.some((x) => at.get(x.name) === n)), gate];
    if (dataTask && usesData(g)) after.push(dataTask); if (!after.length) after = before;
    const s = st ? st.groups.find((x) => x.Group === g.name) : null; const rows = st ? status.tcs.filter((t) => t.Group === g.name) : []; const count = {}; for (const r of rows) if (r.Result !== DASH) count[r.Result] = (count[r.Result] || 0) + 1;
    const words = { PASS: 'passed', FAIL: 'failed', INCOMPLETE: 'incomplete', SKIP: 'skipped', NOT_RUN: 'not run', PARTIAL: 'partly run' };
    at.set(g.name, add({ kind: 'group', group: g.name, task: (journey(g) ? 'Journey ' + journey(g) + ': ' + (TEXT[g.skill] || '').toLowerCase() : TEXT[g.skill] && g.tcs.length ? TEXT[g.skill] : g.reason || g.name) + (smoke && isSmokeGate(g) ? (smoke === tcs.length ? ' — smoke' : ' — smoke first') : ''), skill: skillLabel(g.skill), tcs: g.tcs.length ? (g.doc === 'main' ? '' : g.doc + ': ') + g.tcs.join(', ') : DASH, after: uniq(after).sort((a, b) => a - b), state: s ? s.State : null, result: Object.entries(count).map(([k, n]) => n + ' ' + (words[/^PARTIAL/.test(k) ? 'PARTIAL' : k] || k)).join(', ') || DASH }));
    if (gate == null && gateGroups.length && gateGroups.every((x) => at.has(x.name))) { const v = st ? st.smokeGate : null; const ran = gateGroups.every((x) => { const y = st && st.groups.find((z) => z.Group === x.name); return y && !['waiting', 'running'].includes(y.State); }); gate = add({ kind: 'gate', task: 'Smoke gate: stop when more than 30 % of the smoke cases fail', skill: '4', after: gateGroups.map((x) => at.get(x.name)), state: st ? (ran ? 'done' : 'waiting') : null, result: v && ran ? v.verdict + (v.failPct == null ? '' : ' (' + v.failPct + ' % failed)') : DASH }); }
  }
  add({ kind: 'report', task: 'Check the results and write one report', skill: '4 (page by 13)', after: ['all'], state: st ? (/^finished/i.test(st.state || '') ? 'done' : 'waiting') : null });
  return tasks.map((t) => ({ ...t, after: t.after.length ? t.after.join(', ') : 'your approval' }));
}
export function renderTasks(tasks, { withState = false } = {}) {
  const cols = ['#', 'Task', 'Skill', 'Test cases', 'Starts after']; const rows = tasks.map((t) => ({ '#': t.n, Task: t.task, Skill: t.skill, 'Test cases': t.tcs, 'Starts after': t.after, State: t.state || DASH, Result: t.result }));
  return mdTable(withState ? ['#', 'Task', 'Skill', 'Test cases', 'State', 'Result'] : cols, rows).join('\n');
}
/** One line per finished task — what the lead prints while the run goes on. */
export const progress = (tasks) => tasks.filter((t) => t.state && !['waiting', 'running'].includes(t.state)).map((t) => 'Task ' + t.n + ' of ' + tasks.length + ' ' + t.state + ': ' + t.skill + ' — ' + (t.kind === 'group' ? t.result : t.task + (t.result === DASH ? '' : ' — ' + t.result)));

/** Replaces the text of a level-2 section, or puts the section in front of the first one. */
export function putSection(text, title, body) {
  const lines = text.split('\n'); const s = lines.findIndex((l) => l.trim() === '## ' + title);
  if (s >= 0) { let e = s + 1; while (e < lines.length && !/^## /.test(lines[e])) e++; return [...lines.slice(0, s + 1), body, '', ...lines.slice(e)].join('\n'); }
  const f = lines.findIndex((l) => /^## /.test(l)); const i = f < 0 ? lines.length : f; return [...lines.slice(0, i), ...(i && lines[i - 1].trim() !== '' ? [''] : []), '## ' + title, body, '', ...lines.slice(i)].join('\n');
}
/** The steps of the additional cases, copied from the draft, under the table the lead wrote. */
function stepsOf(plan, draft) {
  return plan.additional.filter((x) => draft.blocks.has(x.id)).map((x) => { const keep = []; let on = false; for (const l of draft.blocks.get(x.id).trimEnd().split('\n').slice(1)) { if (/^- \*\*/.test(l)) on = /^- \*\*(Preconditions|Steps|Expected Result|Data effect):\*\*/.test(l); if (on) keep.push(l); } return '### ' + x.id + ' — ' + draft.byId.get(x.id).title + '\n' + keep.join('\n'); }).join('\n\n');
}
export function writeTasks(text, table, plan, draftDocs) {
  let out = putSection(text, 'Tasks', table); const draft = draftDocs.main || Object.values(draftDocs)[0];
  if (draft && plan.additional.length) { const sec = section(out, 2, /^Additional test cases\b/).split('\n'); const rows = sec.filter((l) => /^\s*\|/.test(l)); out = putSection(out, 'Additional test cases', rows.join('\n') + '\n\n' + stepsOf(plan, draft)); }
  return out;
}
export function checkTasks(plan, docs, { drafts = {}, draftDocs = {} } = {}) {
  const problems = []; const P = (code, message, extra = {}) => problems.push({ code, message, ...extra }); const squash = (s) => String(s).replace(/\\\|/g, '|').replace(/\s+/g, ' ').trim(); const FIX = ' — run "tasks … --write"';
  const main = docs.main || Object.values(docs)[0];
  for (const x of plan.additional) { const d = draftDocs.main || Object.values(draftDocs)[0]; const tc = d && d.byId.get(x.id);
    if (!Object.keys(drafts).length && !main.doc.byId.has(x.id)) P('additional-without-draft', x.id + ' is an additional test case, but no draft was given (--add main=…) and it is not in the document yet', { tcs: [x.id] });
    else if (tc && squash(tc.title) !== squash(x.title)) P('additional-row-differs', x.id + ': the plan calls it "' + x.title + '", the draft "' + tc.title + '"', { tcs: [x.id] }); }
  if (Object.keys(draftDocs).length && !plan.hasAdditional) P('additional-section-missing', 'a draft exists, but the plan has no "Additional test cases" section — the tester must see the cases before the approval');
  if (!plan.tasks) P('tasks-missing', 'the plan has no "Tasks" table' + FIX);
  else { const want = renderTasks(buildTasks(plan, docs)).split('\n').slice(2).map(squash); const have = plan.tasks.rows.map((r) => squash(r.line)); if (JSON.stringify(want) !== JSON.stringify(have)) P('tasks-outdated', 'the "Tasks" table does not match the groups, data, additional cases and updates of the plan' + FIX, { differs: want.filter((l) => !have.includes(l)).slice(0, 3) }); }
  return problems;
}
