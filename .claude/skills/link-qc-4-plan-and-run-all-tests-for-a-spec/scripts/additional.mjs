// link-qc-4 — additional.mjs: the additional test cases of an approved run plan, added to the story's own TEST-CASES and
// TEST-DATA files. Loaded by run-control.mjs (`add-tcs`, `check --add`, `tasks --add`, `inventory`). It writes nothing: it
// returns the new texts. What never changes: the `Status:` line, every existing test case and every existing Summary row.
import path from 'node:path';
import { DASH, cellOf, exists, firstTable, headerCounts, idsIn, lf, parseTcDoc, parseTestData, posix, readKeep, section, tables, uniq } from './run-control.mjs';

const listOf = (v) => String(v ?? '').split(/\s*[,;]\s*/).map((x) => x.trim()).filter((x) => x && x !== DASH);
const norm = (v) => String(v ?? '').replace(/[“”"'`*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const blank = (v) => /^(unknown|—|-|)$/i.test(String(v ?? '').trim());

/** The next free number of each ID kind (read from the rows AND from the tokens the test cases use). */
export function nextIds(doc, data) {
  const max = (list) => list.reduce((a, x) => Math.max(a, Number((/\d+/.exec(String(x)) || [0])[0])), 0); const tok = (k) => doc.tcs.flatMap((t) => t[k]);
  return { tc: 'TC-' + String(max(doc.tcs.map((t) => t.id)) + 1).padStart(3, '0'), env: 'E' + (max([...tok('envs'), ...(data ? data.env.map((r) => r.id) : [])]) + 1), account: 'A' + (max([...tok('accounts'), ...(data ? data.accounts.map((r) => r.id) : [])]) + 1), data: 'D' + (max([...tok('data'), ...(data ? data.items.map((r) => r.id) : [])]) + 1) };
}

/** Replaces one cell of a table line and keeps every other character of it. */
export function setCell(line, index, value) {
  const parts = line.split(/(?<!\\)\|/); const k = index + 1; if (k >= parts.length - 1) return line;
  parts[k] = ' ' + cellOf(value) + ' '; return parts.join('|');
}
/** Text edits by line: finds a section's first table and changes or adds rows in it. */
function editTable(text, level, titleRe, fn) {
  const lines = text.split('\n'); const hashes = '#'.repeat(level) + ' '; const s = lines.findIndex((l) => l.startsWith(hashes) && titleRe.test(l.slice(level + 1))); if (s < 0) return null;
  let e = lines.length; for (let i = s + 1; i < lines.length; i++) { const m = /^(#+) /.exec(lines[i]); if (m && m[1].length <= level) { e = i; break; } }
  const body = lines.slice(s + 1, e); const t = tables(body.join('\n'))[0]; if (!t) return null;
  const add = []; const col = (re) => t.header.findIndex((h) => re.test(h));
  fn({ header: t.header, rows: t.rows, col, set: (row, index, value) => { body[row.index] = setCell(body[row.index], index, value); row.cells[index] = String(value); }, add: (byHeader) => add.push('| ' + t.header.map((h) => cellOf(byHeader(h))).join(' | ') + ' |') , drop: (re) => { for (let i = t.end + 1; i < body.length; i++) if (re.test(body[i])) { body.splice(i, 1); if (body[i] === '' && body[i - 1] === '') body.splice(i, 1); break; } } });
  body.splice(t.end + 1, 0, ...add);
  return [...lines.slice(0, s + 1), ...body, ...lines.slice(e)].join('\n');
}
const addIds = (cell, ids) => { const have = idsIn(cell); const fresh = ids.filter((i) => !have.includes(i)); if (!fresh.length) return cell; if (!have.length) return fresh.join(', '); const last = have[have.length - 1]; const at = cell.lastIndexOf(last) + last.length; return cell.slice(0, at) + ', ' + fresh.join(', ') + cell.slice(at); };

/**
 * Adds the drafted cases `ids` to a TC document and the data rows they use to its TEST-DATA.
 * Safe to run twice (`alreadyAdded`). A taken id, or a data id that means something else, is refused.
 */
export function addTcs({ tc, data, draft, draftData, ids = null, run = '1', why = {} }) {
  const src = parseTcDoc(tc); const dr = parseTcDoc(draft); const problems = []; const warnings = []; const P = (code, message) => problems.push({ code, message });
  const want = uniq(ids && ids.length ? ids : dr.tcs.map((t) => t.id)); const fresh = []; const same = [];
  if (!want.length) P('no-ids', 'no additional test case is named');
  for (const id of want) {
    if (!dr.blocks.has(id) || !dr.rows.has(id)) { P('additional-not-in-draft', id + ' has no block or no Summary row in the draft'); continue; }
    if (src.blocks.has(id)) { if (src.blocks.get(id).trimEnd() === dr.blocks.get(id).trimEnd()) same.push(id); else P('tc-id-taken', id + ' is already another test case of the document — give the additional case the next free number'); continue; }
    if (!/^draft\b/i.test(dr.byId.get(id).validation)) P('additional-not-draft', id + ': its Validation must be "draft — not app-validated" (nothing was seen in the application yet)');
    fresh.push(id);
  }
  if (problems.length) return { ok: false, problems, warnings, added: [], alreadyAdded: false, tc, data };
  if (!fresh.length) return { ok: true, problems, warnings, added: [], alreadyAdded: true, tc, data };
  const cases = fresh.map((id) => dr.byId.get(id));

  // ---- the document: Summary rows, blocks, then the tables that name TC ids
  const sum = src.summary.header; const preLines = src.pre.split('\n'); const sumRows = [...src.rows.values()]; const lastLine = sumRows.length ? sumRows[sumRows.length - 1].line : null;
  const at = lastLine != null ? preLines.lastIndexOf(lastLine) : src.summary.end; const equalHead = JSON.stringify(dr.summary.header) === JSON.stringify(sum);
  preLines.splice(at + 1, 0, ...fresh.map((id) => (equalHead ? dr.rows.get(id).line : '| ' + sum.map((h) => cellOf(dr.rows.get(id).get(h))).join(' | ') + ' |')));
  let pre = preLines.join('\n'); const old = src.text.slice(src.pre.length, src.text.length - src.tail.length).replace(/^[^\n]*\n/, '');
  const blocks = fresh.map((id) => dr.blocks.get(id).trimEnd()).join('\n\n') + '\n\n'; const cased = old.replace(/\n*$/, '\n\n') + blocks; let tail = src.tail;

  const usedIn = (re, level = 2) => { const t = firstTable(section(dr.tail, level, re)); return t ? t.rows.filter((r) => fresh.some((id) => idsIn(r.line).includes(id))) : []; };
  const coverage = (re, name, addRow) => {
    const rows = usedIn(re); let found = true; const next = editTable(tail, 2, re, (t) => {
      const ac = t.col(/^AC\b/i); const rq = t.col(/^REQ/i); const tc = t.col(/^TC-IDs?$/i); if (tc < 0) return;
      for (const c of cases) {
        const mine = rows.filter((r) => idsIn(r.line).includes(c.id)); let hits = t.rows.filter((r) => mine.some((m) => norm(m.get(/^AC\b/i)) === norm(r.cells[ac]) && norm(m.get(/^REQ/i)) === norm(r.cells[rq])));
        if (!hits.length) { const byReq = t.rows.filter((r) => listOf(c.requirement).some((q) => listOf(r.cells[ac]).includes(q) || listOf(r.cells[rq]).includes(q))); if (byReq.length === 1) hits = byReq; }
        if (hits.length) for (const h of hits) t.set(h, tc, addIds(h.cells[tc], [c.id])); else if (addRow) t.add((h) => (/^AC\b/i.test(h) ? (mine[0] ? mine[0].get(/^AC\b/i) : DASH) : /^REQ/i.test(h) ? c.requirement : /^TC-IDs?$/i.test(h) ? c.id : DASH)); else { found = false; warnings.push({ code: 'coverage-row-not-found', message: name + ': no single row for ' + c.id + ' (' + c.requirement + ') — add it by hand if it belongs there' }); }
      }
    }); if (next != null) tail = next; return found;
  };
  coverage(/^Traceability Matrix/, 'Traceability Matrix', true); coverage(/^Requirement Coverage Score/, 'Requirement Coverage Score', false);
  { const rows = usedIn(/^Negative Coverage/); const next = editTable(tail, 2, /^Negative Coverage/, (t) => { const cat = t.col(/^Category/i); const tc = t.col(/^TC-IDs/i); if (tc < 0) return;
    for (const r of rows) { const mine = idsIn(r.line).filter((i) => fresh.includes(i)); const hit = t.rows.find((x) => norm(x.cells[cat]) === norm(r.get(/^Category/i))); if (hit) t.set(hit, tc, addIds(hit.cells[tc], mine)); else t.add((h) => (/^Category/i.test(h) ? r.get(/^Category/i) : /^TC-IDs/i.test(h) ? mine.join(', ') : DASH)); } }); if (next != null) tail = next; }
  { const rows = usedIn(/^Manual-Only Scenarios/).filter((r) => fresh.includes(r.get('TC-ID'))); const next = editTable(tail, 2, /^Manual-Only Scenarios/, (t) => { if (rows.length) t.drop(/^none — every TC is an automation candidate/); for (const r of rows) t.add((h) => r.get(h)); }); if (next != null) tail = next;
    for (const c of cases.filter((x) => !x.candidate && !rows.some((r) => r.get('TC-ID') === x.id))) warnings.push({ code: 'manual-row-missing', message: c.id + ' is not an automation candidate but the draft has no Manual-Only row for it' }); }
  { const next = editTable(tail, 2, /^Enhancement Log/, (t) => { t.drop(/^empty until skill 5\.1 runs\s*$/); for (const c of cases) t.add((h) => (/^TC-ID/i.test(h) ? c.id : /^Validation/i.test(h) ? c.validation : /^What/i.test(h) ? 'added by skill 4 with the approved run plan' : /^Why/i.test(h) ? why[c.id] || 'risk found in the code, not covered by a test case' : /^Run/i.test(h) ? 'run ' + run : DASH)); }); if (next != null) tail = next; else warnings.push({ code: 'no-enhancement-log', message: 'the document has no Enhancement Log table — the additions are recorded in the run plan only' }); }
  { const lines = tail.split('\n'); const d = lines.findIndex((l) => /^### Derived expectations/.test(l)); const bul = (section(dr.tail, 3, /^Derived expectations/) || '').split('\n').filter((l) => fresh.some((id) => l.startsWith('- ' + id + ' ')));
    if (bul.length && d >= 0) { let e = d + 1; while (e < lines.length && !/^#/.test(lines[e])) e++; while (e > d + 1 && lines[e - 1].trim() === '') e--; if (e === d + 2 && /^(- )?none\b/i.test(lines[d + 1])) lines.splice(d + 1, 1, ...bul); else lines.splice(e, 0, ...bul); tail = lines.join('\n'); } }

  const merged = parseTcDoc(pre + '## Test Cases\n' + cased + tail); pre = headerCounts(pre, merged.tcs, (t) => merged.rows.get(t.id), tail);
  pre = pre.replace(/^(\*\*Requirement IDs covered:\*\*)[ \t]*(.*)$/m, (m, k, v) => { const have = listOf(v); const more = uniq(cases.flatMap((c) => listOf(c.requirement))).filter((q) => !have.includes(q)); return more.length ? k + ' ' + [...have, ...more].join(', ') : m; });
  const out = pre + '## Test Cases\n' + cased + tail;

  const dataOut = addData({ data, draftData, cases, P });
  // read the result back: nothing that was there may differ
  const back = parseTcDoc(out); const line = (t) => (/^\*\*Status:\*\*.*$/m.exec(t) || [null])[0];
  const check = { status: line(tc) === line(out), oldCases: src.tcs.every((t) => (back.blocks.get(t.id) || '').trimEnd() === src.blocks.get(t.id).trimEnd() && !!back.rows.get(t.id) === !!src.rows.get(t.id) && (!src.rows.get(t.id) || back.rows.get(t.id).line === src.rows.get(t.id).line)), newCases: fresh.every((id) => back.blocks.has(id) && back.rows.has(id) && back.blocks.get(id).trimEnd() === dr.blocks.get(id).trimEnd()), count: back.tcs.length === src.tcs.length + fresh.length };
  for (const [k, okay] of Object.entries(check)) if (!okay) P('add-not-clean', 'read back: "' + k + '" is not as it must be — nothing is written');
  return { ok: problems.length === 0, problems, warnings, added: fresh, alreadyPresent: same, alreadyAdded: false, check, dataAdded: dataOut.added, tc: problems.length ? tc : out, data: problems.length ? data : dataOut.text };
}

/** The TEST-DATA rows the added cases use: an existing row gets the ids in "Used by TCs", a new one is copied from the draft. */
function addData({ data, draftData, cases, P }) {
  const need = { 0: uniq(cases.flatMap((c) => c.envs)), 1: uniq(cases.flatMap((c) => c.accounts)), 2: uniq(cases.flatMap((c) => c.data)) }; const added = [];
  if (!Object.values(need).some((x) => x.length)) return { text: data, added };
  if (data == null) { P('no-test-data', 'the additional cases use data tokens, and the story has no TEST-DATA file'); return { text: data, added }; }
  let text = data; const kinds = [[0, 'envs', [/^What/i]], [1, 'accounts', [/^Role/i, /^Username/i]], [2, 'data', [/^Data item/i]]];
  for (const [n, key, same] of kinds) {
    if (!need[n].length) continue; const titleRe = new RegExp('^' + n + '\\.'); const dt = draftData == null ? null : firstTable(section(lf(draftData), 2, titleRe));
    const next = editTable(text, 2, titleRe, (t) => {
      const used = t.col(/^Used by/i);
      for (const id of need[n]) {
        const row = t.rows.find((r) => r.cells[0] === id); const d = dt ? dt.rows.find((r) => r.cells[0] === id) : null; const users = cases.filter((c) => c[key].includes(id)).map((c) => c.id);
        if (row) { if (d && same.some((re) => !blank(d.get(re)) && !blank(row.get(re)) && norm(d.get(re)) !== norm(row.get(re)))) { P('data-id-conflict', id + ' is "' + row.get(same[0]) + '" in the story\'s TEST-DATA and "' + d.get(same[0]) + '" in the draft — use the next free ID'); continue; } if (used >= 0) t.set(row, used, addIds(row.cells[used] ?? DASH, users)); }
        else if (d) { added.push(id); t.add((h) => (/^Used by/i.test(h) ? users.join(', ') : d.get(h))); } else P('data-row-missing', id + ' has a row neither in the story\'s TEST-DATA nor in the draft');
      }
    }); if (next == null) P('data-row-missing', 'the story\'s TEST-DATA has no table in section ' + n); else text = next;
  }
  if (added.length && draftData != null) {
    const blocks = (section(lf(draftData), 2, /^3\./) || '').split(/^(?=### )/m).filter((b) => added.some((id) => new RegExp('^### ' + id + '\\b').test(b))).map((b) => b.trimEnd());
    if (blocks.length) { const lines = text.split('\n'); const s = lines.findIndex((l) => /^## 3\./.test(l)); if (s >= 0) { let e = s + 1; while (e < lines.length && !/^## /.test(lines[e])) e++; while (e > s + 1 && lines[e - 1].trim() === '') e--; lines.splice(e, 0, '', ...blocks.join('\n\n').split('\n')); text = lines.join('\n'); } }
    const p = firstTable(section(lf(draftData), 2, /^4\./)); const rows = p ? p.rows.filter((r) => added.includes(r.cells[0])) : []; if (rows.length) text = editTable(text, 2, /^4\./, (t) => { for (const r of rows) t.add((h) => r.get(h)); }) ?? text;
    const d = parseTestData(text); const n = (list, re) => list.filter((r) => re.test(String(r.status).trim())).length; const set = (key, re, v) => { text = text.replace(new RegExp('^(\\*\\*' + key + ':\\*\\*)[ \\t]*' + re, 'm'), (m, k) => k + ' ' + v); };
    set('Data items', '\\d+ — ready \\d+ · missing \\d+ · impossible \\d+ · unknown \\d+', d.items.length + ' — ready ' + n(d.items, /^READY/i) + ' · missing ' + n(d.items, /^MISSING/i) + ' · impossible ' + n(d.items, /^NOT CREATABLE/i) + ' · unknown ' + n(d.items, /^UNKNOWN/i));
    set('Accounts needed', '\\d+ accounts? — \\d+ confirmed · \\d+ unknown', d.accounts.length + ' accounts — ' + n(d.accounts, /^READY/i) + ' confirmed · ' + n(d.accounts, /^(?!READY)/i) + ' unknown');
    set('Environment rows', '\\d+ — \\d+ ready · \\d+ unknown', d.env.length + ' — ' + n(d.env, /^READY/i) + ' ready · ' + n(d.env, /^(?!READY)/i) + ' unknown');
  }
  return { text, added };
}

/** An EXISTING spec-folder copy whose marker names this file is written again; a copy is never created here. */
export function refreshCopy({ root, tcPath, dataPath, head, files, date }) {
  const folder = String(head['Spec-folder copy'] || DASH).replace(/`/g, '').trim(); if (!folder || folder === DASH) return { files: [], note: 'none' };
  const out = []; const kept = [];
  for (const src of [tcPath, dataPath]) {
    const f = files.find((x) => x.path === src); const to = path.resolve(root, folder, path.basename(src)); if (!f || !exists(to)) continue; const rel = posix(path.relative(path.resolve(root), path.resolve(src)));
    const cur = readKeep(to); const m = /^\uFEFF?<!-- EXPORTED COPY — source: (.+?) · exported /.exec(cur.text); if (!m || posix(m[1].trim()) !== rel) { kept.push(posix(to)); continue; }
    out.push({ path: to, content: cur.back('<!-- EXPORTED COPY — source: ' + rel + ' · exported ' + date + ' by skill 4 · do not edit: change the source and export again -->\n' + lf(f.content)) });
  }
  return { files: out, note: out.length ? 'refreshed: ' + out.map((f) => posix(path.relative(path.resolve(root), f.path))).join(', ') : kept.length ? 'not touched: its marker does not name this file' : 'none' };
}
