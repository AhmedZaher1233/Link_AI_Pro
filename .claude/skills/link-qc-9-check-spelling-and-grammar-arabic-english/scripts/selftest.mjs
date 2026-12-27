#!/usr/bin/env node
// selftest.mjs — harness of skill 9's report-to-csv.mjs. Exits non-zero on mismatch BY DESIGN.
// It works on temporary copies of fixtures/sample/ and compares against fixtures/golden/. No network.
//
// Cases:
//   1  golden — the sample report → both CSV files, identical with the goldens (BOM, quoting; line ends compared as LF)
//   2  CSV form — BOM first, a comma / quote / line break inside a cell quoted the RFC 4180 way, "\|" → "|"
//   3  dry run — without --write nothing is written; the payload still names the outputs
//   4  count mismatch — a wrong header count → MISMATCH, nothing written, --strict exit 1
//   5  row checks — a gap in the IDs, an unknown priority / language / element → one mismatch each
//   6  no gaps — "— (not checked — …)" and no gap table → PASS, one output, no gaps file
//   7  blocked — a missing report or no --report → BLOCKED, --strict exit 2
//   8  folder — SKILL.md `name` equals the folder name (the plugin's short name accepted)
//
// Regenerate the goldens only for a deliberate change:
//   node report-to-csv.mjs --report fixtures/sample/SPELLING-REPORT-sample-portal.md --out fixtures/golden/SPELLING-REPORT-sample-portal.csv --write

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseReport, toCsv, splitRow, FINDING_CSV_HEADER } from './report-to-csv.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, 'report-to-csv.mjs');
const sample = path.join(here, 'fixtures', 'sample', 'SPELLING-REPORT-sample-portal.md');
const golden = path.join(here, 'fixtures', 'golden');
const pretty = process.argv.includes('--pretty');

const results = [];
const check = (n, name, ok, detail) => results.push({ case: n, name, ok: !!ok, ...(ok ? {} : { detail }) });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qc9-selftest-'));

function runScript(args) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  let payload = null;
  try { payload = JSON.parse(r.stdout); } catch { /* reported by the case */ }
  return { code: r.status, payload };
}
function copySample(name, edit) {
  const dir = fs.mkdtempSync(path.join(tmp, name + '-'));
  const file = path.join(dir, 'SPELLING-REPORT-sample-portal.md');
  const text = fs.readFileSync(sample, 'utf8');
  fs.writeFileSync(file, edit ? edit(text) : text);
  return { dir, file };
}
const csvFiles = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.csv')).sort();

