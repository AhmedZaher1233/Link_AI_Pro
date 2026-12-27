// Shared helpers for the Playwright Classic-pipeline CI scripts.
// No secrets are ever printed by anything in this file.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

export const IS_ADO = !!process.env.TF_BUILD;

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > -1) out[a.slice(2, eq)] = a.slice(eq + 1);
      else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[a.slice(2)] = argv[++i];
      else out[a.slice(2)] = 'true';
    } else out._.push(a);
  }
  return out;
}

export const log = {
  section: (m) => console.log(IS_ADO ? `##[section]${m}` : `\n=== ${m} ===`),
  info: (m) => console.log(m),
  warn: (m) => console.log(IS_ADO ? `##vso[task.logissue type=warning]${m}` : `WARNING: ${m}`),
  error: (m) => console.log(IS_ADO ? `##vso[task.logissue type=error]${m}` : `ERROR: ${m}`),
  setVar: (name, value) => { if (IS_ADO) console.log(`##vso[task.setvariable variable=${name}]${value}`); },
  uploadSummary: (file) => { if (IS_ADO) console.log(`##vso[task.uploadsummary]${path.resolve(file)}`); },
};

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

export function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

/** Resolve the Playwright CLI from the project's own node_modules (never a global install). */
export function resolvePlaywrightCli(projectDir) {
  const req = createRequire(path.join(path.resolve(projectDir), 'package.json'));
  for (const id of ['@playwright/test/cli', 'playwright/cli']) {
    try { return req.resolve(id); } catch { /* try next */ }
  }
  throw new Error(`Could not resolve the Playwright CLI from ${projectDir}. Was the dependency installation step successful?`);
}

export function playwrightVersion(projectDir) {
  const req = createRequire(path.join(path.resolve(projectDir), 'package.json'));
  for (const id of ['@playwright/test/package.json', 'playwright/package.json']) {
    try { return req(id).version; } catch { /* next */ }
  }
  return null;
}

export function versionAtLeast(v, min) {
  if (!v) return false;
  const a = v.split('.').map((n) => parseInt(n, 10) || 0);
  const b = min.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true;
    if ((a[i] || 0) < (b[i] || 0)) return false;
  }
  return true;
}

/** Spawn without a shell so regex/grep arguments are passed verbatim on every OS. */
export function run(cmd, args, { cwd, env, quiet = false, capture = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, env, stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit', shell: false });
    let stdout = '';
    let stderr = '';
    if (capture) {
      child.stdout.on('data', (d) => { stdout += d; });
      child.stderr.on('data', (d) => { stderr += d; if (!quiet) process.stderr.write(d); });
    }
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on('error', (err) => resolve({ code: 1, stdout, stderr: String(err) }));
  });
}

export function stripAnsi(s) {
  // eslint-disable-next-line no-control-regex
  return String(s ?? '').replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
}

export function escapeXml(s) {
  return stripAnsi(s)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\x22/g, '&quot;').replace(/\x27/g, '&apos;');
}

export const escapeHtml = escapeXml;

export function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

/**
 * Flatten a Playwright JSON-reporter report into one record per (project, file, title path).
 * Status mapping (initial run has retries=0, so 'flaky' cannot occur):
 *   expected   -> passed   (includes test.fail() tests that failed as expected)
 *   unexpected -> failed   (failed, timedOut, interrupted)
 *   skipped    -> skipped
 *   flaky      -> passed
 */
export function flattenReport(report) {
  const rootDir = report?.config?.rootDir || '';
  const tests = [];
  const walk = (suite, titles) => {
    const isFileSuite = titles.length === 0;
    const here = isFileSuite ? [] : [...titles.slice(1), suite.title].filter(Boolean);
    const nextTitles = isFileSuite ? [suite.title] : [...titles, suite.title];
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) {
        const results = t.results || [];
        const last = results[results.length - 1] || {};
        const status = t.status === 'expected' || t.status === 'flaky' ? 'passed'
          : t.status === 'skipped' ? 'skipped' : 'failed';
        const describePath = isFileSuite ? [] : here;
        const titlePath = [...describePath, spec.title];
        const project = t.projectName || t.projectId || '';
        tests.push({
          key: [project, spec.file, ...titlePath].join(' › '),
          project,
          file: spec.file,
          absFile: rootDir ? path.join(rootDir, spec.file) : spec.file,
          line: spec.line,
          column: spec.column,
          titlePath,
          title: spec.title,
          tags: spec.tags || [],
          status,
          rawStatus: last.status || t.status,
          duration: results.reduce((s, r) => s + (r.duration || 0), 0),
          error: (last.errors && last.errors[0] && (last.errors[0].message || last.errors[0].value))
            || (last.error && (last.error.message || last.error.value)) || '',
          stack: (last.error && last.error.stack) || '',
          executed: results.length > 0, // false = Playwright never started it (failed setup project, time limit)
          annotations: [...(t.annotations || []), ...(last.annotations || [])],
          attachments: (last.attachments || []).filter((x) => x && x.path).map((x) => ({ name: x.name, contentType: x.contentType, path: x.path })),
        });
      }
    }
    for (const child of suite.suites || []) walk(child, nextTitles);
  };
  for (const s of report.suites || []) walk(s, []);
  return { tests, rootDir, errors: report.errors || [] };
}

export function countStatuses(tests) {
  const c = { passed: 0, failed: 0, skipped: 0 };
  for (const t of tests) c[t.status]++;
  return c;
}
