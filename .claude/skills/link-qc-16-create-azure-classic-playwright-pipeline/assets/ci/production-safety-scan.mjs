#!/usr/bin/env node
// Production safety scanner for Playwright suites.
//
// Classifies every selected test file (plus everything it imports, global setup/teardown,
// setup projects and the config itself) as:
//   safe | potentially-unsafe | unverified | unsafe
// A static scan can only find EVIDENCE of risk; it cannot prove safety. "safe" here means
// "no write/destructive signal found and every import was resolved and inspected".
// The skill requires a human-readable review of the findings on top of this scan.
//
// Usage (from the folder containing package.json):
//   node ci/production-safety-scan.mjs --config playwright.config.ts --modules ci/modules.json \
//     --module All [--approvals ci/production-safety-approvals.json] [--out scan.json] [--md scan.md]
//     [--list-mode auto|playwright|static]
// Exit: 0 allowed, 3 blocked, 2 error.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs, readJson, writeJson, resolvePlaywrightCli, run, flattenReport } from './lib/common.mjs';

const SEVERITY = { safe: 0, 'potentially-unsafe': 1, unverified: 2, unsafe: 3 };
const CODE_EXT = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];
const LOCATOR = /(getByRole|getByText|getByLabel|getByTestId|getByTitle|getByPlaceholder|getByAltText|locator|click|dblclick|press|tap|check|selectOption|\$\$?)\s*\(/;
const SECRETISH = /(pass(word|wd)?|pwd|secret|token|api[_-]?key|client[_-]?secret|auth|cookie|session|private[_-]?key|conn(ection)?[_-]?string)/i;

const RULES = [
  // ---- unsafe: destructive / irreversible / financial
  { id: 'api-delete', severity: 'unsafe', category: 'Deletes data via API', re: /\b(request|api\w*|apiContext|context|client|http|axios|ctx|req|got|superagent)\s*\.\s*delete\s*\(/i },
  { id: 'http-delete', severity: 'unsafe', category: 'Deletes data via API', re: /method\s*:\s*[\x27\x22\x60]DELETE[\x27\x22\x60]/i },
  { id: 'sql-destructive', severity: 'unsafe', category: 'Destructive SQL', re: /\b(DELETE\s+FROM|DROP\s+(TABLE|DATABASE|SCHEMA|VIEW|PROCEDURE)|TRUNCATE\s+TABLE|ALTER\s+TABLE)\b/i },
  { id: 'ui-destructive', severity: 'unsafe', category: 'Destructive UI action', re: /\b(delete|remove|purge|destroy|terminate|deactivate|wipe|erase|revoke|close account|cancel (order|subscription|account))\b/i, needsLocator: true },
  { id: 'ui-financial', severity: 'unsafe', category: 'Financial / transactional action', re: /\b(pay( now)?|payment|checkout|place order|purchase|buy now|refund|transfer|withdraw|charge|top[- ]?up)\b/i, needsLocator: true },
  { id: 'method-destructive', severity: 'unsafe', category: 'Destructive helper call', re: /\.\s*(delete|remove|purge|destroy|terminate|deactivate|revoke|wipe|erase|refund|transfer|withdraw|pay)[A-Z]\w*\s*\(/ },
  // Generic HTTP helpers take the verb as a string: call('DELETE', …), request(method: 'GET' | 'DELETE', …)
  { id: 'http-verb-delete', severity: 'unsafe', category: 'Deletes data via API (HTTP verb literal)', re: /[\x27\x22\x60]DELETE[\x27\x22\x60]/ },
  { id: 'function-destructive', severity: 'unsafe', category: 'Destructive function call', re: /(^|[^.\w])(delete|remove|purge|destroy|wipe|erase|trash|unpublish|recycle|cleanup|cleanUp|teardown)[A-Z]\w*\s*\(/ },
  { id: 'recycle-bin', severity: 'unsafe', category: 'Moves content to / empties the recycle bin', re: /recycle-?bin|unpublish/i },

  // ---- potentially unsafe: creates / updates / notifies / integrates
  { id: 'api-write', severity: 'potentially-unsafe', category: 'Creates or updates data via API', re: /\b(request|api\w*|apiContext|context|client|http|axios|ctx|req|got|superagent)\s*\.\s*(post|put|patch)\s*\(/i },
  { id: 'http-write', severity: 'potentially-unsafe', category: 'Creates or updates data via API', re: /method\s*:\s*[\x27\x22\x60](POST|PUT|PATCH)[\x27\x22\x60]/i },
  { id: 'http-verb-write', severity: 'potentially-unsafe', category: 'Creates or updates data via API (HTTP verb literal)', re: /[\x27\x22\x60](POST|PUT|PATCH)[\x27\x22\x60]/ },
  { id: 'function-write', severity: 'potentially-unsafe', category: 'Data-creating function call', re: /(^|[^.\w])(create|seed|insert|upload|publish|invite|register|submit|save|add)[A-Z]\w*\s*\(/ },
  { id: 'graphql-mutation', severity: 'potentially-unsafe', category: 'GraphQL mutation', re: /\bmutation\s*[\w({]/ },
  { id: 'sql-write', severity: 'potentially-unsafe', category: 'Writes via SQL', re: /\b(INSERT\s+INTO|UPDATE\s+\[?\w+\]?\s+SET|MERGE\s+INTO|EXEC(UTE)?\s+\w+)\b/i },
  { id: 'ui-write', severity: 'potentially-unsafe', category: 'Creates / updates data through the UI', re: /\b(save|submit|create|add|new|update|edit|upload|approve|reject|publish|send|invite|register|sign ?up|assign|import|confirm|apply|book|reserve|enrol+|post)\b/i, needsLocator: true },
  { id: 'ui-account', severity: 'potentially-unsafe', category: 'Account / permission / configuration change', re: /\b(change password|reset password|permissions?|roles?|grant|settings|configuration|preferences)\b/i, needsLocator: true },
  { id: 'file-upload', severity: 'potentially-unsafe', category: 'Uploads files', re: /\.setInputFiles\s*\(/ },
  { id: 'method-write', severity: 'potentially-unsafe', category: 'Data-changing helper call', re: /\.\s*(create|add|save|update|submit|approve|reject|send|upload|register|edit|insert|post|put|patch|publish|invite|assign|import|book|enrol+)[A-Z]\w*\s*\(/ },
  { id: 'notification', severity: 'potentially-unsafe', category: 'Sends email / SMS / notifications', re: /\b(send(Email|Mail|Sms|SMS|Message|Notification|Push)|nodemailer|twilio|sendgrid|@azure\/communication|mailgun|postmark)\b/ },
  { id: 'integration', severity: 'potentially-unsafe', category: 'Triggers external integration', re: /\b(webhook|servicebus|service-bus|eventgrid|event-hub|kafka|rabbitmq|sqs|sns)\b/i },
  { id: 'browser-fetch', severity: 'potentially-unsafe', category: 'Raw HTTP from page context', re: /\b(fetch\s*\(|XMLHttpRequest)/ },

  // ---- unverified: cannot be statically reasoned about
  { id: 'child-process', severity: 'unverified', category: 'Runs external processes', re: /\b(child_process|execSync|spawnSync|execFile)\b/ },
  { id: 'dynamic-code', severity: 'unverified', category: 'Dynamic code execution', re: /\beval\s*\(|new\s+Function\s*\(/ },

  // ---- info (mitigating context for the human reviewer; never changes classification)
  { id: 'route-mock', severity: 'info', category: 'Network mocking present (page.route)', re: /\.route\s*\(/ },
  { id: 'prod-tag', severity: 'info', category: 'Self-declared tag (not trusted)', re: /@(readonly|read-only|prod(uction)?-?safe|smoke|destructive)\b/i },
];

const DB_PACKAGES = /^(mssql|tedious|pg|postgres|mysql2?|mongodb|mongoose|oracledb|knex|typeorm|@prisma\/client|sequelize|redis|ioredis|@azure\/cosmos|@azure\/data-tables)$/;
const NOTIFY_PACKAGES = /^(nodemailer|twilio|@sendgrid\/mail|mailgun\.js|postmark|@azure\/communication-email|@azure\/communication-sms)$/;

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\x27\x22\x60\\])\/\/[^\n]*/g, '$1');
}

function sha256(s) { return crypto.createHash('sha256').update(s).digest('hex'); }

function loadTsPaths(root) {
  for (const name of ['tsconfig.json', 'jsconfig.json']) {
    const f = path.join(root, name);
    if (!fs.existsSync(f)) continue;
    try {
      const json = JSON.parse(stripComments(fs.readFileSync(f, 'utf8')).replace(/,\s*([}\]])/g, '$1'));
      const co = json.compilerOptions || {};
      return { baseUrl: path.resolve(root, co.baseUrl || '.'), paths: co.paths || {} };
    } catch { return { baseUrl: root, paths: {}, error: `${name} could not be parsed` }; }
  }
  return { baseUrl: root, paths: {} };
}

function tryResolveFile(p) {
  const cands = [p, ...CODE_EXT.map((e) => p + e), ...CODE_EXT.map((e) => path.join(p, `index${e}`))];
  if (/\.js$/.test(p)) cands.push(p.replace(/\.js$/, '.ts'), p.replace(/\.js$/, '.tsx'));
  if (/\.json$/.test(p)) cands.unshift(p);
  return cands.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) || null;
}

function resolveImport(spec, fromFile, ts) {
  if (spec.startsWith('.') || spec.startsWith('/')) return { file: tryResolveFile(path.resolve(path.dirname(fromFile), spec)) };
  for (const [pattern, targets] of Object.entries(ts.paths)) {
    const re = new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace('*', '(.*)')}$`);
    const m = re.exec(spec);
    if (!m) continue;
    for (const t of targets) {
      const f = tryResolveFile(path.resolve(ts.baseUrl, t.replace('*', m[1] || '')));
      if (f) return { file: f };
    }
    return { file: null, alias: true };
  }
  const local = tryResolveFile(path.resolve(ts.baseUrl, spec));
  if (local && !spec.includes('node_modules')) return { file: local };
  return { pkg: spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0] };
}

function analyzeFile(file, root, ts) {
  const res = { file: path.relative(root, file).split(path.sep).join('/'), findings: [], imports: [], packages: [], content: '' };
  let src;
  try { src = fs.readFileSync(file, 'utf8'); } catch (e) {
    res.findings.push({ rule: 'unreadable', severity: 'unverified', category: 'File could not be read', line: 0, snippet: '' });
    return res;
  }
  res.content = src;
  if (file.endsWith('.json')) return res; // data file: hashed, not rule-scanned
  const code = stripComments(src);
  const lines = code.split('\n');
  const importRe = /(?:import\s+(?:[\w*{}\s,]+\s+from\s+)?|export\s+[\w*{}\s,]+\s+from\s+|require\s*\(\s*|import\s*\(\s*)([\x27\x22\x60])([^\x27\x22\x60]+)\1/g;
  let m;
  while ((m = importRe.exec(code))) {
    const spec = m[2];
    if (m[1] === '`' && spec.includes('${')) continue;
    const r = resolveImport(spec, file, ts);
    if (r.file) res.imports.push(r.file);
    else if (r.pkg) res.packages.push(r.pkg);
    else {
      const line = code.slice(0, m.index).split('\n').length;
      res.findings.push({ rule: 'unresolved-import', severity: 'unverified', category: `Import could not be resolved: ${spec}`, line, snippet: '' });
    }
  }
  const dyn = /\b(?:import|require)\s*\(\s*(?![\x27\x22\x60])[^)]/g;
  while ((m = dyn.exec(code))) {
    const line = code.slice(0, m.index).split('\n').length;
    res.findings.push({ rule: 'dynamic-import', severity: 'unverified', category: 'Non-literal import/require', line, snippet: '' });
  }
  for (const pkg of new Set(res.packages)) {
    if (DB_PACKAGES.test(pkg)) res.findings.push({ rule: 'db-client', severity: 'potentially-unsafe', category: `Direct database client: ${pkg}`, line: 0, snippet: '' });
    if (NOTIFY_PACKAGES.test(pkg)) res.findings.push({ rule: 'notify-client', severity: 'potentially-unsafe', category: `Notification client: ${pkg}`, line: 0, snippet: '' });
  }
  lines.forEach((text, i) => {
    if (!text.trim()) return;
    for (const rule of RULES) {
      if (rule.needsLocator && !LOCATOR.test(text)) continue;
      if (!rule.re.test(text)) continue;
      const original = src.split('\n')[i] || '';
      const snippet = SECRETISH.test(original) ? '[redacted – line may contain a credential]' : original.trim().slice(0, 160);
      res.findings.push({ rule: rule.id, severity: rule.severity, category: rule.category, line: i + 1, snippet });
    }
  });
  return res;
}

function worst(findings) {
  let s = 'safe';
  for (const f of findings) if (f.severity !== 'info' && SEVERITY[f.severity] > SEVERITY[s]) s = f.severity;
  return s;
}

function configExtras(configFile, root) {
  const text = fs.readFileSync(configFile, 'utf8');
  const out = [];
  const re = /global(Setup|Teardown)\s*:\s*(?:require\.resolve\(\s*)?([\x27\x22\x60])([^\x27\x22\x60]+)\2/g;
  let m;
  while ((m = re.exec(text))) {
    const f = tryResolveFile(path.resolve(path.dirname(configFile), m[3]));
    out.push({ kind: `global${m[1]}`, spec: m[3], file: f });
  }
  return out;
}

async function listWithPlaywright(root, configFile, mod) {
  const cli = resolvePlaywrightCli(root);
  const a = [cli, 'test', '--list', '--reporter=json', '--config', configFile];
  for (const p of mod.paths || []) a.push(p);
  for (const p of mod.projects || []) a.push('--project', p);
  if (mod.grep) a.push('--grep', mod.grep);
  if (mod.grepInvert) a.push('--grep-invert', mod.grepInvert);
  const r = await run(process.execPath, a, { cwd: root, capture: true, quiet: true });
  const start = r.stdout.indexOf('{');
  if (start < 0) throw new Error(`playwright --list produced no JSON (exit ${r.code})`);
  const flat = flattenReport(JSON.parse(r.stdout.slice(start)));
  if (flat.errors.length) throw new Error(`playwright --list reported errors: ${String(flat.errors[0].message || '').split('\n')[0]}`);
  return { files: [...new Set(flat.tests.map((t) => t.absFile))], testCount: flat.tests.length, mode: 'playwright --list' };
}

function listStatic(root, configFile, mod) {
  const text = fs.readFileSync(configFile, 'utf8');
  // testDir is relative to the config's folder. A computed testDir (path.resolve(...)) is approximated by the
  // last string literal on that line; if none, the config's folder. Over-inclusion is the safe direction here.
  const line = (/testDir\s*:\s*([^\n]+)/.exec(text) || [])[1] || '';
  const literal = [...line.matchAll(/[\x27\x22\x60]([^\x27\x22\x60]+)[\x27\x22\x60]/g)].map((m) => m[1]).pop();
  const testDir = literal ? (/^[./]/.test(literal) ? path.resolve(path.dirname(configFile), literal) : [path.resolve(path.dirname(configFile), literal), path.resolve(root, literal)].find((p) => fs.existsSync(p)) || path.dirname(configFile)) : path.dirname(configFile);
  const bases = mod.paths && mod.paths.length ? mod.paths.map((p) => path.resolve(root, p)) : [testDir];
  const files = [];
  const walk = (p) => {
    if (!fs.existsSync(p)) return;
    const st = fs.statSync(p);
    if (st.isFile()) { files.push(p); return; }
    for (const e of fs.readdirSync(p)) {
      if (e === 'node_modules' || e.startsWith('.')) continue;
      const c = path.join(p, e);
      if (fs.statSync(c).isDirectory()) walk(c);
      else if (/\.(spec|test|setup)\.(c|m)?[jt]sx?$/.test(e)) files.push(c);
    }
  };
  bases.forEach(walk);
  return { files, testCount: null, mode: 'static discovery (Playwright list unavailable – projects/grep filters NOT applied, all matching files assumed in scope)' };
}

/** Same selection rules as run-playwright-ci.mjs: a module may carry its own "config"; "all.modules" = composite. */
export function selectUnits(root, modulesFile, moduleName, defaultConfig) {
  const map = readJson(path.resolve(root, modulesFile));
  const modules = map.modules || {};
  const fallback = defaultConfig ? path.resolve(root, defaultConfig) : (map.defaultConfig ? path.resolve(root, map.defaultConfig) : null);
  const find = (n) => Object.keys(modules).find((k) => k.toLowerCase() === String(n).toLowerCase());
  // Every stage (setup, tests, cleanup) is in scope for Production: cleanup deletes data too.
  const unitsOf = (name, spec) => {
    const config = spec.config ? path.resolve(root, spec.config) : fallback;
    if (!config) throw new Error(`Module '${name}' has no config and no default config was given.`);
    const base = { config, paths: spec.paths, projects: spec.projects, grep: spec.grep, grepInvert: spec.grepInvert };
    if (!Array.isArray(spec.stages) || !spec.stages.length) return [{ name, ...base }];
    return spec.stages.map((st, i) => ({ ...base, ...Object.fromEntries(Object.entries(st).filter(([k]) => ['paths', 'projects', 'grep', 'grepInvert'].includes(k))), name: `${name}/${st.name || `stage-${i + 1}`}` }));
  };
  if (moduleName.toLowerCase() === 'all') {
    const all = map.all || {};
    if (Array.isArray(all.modules) && all.modules.length) {
      return { name: 'All', units: all.modules.flatMap((n) => { const k = find(n); if (!k) throw new Error(`all.modules lists unknown module '${n}'`); return unitsOf(k, modules[k]); }) };
    }
    return { name: 'All', units: unitsOf('All', all) };
  }
  const key = find(moduleName);
  if (!key) throw new Error(`Invalid TestModule '${moduleName}'. Valid: All, ${Object.keys(modules).join(', ')}`);
  return { name: key, units: unitsOf(key, modules[key]) };
}

export async function scan({ root = process.cwd(), configFile, modulesFile, moduleName = 'All', approvalsFile, listMode = 'auto' }) {
  root = path.resolve(root);
  const sel = selectUnits(root, modulesFile, moduleName, configFile);
  const mod = { name: sel.name, units: sel.units.map((u) => ({ name: u.name, config: path.relative(root, u.config).split(path.sep).join('/'), paths: u.paths, projects: u.projects, grep: u.grep, grepInvert: u.grepInvert })) };
  const limitations = [];
  const listing = { files: [], testCount: 0, modes: new Set() };
  for (const u of sel.units) {
    if (!fs.existsSync(u.config)) { limitations.push(`Config for '${u.name}' not found: ${u.config}`); continue; }
    let l;
    if (listMode !== 'static') {
      try { l = await listWithPlaywright(root, u.config, u); } catch (e) {
        if (listMode === 'playwright') throw new Error(`${u.name}: ${e.message}`);
        limitations.push(`${u.name}: Playwright list failed (${e.message}); fell back to static discovery.`);
      }
    }
    if (!l) l = listStatic(root, u.config, u);
    listing.files.push(...l.files);
    listing.testCount = l.testCount == null || listing.testCount == null ? null : listing.testCount + l.testCount;
    listing.modes.add(l.mode);
  }
  listing.files = [...new Set(listing.files)];
  listing.mode = [...listing.modes].join('; ');
  if (!listing.files.length) limitations.push('No test files were found for the selected module.');

  const ts = loadTsPaths(root);
  if (ts.error) limitations.push(ts.error);
  const cache = new Map();
  const analyze = (f) => { if (!cache.has(f)) cache.set(f, analyzeFile(f, root, ts)); return cache.get(f); };

  // Every config in the selection (and what it imports: base config, env readers, reporters) is shared code.
  const shared = [];
  for (const u of sel.units) {
    if (!fs.existsSync(u.config) || shared.includes(u.config)) continue;
    shared.push(u.config);
    for (const x of configExtras(u.config, root)) {
      if (x.file) shared.push(x.file);
      else limitations.push(`${x.kind} '${x.spec}' could not be resolved.`);
    }
  }

  const closureOf = (entry) => {
    const seen = new Set();
    const stack = [entry];
    while (stack.length) {
      const f = stack.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      for (const i of analyze(f).imports) stack.push(i);
    }
    return [...seen];
  };

  const sharedClosure = [...new Set(shared.flatMap(closureOf))];
  const approvals = approvalsFile && fs.existsSync(path.resolve(root, approvalsFile)) ? readJson(path.resolve(root, approvalsFile)).approvals || [] : [];

  const tests = listing.files.map((tf) => {
    const closure = [...new Set([...closureOf(tf), ...sharedClosure])].sort();
    const findings = closure.flatMap((f) => analyze(f).findings.map((x) => ({ ...x, file: analyze(f).file })));
    const classification = worst(findings);
    const relFile = path.relative(root, tf).split(path.sep).join('/');
    const contentHash = sha256(closure.map((f) => `${analyze(f).file}\n${analyze(f).content}`).join('\n\u0000\n'));
    const approval = approvals.find((a) => a.testFile === relFile);
    let approvalStatus = 'none';
    if (approval) {
      if (classification !== 'potentially-unsafe') approvalStatus = `ignored (approvals only apply to potentially-unsafe; file is ${classification})`;
      else if (approval.contentHash !== contentHash) approvalStatus = 'stale (test or an imported file changed since approval – reassess)';
      else if (!approval.strategy || !approval.approvedBy) approvalStatus = 'invalid (strategy and approvedBy are required)';
      else approvalStatus = 'valid';
    }
    const allowed = classification === 'safe' || (classification === 'potentially-unsafe' && approvalStatus === 'valid');
    return { testFile: relFile, classification, allowed, approvalStatus, approval: approvalStatus === 'valid' ? { strategy: approval.strategy, approvedBy: approval.approvedBy, approvedOn: approval.approvedOn } : undefined, contentHash, inspectedFiles: closure.map((f) => analyze(f).file), findings };
  });

  const overall = tests.length === 0 ? 'unverified' : tests.reduce((s, t) => (SEVERITY[t.classification] > SEVERITY[s] ? t.classification : s), 'safe');
  const blocked = tests.filter((t) => !t.allowed);
  return {
    module: mod.name,
    units: mod.units,
    listingMode: listing.mode,
    testCount: listing.testCount,
    testFileCount: tests.length,
    inspectedFileCount: cache.size,
    overallClassification: overall,
    allowed: tests.length > 0 && blocked.length === 0 && !limitations.some((l) => l.startsWith('No test files')),
    blockedTests: blocked.map((t) => ({ testFile: t.testFile, classification: t.classification, approvalStatus: t.approvalStatus })),
    limitations,
    tests,
  };
}

export function toMarkdown(r) {
  const icon = { safe: 'SAFE', 'potentially-unsafe': 'POTENTIALLY UNSAFE', unverified: 'UNVERIFIED', unsafe: 'UNSAFE' };
  let md = `## Production safety scan – module \`${r.module}\`\n\n`;
  md += `- Listing: ${r.listingMode}\n- Test files: ${r.testFileCount}${r.testCount != null ? ` (${r.testCount} tests)` : ''}; files inspected incl. imports: ${r.inspectedFileCount}\n`;
  md += `- Overall classification: **${icon[r.overallClassification]}**\n- Production execution allowed by scan: **${r.allowed ? 'YES' : 'NO'}**\n`;
  if (r.limitations.length) md += `- Limitations:\n${r.limitations.map((l) => `  - ${l}`).join('\n')}\n`;
  md += '\n| Test file | Classification | Allowed | Approval |\n|---|---|---|---|\n';
  for (const t of r.tests) md += `| ${t.testFile} | ${icon[t.classification]} | ${t.allowed ? 'yes' : 'no'} | ${t.approvalStatus} |\n`;
  const all = new Map();
  for (const t of r.tests) for (const f of t.findings) {
    if (f.severity === 'info') continue;
    const k = `${f.file}:${f.line}:${f.rule}`;
    if (!all.has(k)) all.set(k, f);
  }
  if (all.size) {
    md += '\n### Findings (deduplicated across shared imports)\n\n| Severity | Category | Location | Code |\n|---|---|---|---|\n';
    for (const f of [...all.values()].sort((a, b) => SEVERITY[b.severity] - SEVERITY[a.severity])) {
      md += `| ${icon[f.severity]} | ${f.category} | ${f.file}${f.line ? `:${f.line}` : ''} | ${f.snippet ? `\`${f.snippet.replace(/\|/g, '\\|').replace(/\x60/g, "'")}\`` : ''} |\n`;
    }
  }
  return md;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const a = parseArgs(process.argv.slice(2));
  try {
    const r = await scan({ configFile: a.config, modulesFile: a.modules || 'ci/modules.json', moduleName: a.module || 'All', approvalsFile: a.approvals, listMode: a['list-mode'] || 'auto' });
    if (a.out) writeJson(a.out, r);
    const md = toMarkdown(r);
    if (a.md) fs.writeFileSync(a.md, md);
    console.log(md);
    process.exit(r.allowed ? 0 : 3);
  } catch (e) {
    console.error(`Safety scan error: ${e.message}`);
    process.exit(2);
  }
}