try {
  // ---- 1. golden ----
  {
    const { dir, file } = copySample('golden');
    const r = runScript(['--report', file, '--write', '--strict']);
    const names = ['SPELLING-REPORT-sample-portal.csv', 'TRANSLATION-GAPS-sample-portal.csv'];
    // Line ends are compared as LF: git (autocrlf) and the plugin build store a golden with LF. CRLF itself is case 2.
    const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    const same = names.every((n) => fs.existsSync(path.join(dir, n)) && fs.existsSync(path.join(golden, n))
      && lf(path.join(dir, n)) === lf(path.join(golden, n)) && lf(path.join(golden, n)).charCodeAt(0) === 0xFEFF);
    check(1, 'golden: both CSV files identical', r.code === 0 && r.payload?.status === 'PASS' && r.payload.written === true
      && r.payload.findings === 5 && r.payload.gaps === 2 && same, { code: r.code, payload: r.payload, files: csvFiles(dir) });
  }

  // ---- 2. CSV form ----
  {
    const csv = toCsv(FINDING_CSV_HEADER, parseReport(fs.readFileSync(sample, 'utf8')).findings);
    const bytes = Buffer.from(csv, 'utf8');
    const bom = bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF;
    const quoted = csv.includes('"He said ""ok"" | done"') && csv.includes('"Line one\nLine two"')
      && csv.includes('"المنتجات , الطلبات"') && csv.includes('"Your changes were saved sucessfully, thank you."');
    const plain = csv.includes(',انشاء حساب,إنشاء حساب,');
    const records = csv.split('\r\n');
    const cells = splitRow('| a \\| b | c<br>d |  |');
    check(2, 'CSV form: BOM, CRLF, RFC 4180 quoting, escaped bar', bom && quoted && plain && records.length === 7 && records[6] === ''
      && cells.length === 3 && cells[0] === 'a | b' && cells[1] === 'c\nd' && cells[2] === '', { bom, quoted, plain, records: records.length, cells });
  }

  // ---- 3. dry run ----
  {
    const { dir, file } = copySample('dry');
    const r = runScript(['--report', file]);
    check(3, 'dry run: nothing written', r.code === 0 && r.payload?.status === 'PASS' && r.payload.written === false
      && r.payload.outputs.length === 2 && csvFiles(dir).length === 0, { code: r.code, payload: r.payload, files: csvFiles(dir) });
  }

  // ---- 4. count mismatch ----
  {
    const { dir, file } = copySample('count', (t) => t.replace('**Findings:** 5 (High 2 ·', '**Findings:** 6 (High 3 ·'));
    const r = runScript(['--report', file, '--write', '--strict']);
    const codes = (r.payload?.mismatches || []).map((m) => m.code);
    const plain = runScript(['--report', file, '--write']);
    check(4, 'count mismatch: MISMATCH, nothing written, strict exit 1', r.code === 1 && r.payload?.status === 'MISMATCH' && r.payload.written === false
      && codes.length === 2 && codes.every((c) => c === 'count') && csvFiles(dir).length === 0 && plain.code === 0, { code: r.code, payload: r.payload, plainCode: plain.code });
  }

  // ---- 5. row checks ----
  {
    const edits = [
      ['row-id', (t) => t.replace('| SP-3 |', '| SP-7 |')],
      ['row-priority', (t) => t.replace('| Minor | Medium | clear | src/i18n/ar.json:55', '| Minor | Urgent | clear | src/i18n/ar.json:55')],
      ['row-language', (t) => t.replace('| SP-2 | en |', '| SP-2 | fr |')],
      ['row-element', (t) => t.replace('(auth.register.title) | title |', '(auth.register.title) | banner |')],
      ['row-cells', (t) => t.replace('He said "ok" \\| done', 'He said "ok" | done')],
      ['row-gap', (t) => t.replace('| missing in Arabic |', '| absent |')],
      ['findings-columns', (t) => t.replace('| Type | Severity |', '| Kind | Severity |')],
    ];
    const got = edits.map(([code, edit]) => {
      const { dir, file } = copySample('row', edit);
      const r = runScript(['--report', file, '--write', '--strict']);
      const codes = (r.payload?.mismatches || []).map((m) => m.code);
      return { code, ok: r.code === 1 && codes.includes(code) && csvFiles(dir).length === 0, codes };
    });
    check(5, 'row checks: ids, vocabulary, cell count, columns', got.every((g) => g.ok), got.filter((g) => !g.ok));
  }

  // ---- 6. no gaps ----
  {
    const { dir, file } = copySample('nogaps', (t) => t
      .replace('- **Translation gaps:** 2', '- **Translation gaps:** — (not checked — one language)')
      .replace(/\| ID \| Key \|[\s\S]*?\n\n## 3\./, 'not checked — one language\n\n## 3.'));
    const r = runScript(['--report', file, '--write', '--strict']);
    const zero = copySample('zero', (t) => t
      .replace('**Findings:** 5 (High 2 · Medium 2 · Low 1)', '**Findings:** 0 (High 0 · Medium 0 · Low 0)')
      .replace(/\| ID \| Language \|[\s\S]*?\n\n## 2\./, 'none\n\n## 2.'));
    const z = runScript(['--report', zero.file, '--write', '--strict']);
    check(6, 'no gaps / no findings: PASS, only the files that have rows', r.code === 0 && r.payload?.status === 'PASS' && r.payload.gapsChecked === false
      && r.payload.outputs.length === 1 && csvFiles(dir).join() === 'SPELLING-REPORT-sample-portal.csv'
      && z.code === 0 && z.payload?.findings === 0 && z.payload?.gaps === 2 && csvFiles(zero.dir).length === 2, { r, z });
  }

  // ---- 7. blocked ----
  {
    const a = runScript(['--report', path.join(tmp, 'absent.md'), '--strict']);
    const b = runScript(['--strict']);
    const c = runScript(['--report', path.join(tmp, 'absent.md')]);
    check(7, 'blocked: missing report / no --report', a.code === 2 && a.payload?.status === 'BLOCKED' && b.code === 2 && b.payload?.status === 'BLOCKED' && c.code === 0, { a, b, c });
  }

  // ---- 8. folder = name ----
  {
    const folder = path.basename(path.dirname(here));
    const skillMd = path.join(path.dirname(here), 'SKILL.md');
    const m = fs.existsSync(skillMd) ? fs.readFileSync(skillMd, 'utf8').match(/^name:\s*(\S+)\s*$/m) : null;
    const full = 'link-qc-9-check-spelling-and-grammar-arabic-english';
    check(8, 'folder: SKILL.md name equals the folder', m && m[1] === folder && (folder === full || folder === full.replace(/^link-qc-/, '')), { folder, name: m && m[1] });
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
const payload = { tool: 'selftest (skill 9)', cases: results.length, passed: results.length - failed.length, failed: failed.length, results };
process.stdout.write(JSON.stringify(payload, null, pretty ? 2 : 0) + '\n');
process.exitCode = failed.length === 0 ? 0 : 1;
