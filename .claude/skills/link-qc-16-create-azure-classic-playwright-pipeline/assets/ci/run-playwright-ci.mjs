#!/usr/bin/env node
// Playwright CI orchestrator for the Azure DevOps Classic Build Pipeline.
//
// Phase 1  initial run of the selected module(s) with retries forced to 0
// Phase 2  initial failure rate = failed / (passed + failed) * 100   (skipped excluded, across the whole selection)
// Phase 3  retries allowed only when rate <= FailureRateThreshold
// Phase 4  rerun ONLY still-failing tests, up to RetryCount times
// Phase 5  consolidate: one final record per test -> junit-final.xml for the Tests tab
//
// A selection is made of one or more "units". A unit = one Playwright config + filters. Suites where every
// module has its own config (story configs with setup/cleanup projects) define "config" per module in
// modules.json, and "all": { "modules": [...] } runs those modules one after another (never in parallel).
//
// The threshold never changes the exit code. Exit codes:
//   0 = every executed test finally passed   1 = at least one test finally failed
//   2 = configuration / infrastructure error (bad input, missing variables, no results)
//
// Usage (run from the folder that contains package.json):
//   node <ci>/run-playwright-ci.mjs --environment "$(Environment)" --module "$(TestModule)" \
//     --retries "$(RetryCount)" --threshold "$(FailureRateThreshold)" \
//     [--config <default playwright config>] --modules <ci>/modules.json --env-map <ci>/env-map.json \
//     --results-dir "$(Common.TestResultsDirectory)/playwright" \
//     --report-dir "$(Build.ArtifactStagingDirectory)/playwright-report" \
//     [--hide-dotenv "Testing/.env,Testing/.env.local"] [--gate-result <path>]
//
// STORY RUN (never Production): when the pipeline variable QC_STORY_SPECS is set, the module is ignored and the named
// specs run as smoke -> smoke gate -> positive -> negative, without retries. The values are read from the environment,
// never from the command line (a queue-time value inside a script line could inject a command), and validated here:
//   QC_STORY_SPECS       spec files relative to this folder, comma-separated
//   QC_STORY_TCS         optional TC-IDs, comma-separated – only these run (a re-run of healed test cases)
//   QC_STORY_WORKERS     default 1
//   QC_STORY_SMOKE_GATE  failure % above which positive / negative do not start (default 30), or "off"
// final/summary.json then has kind "story". Extra exit code: 3 = the application did not answer from this agent.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  parseArgs, log, readJson, writeJson, rmrf, resolvePlaywrightCli, playwrightVersion, versionAtLeast,
  run, stripAnsi, escapeXml, escapeHtml, escapeRegex, flattenReport, countStatuses,
} from './lib/common.mjs';

const ENVIRONMENTS = ['Testing', 'Staging', 'Production'];
const args = parseArgs(process.argv.slice(2));
const cwd = process.cwd();
const cleanup = [];

function fail(msg) {
  log.error(msg);
  doCleanup();
  process.exit(2);
}

function doCleanup() {
  while (cleanup.length) {
    try { cleanup.pop()(); } catch (e) { log.warn(`Cleanup step failed: ${e.message}`); }
  }
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'unit';

// ---------------------------------------------------------------- inputs
function validateInputs() {
  const environment = String(args.environment ?? '').trim();
  const module = String(args.module ?? 'All').trim() || 'All';
  const retriesRaw = String(args.retries ?? '0').trim();
  const thresholdRaw = String(args.threshold ?? '0').trim();

  // Fail closed on unexpanded Azure DevOps macros such as "$(RetryCount)".
  for (const [n, v] of Object.entries({ environment, module, retriesRaw, thresholdRaw })) {
    if (/^\$\(.+\)$/.test(v)) fail(`Pipeline variable for '${n}' is not defined (received the literal ${v}).`);
  }
  const envMatch = ENVIRONMENTS.find((e) => e.toLowerCase() === environment.toLowerCase());
  if (!envMatch) fail(`Environment must be one of ${ENVIRONMENTS.join(', ')} (received '${environment}').`);
  if (!/^\d+$/.test(retriesRaw)) fail(`RetryCount must be a whole number >= 0 (received '${retriesRaw}').`);
  const retries = parseInt(retriesRaw, 10);
  if (retries > 10) fail(`RetryCount ${retries} is above the supported maximum of 10.`);
  const threshold = Number(thresholdRaw);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
    fail(`FailureRateThreshold must be a number between 0 and 100 (received '${thresholdRaw}').`);
  }
  if (!args['results-dir'] || !args['report-dir']) fail('--results-dir and --report-dir are required.');
  return {
    environment: envMatch, module, retries, threshold,
    configFile: args.config ? path.resolve(cwd, args.config) : null,
    modulesFile: path.resolve(cwd, args.modules || 'ci/modules.json'),
    envMapFile: args['env-map'] ? path.resolve(cwd, args['env-map']) : null,
    resultsDir: path.resolve(args['results-dir']),
    reportDir: path.resolve(args['report-dir']),
    hideDotenv: args['hide-dotenv'] ? String(args['hide-dotenv']).split(',').map((s) => s.trim()).filter(Boolean).map((p) => path.resolve(cwd, p)) : [],
    gateResult: args['gate-result'] ? path.resolve(args['gate-result']) : null,
  };
}

// ---------------------------------------------------------------- module selection
/** Returns { name, units[] }. Exported logic is mirrored in production-safety-scan.mjs (selectUnits). */
function resolveSelection(name, modulesFile, defaultConfig) {
  if (!fs.existsSync(modulesFile)) fail(`Module map not found: ${modulesFile}`);
  const map = readJson(modulesFile);
  const modules = map.modules || {};
  const fallbackConfig = defaultConfig || (map.defaultConfig ? path.resolve(cwd, map.defaultConfig) : null);
  // A module is one unit, or – with "stages" – several units run in order with the module's config/workers
  // (setup → tests → cleanup projects that have no Playwright dependencies between them).
  // Stages with "afterRetries": true (cleanup) run after the retry phase so reruns still find their test data.
  const unitsOf = (key, spec) => {
    const config = spec.config ? path.resolve(cwd, spec.config) : fallbackConfig;
    if (!config) fail(`Module '${key}' has no "config" and no default config was given (--config or modules.json "defaultConfig").`);
    if (!fs.existsSync(config)) fail(`Playwright config for module '${key}' not found: ${config}`);
    const base = { config, paths: spec.paths, projects: spec.projects, grep: spec.grep, grepInvert: spec.grepInvert, workers: spec.workers };
    if (!Array.isArray(spec.stages) || !spec.stages.length) return [{ name: key, module: key, ...base, afterRetries: false }];
    return spec.stages.map((st, i) => ({
      ...base, ...Object.fromEntries(Object.entries(st).filter(([k]) => ['paths', 'projects', 'grep', 'grepInvert', 'workers'].includes(k))),
      name: `${key}/${st.name || `stage-${i + 1}`}`, module: key, afterRetries: st.afterRetries === true,
    }));
  };
  const find = (n) => Object.keys(modules).find((k) => k.toLowerCase() === String(n).toLowerCase());
  if (name.toLowerCase() === 'all') {
    const all = map.all || {};
    if (Array.isArray(all.modules) && all.modules.length) {
      const units = all.modules.flatMap((n) => {
        const k = find(n);
        if (!k) fail(`modules.json "all.modules" lists unknown module '${n}'.`);
        return unitsOf(k, modules[k]);
      });
      return { name: 'All', units };
    }
    return { name: 'All', units: unitsOf('All', all) };
  }
  const key = find(name);
  if (!key) fail(`Invalid TestModule '${name}'. Valid values: All, ${Object.keys(modules).join(', ')}`);
  return { name: key, units: unitsOf(key, modules[key]) };
}

function unitCliArgs(u) {
  const a = [];
  for (const p of u.paths || []) a.push(p);
  for (const p of u.projects || []) a.push('--project', p);
  if (u.grep) a.push('--grep', u.grep);
  if (u.grepInvert) a.push('--grep-invert', u.grepInvert);
  if (u.workers) a.push('--workers', String(u.workers));
  return a;
}

// ---------------------------------------------------------------- environment variables
function buildChildEnv(environment, envMapFile) {
  const env = { ...process.env };
  if (!envMapFile) return env;
  if (!fs.existsSync(envMapFile)) fail(`Environment variable map not found: ${envMapFile}`);
  const map = readJson(envMapFile);
  const missing = [];
  const lookup = (name) => {
    if (process.env[name] !== undefined && process.env[name] !== '') return process.env[name];
    const adoName = name.toUpperCase().replace(/[.\s-]/g, '_');
    if (process.env[adoName] !== undefined && process.env[adoName] !== '') return process.env[adoName];
    return undefined;
  };
  for (const [target, spec] of Object.entries(map.variables || {})) {
    const source = (spec.source && (spec.source[environment] || spec.source.default)) || target;
    const value = lookup(source);
    if (value === undefined) {
      if (spec.required !== false) missing.push(`${target} (expected pipeline/group variable '${source}')`);
      continue;
    }
    env[target] = value;
  }
  if (missing.length) {
    fail(`Missing required variables for environment '${environment}' (names only):\n  - ${missing.join('\n  - ')}\n`
      + 'Secret variables must be mapped explicitly in the task "Environment Variables" section.');
  }
  // Fixed, non-secret run settings (e.g. PW_HEADLESS=1). Never credentials.
  for (const [k, v] of Object.entries(map.constants || {})) env[k] = String(v);
  log.info(`Loaded ${Object.keys(map.variables || {}).length} mapped variable name(s) from Azure DevOps for '${environment}'`
    + `${Object.keys(map.constants || {}).length ? ` and ${Object.keys(map.constants).length} constant(s) (${Object.keys(map.constants).join(', ')})` : ''}. Values are not printed.`);
  return env;
}

function hideDotenv(files) {
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const hidden = `${file}.ci-disabled`;
    fs.renameSync(file, hidden);
    cleanup.push(() => fs.existsSync(hidden) && fs.renameSync(hidden, file));
    log.info(`Local env file '${path.relative(cwd, file)}' disabled for this run so only Azure DevOps values are used.`);
  }
}

// ---------------------------------------------------------------- production guard
function verifyProductionGate(cfg) {
  if (cfg.environment !== 'Production') return;
  if (!cfg.gateResult || !fs.existsSync(cfg.gateResult)) {
    fail('Production run blocked: no production gate result found. The Production Safety Gate task must run and succeed first.');
  }
  const g = readJson(cfg.gateResult);
  const commit = process.env.BUILD_SOURCEVERSION || '';
  if (g.authorized !== true) fail('Production run blocked: production gate did not authorize this run.');
  if (String(g.module).toLowerCase() !== cfg.module.toLowerCase()) fail('Production run blocked: gate was evaluated for a different module.');
  if (commit && g.commit && g.commit !== commit) fail('Production run blocked: gate was evaluated for a different commit.');
  if (process.env.BUILD_BUILDID && g.buildId && String(g.buildId) !== process.env.BUILD_BUILDID) {
    fail('Production run blocked: gate result belongs to another pipeline run.');
  }
  log.info('Production safety gate result verified for this run.');
}

// ---------------------------------------------------------------- wrapper config
// Imports the existing config untouched, keeps its reporters, redirects the html reporter
// per run, appends json + junit reporters, and forces retries = 0.
const wrappers = new Map();
function wrapperFor(configFile) {
  if (wrappers.has(configFile)) return wrappers.get(configFile);
  const dir = path.dirname(configFile);
  const base = path.basename(configFile);
  const isTs = /\.(c|m)?tsx?$/.test(base);
  const importPath = isTs ? `./${base.replace(/\.(c|m)?tsx?$/, '')}` : `./${base}`;
  const wrapper = path.join(dir, `playwright.ci-wrapper.${crypto.randomBytes(3).toString('hex')}.config.${isTs ? 'ts' : 'mjs'}`);
  const src = `${isTs ? '// @ts-nocheck\n' : ''}// Generated by run-playwright-ci.mjs for one pipeline run. Safe to delete.
import baseImport from '${importPath}';
const base = (baseImport && baseImport.default) ? baseImport.default : baseImport;
const runDir = process.env.PW_CI_RUN_DIR;
const join = (...p) => p.join('/').replace(/\\\\/g, '/');
function normalize(r) {
  if (!r) return [[process.env.CI ? 'dot' : 'list']];
  if (typeof r === 'string') return [[r]];
  return r.map((x) => (typeof x === 'string' ? [x] : x));
}
const reporters = normalize(base.reporter)
  .filter(([name]) => name !== 'blob' && name !== 'json' && name !== 'junit')
  .map(([name, opts]) => (name === 'html'
    ? ['html', { ...(opts || {}), outputFolder: join(runDir, 'html'), open: 'never' }]
    : [name, opts]));
if (!reporters.some(([n]) => n === 'html')) {
  reporters.push(['html', { outputFolder: join(runDir, 'html'), open: 'never' }]);
}
reporters.push(['json', { outputFile: join(runDir, 'results.json') }]);
reporters.push(['junit', { outputFile: join(runDir, 'junit.xml') }]);
const projects = Array.isArray(base.projects)
  ? base.projects.map((p) => ({ ...p, retries: 0 }))
  : base.projects;
export default {
  ...base,
  retries: 0,
  projects,
  reporter: reporters,
  outputDir: join(runDir, 'test-results'),
};
`;
  fs.writeFileSync(wrapper, src);
  cleanup.push(() => fs.existsSync(wrapper) && fs.unlinkSync(wrapper));
  wrappers.set(configFile, wrapper);
  return wrapper;
}

// ---------------------------------------------------------------- run one phase
async function runPhase({ label, runDir, unit, cli, extraArgs, env, seedLastRun }) {
  rmrf(runDir);
  fs.mkdirSync(runDir, { recursive: true });
  if (seedLastRun) {
    fs.mkdirSync(path.join(runDir, 'test-results'), { recursive: true });
    fs.copyFileSync(seedLastRun, path.join(runDir, 'test-results', '.last-run.json'));
  }
  const cliArgs = [cli, 'test', '--config', wrapperFor(unit.config), '--retries=0', ...extraArgs];
  log.info(`> playwright test ${cliArgs.slice(2).map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(' ')}`);
  const res = await run(process.execPath, cliArgs, { cwd, env: { ...env, PW_CI_RUN_DIR: runDir } });
  const jsonFile = path.join(runDir, 'results.json');
  if (!fs.existsSync(jsonFile)) {
    return { label, runDir, unit: unit.name, exitCode: res.code, report: null, error: `${label}: Playwright produced no JSON results (exit code ${res.code}).` };
  }
  const report = readJson(jsonFile);
  return { label, runDir, unit: unit.name, exitCode: res.code, report, flat: flattenReport(report) };
}

function findLastRunFile(dir) {
  if (!fs.existsSync(dir)) return null;
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isFile() && e.name === '.last-run.json') return p;
      if (e.isDirectory()) stack.push(p);
    }
  }
  return null;
}

/** Build CLI filters that select exactly the given failed tests (location + project + title). */
function targetedArgs(targets, unit) {
  const byProject = new Map();
  for (const t of targets) {
    if (!byProject.has(t.project)) byProject.set(t.project, []);
    byProject.get(t.project).push(t);
  }
  const groups = [];
  for (const [project, list] of byProject) {
    const locs = [...new Set(list.map((t) => {
      const rel = path.relative(cwd, t.absFile).split(path.sep).join('/');
      return `${escapeRegex(rel)}:${t.line}`;
    }))];
    const titles = [...new Set(list.map((t) => escapeRegex(t.titlePath.join(' '))))];
    const a = [...locs];
    if (project) a.push('--project', project);
    a.push('--grep', titles.join('|'));
    if (unit.workers) a.push('--workers', String(unit.workers));
    groups.push(a);
  }
  return groups;
}

// ---------------------------------------------------------------- consolidation + outputs
function buildJUnit(finals, title, multiUnit) {
  const byFile = new Map();
  for (const t of finals) {
    const k = `${multiUnit ? `${t.unit} | ` : ''}${t.project ? `[${t.project}] ` : ''}${t.file}`;
    if (!byFile.has(k)) byFile.set(k, []);
    byFile.get(k).push(t);
  }
  const fin = (list) => countStatuses(list.map((t) => ({ status: t.finalStatus })));
  const total = fin(finals);
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites name="${escapeXml(title)}" tests="${finals.length}" failures="${total.failed}" skipped="${total.skipped}" errors="0">\n`;
  for (const [suite, list] of byFile) {
    const c = fin(list);
    const time = list.reduce((s, t) => s + t.finalDuration, 0) / 1000;
    xml += `  <testsuite name="${escapeXml(suite)}" tests="${list.length}" failures="${c.failed}" skipped="${c.skipped}" errors="0" time="${time.toFixed(3)}">\n`;
    for (const t of list) {
      xml += `    <testcase name="${escapeXml(t.titlePath.join(' › '))}" classname="${escapeXml(suite)}" time="${(t.finalDuration / 1000).toFixed(3)}">\n`;
      xml += '      <properties>\n';
      xml += `        <property name="initialStatus" value="${t.initialStatus}"/>\n`;
      xml += `        <property name="retryAttempts" value="${t.attempts.length - 1}"/>\n`;
      xml += `        <property name="finalStatus" value="${t.finalStatus}"/>\n`;
      xml += '      </properties>\n';
      if (t.finalStatus === 'failed') {
        const msg = (t.lastError || 'Test failed').split('\n')[0].slice(0, 500);
        xml += `      <failure message="${escapeXml(msg)}" type="${escapeXml(t.lastRawStatus || 'failed')}">${escapeXml(t.lastError || '')}${t.lastStack ? `\n${escapeXml(t.lastStack)}` : ''}</failure>\n`;
      } else if (t.finalStatus === 'skipped') {
        xml += '      <skipped/>\n';
      }
      const history = t.attempts.map((a) => `${a.label}: ${a.status}`).join(' | ');
      xml += `      <system-out>${escapeXml(`Execution history: ${history}${t.flaky ? ' (passed on retry - flaky)' : ''}`)}</system-out>\n`;
      xml += '    </testcase>\n';
    }
    xml += '  </testsuite>\n';
  }
  xml += '</testsuites>\n';
  return xml;
}

function buildReportIndex(summary, finals, phases) {
  const rows = finals.map((t) => `<tr class="${t.finalStatus}"><td>${escapeHtml(t.unit)}</td><td>${escapeHtml(t.project)}</td><td>${escapeHtml(t.file)}</td><td>${escapeHtml(t.titlePath.join(' › '))}</td><td>${t.initialStatus}</td><td>${t.attempts.length - 1}</td><td><b>${t.finalStatus}${t.flaky ? ' (flaky)' : ''}</b></td></tr>`).join('\n');
  const links = phases.map((p) => (p.htmlRel
    ? `<li><a href="${escapeHtml(p.htmlRel)}/index.html">${escapeHtml(p.label)} – Playwright HTML report</a></li>`
    : `<li>${escapeHtml(p.label)} – no HTML report produced</li>`)).join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Playwright run summary</title>
<style>body{font-family:system-ui,Segoe UI,sans-serif;margin:24px;color:#222}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:4px 8px;font-size:13px;text-align:left}tr.failed td{background:#fdecea}tr.skipped td{background:#f4f4f4}code{background:#f2f2f2;padding:1px 4px}</style></head><body>
<h1>Playwright run summary</h1>
<p>Environment <code>${escapeHtml(summary.environment)}</code> · Module <code>${escapeHtml(summary.module)}</code> · RetryCount <code>${summary.retryCount}</code> · FailureRateThreshold <code>${summary.failureRateThreshold}%</code></p>
<p>Initial: ${summary.initial.passed} passed, ${summary.initial.failed} failed, ${summary.initial.skipped} skipped · Initial failure rate <b>${summary.initialFailureRate}%</b> · Retry decision: <b>${escapeHtml(summary.retryDecision)}</b></p>
<p>Final: ${summary.final.passed} passed (${summary.flaky} after retry), ${summary.final.failed} failed, ${summary.final.skipped} skipped</p>
<h2>Reports</h2><ul>${links}</ul>
<h2>Final status per test</h2><table><tr><th>Module</th><th>Project</th><th>File</th><th>Test</th><th>Initial</th><th>Retries</th><th>Final</th></tr>${rows}</table>
</body></html>`;
}

// ---------------------------------------------------------------- story run
const STORY_STAGE_LIMIT_MS = 35 * 60 * 1000; // per stage, so one hung test cannot use up the job and lose every result
const TAG_END = '(?![A-Za-z0-9_-])';

/** The story selection from the environment, or null for a module run. Anything unexpected stops the run. */
function storyFromEnv() {
  const get = (n) => { const v = String(process.env[n] ?? '').trim(); return /^\$\(.*\)$/.test(v) ? '' : v; };
  const list = (v) => v.split(',').map((s) => s.trim()).filter(Boolean);
  const specs = list(get('QC_STORY_SPECS'));
  const tcs = list(get('QC_STORY_TCS'));
  if (!specs.length) { if (tcs.length) fail('QC_STORY_TCS is set without QC_STORY_SPECS.'); return null; }
  for (const s of specs) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9_./-]*\.(spec|test)\.[cm]?[jt]sx?$/.test(s) || s.split('/').includes('..')) fail('QC_STORY_SPECS holds a value that is not a spec file of this project.');
    if (!fs.existsSync(path.resolve(cwd, s))) fail(`Story spec not found on this branch: ${s}`);
  }
  if (tcs.some((t) => !/^TC-[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(t))) fail('QC_STORY_TCS holds a value that is not a TC-ID.');
  const workers = get('QC_STORY_WORKERS') || '1';
  if (!/^[1-9]\d?$/.test(workers)) fail('QC_STORY_WORKERS must be a whole number from 1 to 99.');
  const gate = (get('QC_STORY_SMOKE_GATE') || '30').toLowerCase();
  if (gate !== 'off' && !(/^\d{1,3}$/.test(gate) && Number(gate) <= 100)) fail('QC_STORY_SMOKE_GATE must be 0-100 or "off".');
  return { specs, tcs, workers: Number(workers), gate: gate === 'off' ? null : Number(gate) };
}

/** Does the application answer from this machine? Any HTTP answer except 502 / 503 / 504 counts, a certificate problem too. */
async function probeApplication(url) {
  if (!/^https?:\/\//i.test(url || '')) return { checked: false, ok: true, reason: 'no base URL variable to check' };
  if (process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy) return { checked: false, ok: true, reason: 'the agent uses a proxy' };
  let reason = '';
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => { setTimeout(r, Number(process.env.QC_STORY_PROBE_PAUSE_MS || 10000)); });
    try {
      const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
      if (![502, 503, 504].includes(res.status)) return { checked: true, ok: true, reason: `HTTP ${res.status}` };
      reason = `HTTP ${res.status}`;
    } catch (e) {
      const code = String((e.cause && e.cause.code) || e.name || 'no answer');
      if (/CERT|SELF_SIGNED|TLS|UNABLE_TO/i.test(code)) return { checked: true, ok: true, reason: code };
      reason = code;
    }
  }
  return { checked: true, ok: false, reason };
}

async function runStory(cfg, story) {
  if (cfg.environment === 'Production') fail('A story run is never allowed on Production – use a module run behind the Production Safety Gate.');
  const map = fs.existsSync(cfg.modulesFile) ? readJson(cfg.modulesFile) : {};
  const config = cfg.configFile || path.resolve(cwd, map.defaultConfig || 'playwright.config.ts');
  if (!fs.existsSync(config)) fail(`Playwright config not found: ${config}`);
  log.info(`Story run              : ${story.specs.join(', ')}${story.tcs.length ? ` – only ${story.tcs.join(', ')}` : ''}`);
  log.info(`Workers / smoke gate   : ${story.workers} / ${story.gate === null ? 'off' : `${story.gate}%`}`);
  const env = buildChildEnv(cfg.environment, cfg.envMapFile);
  env.CI = env.CI || 'true';
  const envMap = cfg.envMapFile ? readJson(cfg.envMapFile) : {};
  // The results become an artifact, where Azure DevOps masks nothing: a secret's value never reaches the error text.
  const secrets = Object.entries(envMap.variables || {}).filter(([, s]) => s.secret).map(([n]) => env[n]).filter((v) => v && v.length >= 4);
  const mask = (s) => secrets.reduce((t, v) => t.split(v).join('***'), stripAnsi(s));

  rmrf(cfg.resultsDir);
  rmrf(cfg.reportDir);
  fs.mkdirSync(cfg.reportDir, { recursive: true });
  const finalDir = path.join(cfg.resultsDir, 'final');
  const stages = [];
  const tests = [];
  const infraErrors = [];
  const phases = [];
  const finals = [];
  const finish = (outcome, reason, code) => {
    const count = (list) => ({ passed: 0, failed: 0, skipped: 0, notRun: 0, ...list.reduce((c, t) => { const k = { PASS: 'passed', FAIL: 'failed', SKIP: 'skipped', NOT_RUN: 'notRun' }[t.status]; c[k] = (c[k] || 0) + 1; return c; }, {}) });
    for (const s of stages) Object.assign(s, count(tests.filter((t) => t.stage === s.name)));
    const totals = count(tests);
    writeJson(path.join(finalDir, 'summary.json'), {
      kind: 'story', schema: 'qc-story-run/1', outcome, reason: reason || null, environment: cfg.environment, specs: story.specs, onlyTcs: story.tcs,
      workers: story.workers, smokeGate: story.gate, totals, stages, tests, infraErrors: infraErrors.map(mask), playwrightVersion: playwrightVersion(cwd),
      commit: process.env.BUILD_SOURCEVERSION || null, branch: process.env.BUILD_SOURCEBRANCH || null, buildId: process.env.BUILD_BUILDID || null,
    });
    for (const p of phases) {
      const html = path.join(p.runDir, 'html');
      if (fs.existsSync(path.join(html, 'index.html'))) fs.cpSync(html, path.join(cfg.reportDir, path.basename(p.runDir)), { recursive: true });
    }
    fs.writeFileSync(path.join(cfg.reportDir, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Story run</title><h1>Story run – ${escapeHtml(outcome)}</h1><p>${escapeHtml(reason || '')}</p><p>${totals.passed} passed, ${totals.failed} failed, ${totals.skipped} skipped, ${totals.notRun} not run</p><ul>${phases.map((p) => `<li><a href="${path.basename(p.runDir)}/index.html">${path.basename(p.runDir)}</a></li>`).join('')}</ul>`);
    log.setVar('PW_REPORT_READY', 'true');
    if (finals.length) {
      fs.writeFileSync(path.join(finalDir, 'junit-final.xml'), buildJUnit(finals, `Playwright ${cfg.environment} story`, true));
      log.setVar('PW_RESULTS_READY', 'true');
    }
    log.section(`Story run: ${outcome}`);
    log.info(`${totals.passed} passed, ${totals.failed} failed, ${totals.skipped} skipped, ${totals.notRun} not run${reason ? ` – ${reason}` : ''}`);
    for (const e of infraErrors) log.error(mask(e));
    doCleanup();
    process.exitCode = code; // not process.exit(): exiting right after a fetch crashes Node on Windows
  };

  const probe = await probeApplication(env[envMap.baseUrlVariable || 'BASE_URL']);
  log.info(`Application check      : ${probe.checked ? (probe.ok ? 'answers' : 'NO ANSWER') : 'not checked'} (${probe.reason})`);
  if (!probe.ok) {
    log.error('The application did not answer from this agent. If it needs a VPN, check the machine-wide VPN of the agent machine.');
    finish('environment_unreachable', `the application did not answer from the agent (${probe.reason}) – VPN?`, 3);
    return;
  }
  hideDotenv(cfg.hideDotenv);
  const cli = resolvePlaywrightCli(cwd);
  const only = story.tcs.length ? `(?=[\\s\\S]*[\\[,]\\s*(?:${story.tcs.join('|')})\\s*[,\\]])` : '';
  const stageGrep = (tag) => `^(?=[\\s\\S]*${tag}${TAG_END})${only}`;
  const plan = [{ name: 'smoke', tag: '@smoke' }, { name: 'positive', tag: '@positive', invert: true }, { name: 'negative', tag: '@negative', invert: true }];
  let closed = null;
  for (const st of plan) {
    if (closed) { stages.push({ name: st.name, state: 'not started' }); continue; }
    log.section(`Story run – ${st.name}`);
    const extraArgs = [...story.specs.map(escapeRegex), '--grep', stageGrep(st.tag), ...(st.invert ? ['--grep-invert', `@smoke${TAG_END}`] : []),
      '--workers', String(story.workers), `--global-timeout=${STORY_STAGE_LIMIT_MS}`, '--pass-with-no-tests'];
    const r = await runPhase({ label: st.name, runDir: path.join(cfg.resultsDir, st.name), unit: { name: st.name, config }, cli, extraArgs, env });
    phases.push(r);
    const mine = r.report ? r.flat.tests.filter((t) => /\[[^\]]*TC-[^\]]*\]/.test(t.title)) : [];
    if (!r.report) infraErrors.push(r.error);
    else for (const e of r.flat.errors) { const m = String(e.message || e.value || '').split('\n')[0]; if (!/no tests found/i.test(m)) infraErrors.push(`${st.name}: ${m}`); }
    // a failed setup test (sign-in) has no TC-ID: it is named as the reason its dependants did not run
    const broken = r.report ? r.flat.tests.filter((t) => !mine.includes(t) && t.status === 'failed') : [];
    for (const b of broken) infraErrors.push(`${st.name}: ${b.title} failed – ${b.error.split('\n')[0]}`);
    for (const t of mine) {
      const status = !t.executed || t.rawStatus === 'interrupted' ? 'NOT_RUN' : t.status === 'passed' ? 'PASS' : t.status === 'skipped' ? 'SKIP' : 'FAIL';
      const note = (t.annotations.find((x) => /^(skip|fixme)$/i.test(x.type || '')) || {}).description || null;
      const error = status === 'FAIL' ? mask(t.error).slice(0, 4000) : null;
      const rel = (p) => path.relative(cfg.resultsDir, p).split(path.sep).join('/');
      const files = t.attachments.filter((x) => fs.existsSync(x.path) && !rel(x.path).startsWith('..'));
      tests.push({
        tc: (/TC-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/.exec(t.title) || [null])[0], title: t.titlePath.join(' › '), file: t.file, line: t.line, project: t.project, stage: st.name, status,
        reason: status === 'SKIP' ? note : status === 'NOT_RUN' ? (broken.length ? `the setup test failed: ${broken[0].title}` : 'not started before the stage ended') : null,
        durationMs: t.duration, error, screenshots: files.filter((x) => /^image\//.test(x.contentType || '')).map((x) => rel(x.path)),
        trace: (files.filter((x) => x.name === 'trace').map((x) => rel(x.path)))[0] || null,
      });
      finals.push({ ...t, unit: st.name, initialStatus: t.status, finalStatus: status === 'NOT_RUN' ? 'skipped' : t.status, finalDuration: t.duration, attempts: [{ label: 'run', status: t.status }], lastError: mask(t.error), lastStack: mask(t.stack), lastRawStatus: t.rawStatus });
    }
    stages.push({ name: st.name, state: r.report ? 'finished' : 'no results' });
    if (st.name === 'smoke' && story.gate !== null) {
      const ran = mine.filter((t) => t.executed && t.status !== 'skipped');
      const bad = ran.filter((t) => t.status === 'failed').length;
      if (!ran.length) closed = 'smoke gate closed: no smoke test gave a verdict';
      else if (bad * 100 > story.gate * ran.length) closed = `smoke gate closed: ${bad} of ${ran.length} smoke tests failed (${(bad / ran.length * 100).toFixed(0)}% > ${story.gate}%)`;
      if (closed) log.warn(closed);
    }
  }
  if (!tests.length && !closed && !infraErrors.length) infraErrors.push('No test of the story matched the selection (specs, TC-IDs, @smoke / @positive / @negative tags).');
  if ((!tests.length && !closed) || stages.some((s) => s.state === 'no results')) { finish('error', infraErrors[0], 2); return; }
  finish(closed ? 'smoke_gate_closed' : 'completed', closed, tests.some((t) => t.status === 'FAIL') || closed ? 1 : infraErrors.length ? 2 : 0);
}

// ---------------------------------------------------------------- main
async function main() {
  const cfg = validateInputs();
  const story = storyFromEnv();
  if (story) { await runStory(cfg, story); return; }
  log.section('Playwright CI – configuration');
  log.info(`Environment            : ${cfg.environment}`);
  log.info(`TestModule             : ${cfg.module}`);
  log.info(`RetryCount             : ${cfg.retries}`);
  log.info(`FailureRateThreshold   : ${cfg.threshold}% (retry eligibility only – never a pass/fail gate)`);

  if (cfg.configFile && !fs.existsSync(cfg.configFile)) fail(`Playwright config not found: ${cfg.configFile}`);
  const sel = resolveSelection(cfg.module, cfg.modulesFile, cfg.configFile);
  const multi = sel.units.length > 1;
  for (const u of sel.units) {
    log.info(`Unit '${u.name}'${' '.repeat(Math.max(0, 14 - u.name.length))}: config ${path.relative(cwd, u.config)} ${JSON.stringify({ paths: u.paths, projects: u.projects, grep: u.grep, grepInvert: u.grepInvert, workers: u.workers })}`);
  }
  cfg.module = sel.name;
  verifyProductionGate(cfg);

  const env = buildChildEnv(cfg.environment, cfg.envMapFile);
  env.CI = env.CI || 'true';
  hideDotenv(cfg.hideDotenv);

  const cli = resolvePlaywrightCli(cwd);
  const pwVersion = playwrightVersion(cwd);
  log.info(`Playwright version     : ${pwVersion || 'unknown'}`);

  rmrf(cfg.resultsDir);
  rmrf(cfg.reportDir);
  fs.mkdirSync(cfg.reportDir, { recursive: true });
  log.setVar('PW_REPORT_READY', 'true');
  const infraErrors = [];
  const phases = [];
  const unitDir = (phase, u) => (multi ? path.join(cfg.resultsDir, phase, slug(u.name)) : path.join(cfg.resultsDir, phase));

  // Phase 1 ------------------------------------------------------------
  log.section('Phase 1 – initial execution (retries = 0)');
  const records = new Map();
  const prevRunDir = new Map();
  const runUnitOnce = async (u, phase, labelPrefix) => {
    if (multi) log.info(`--- ${u.name}`);
    const r = await runPhase({ label: `${labelPrefix}${multi ? ` – ${u.name}` : ''}`, runDir: unitDir(phase, u), unit: u, cli, extraArgs: unitCliArgs(u), env });
    phases.push(r);
    if (!r.report) { infraErrors.push(r.error); return; }
    prevRunDir.set(u.name, r.runDir);
    for (const e of r.flat.errors) infraErrors.push(`${r.label}: ${String(e.message || e.value || '').split('\n')[0]}`);
    for (const t of r.flat.tests) {
      const key = `${u.name} › ${t.key}`;
      records.set(key, {
        ...t, key, unit: u.name, initialStatus: t.status, finalStatus: t.status, flaky: false, afterRetries: u.afterRetries,
        attempts: [{ label: 'initial', status: t.status }],
        finalDuration: t.duration, lastError: t.error, lastStack: t.stack, lastRawStatus: t.rawStatus,
      });
    }
  };
  const mainUnits = sel.units.filter((u) => !u.afterRetries);
  const lateUnits = sel.units.filter((u) => u.afterRetries);
  for (const u of mainUnits) await runUnitOnce(u, 'initial', 'Initial run');
  if (!phases.some((p) => p.report)) fail(`No initial results were produced:\n  - ${infraErrors.join('\n  - ')}`);
  const ic = countStatuses([...records.values()]);

  // Phase 2 ------------------------------------------------------------
  log.section('Phase 2 – initial failure rate');
  const completed = ic.passed + ic.failed;
  const rate = completed === 0 ? 0 : (ic.failed / completed) * 100;
  const rateText = rate.toFixed(2);
  log.info(`Initial results        : ${ic.passed} passed, ${ic.failed} failed, ${ic.skipped} skipped (completed = ${completed})`);
  log.info(`Initial failure rate   : ${ic.failed} / ${completed} × 100 = ${rateText}%`);
  if (completed === 0) log.warn('No tests completed (passed + failed = 0). Failure rate treated as 0% and nothing is eligible for retry.');

  // Phase 3 ------------------------------------------------------------
  log.section('Phase 3 – retry eligibility');
  // Integer-safe comparison: failed*100 <= threshold*completed  (avoids float edge cases at exactly 10%)
  const withinThreshold = completed === 0 || ic.failed * 100 <= cfg.threshold * completed + 1e-9;
  let decision;
  if (ic.failed === 0) decision = 'No retries needed (no initial failures)';
  else if (cfg.retries === 0) decision = 'No retries (RetryCount = 0)';
  else if (!withinThreshold) decision = `Retries skipped: initial failure rate ${rateText}% is greater than threshold ${cfg.threshold}%`;
  else decision = `Retries allowed: initial failure rate ${rateText}% is less than or equal to threshold ${cfg.threshold}%`;
  log.info(decision);
  log.setVar('PW_INITIAL_FAILURE_RATE', rateText);
  log.setVar('PW_RETRY_DECISION', decision);

  // Phase 4 ------------------------------------------------------------
  const retryAllowed = ic.failed > 0 && cfg.retries > 0 && withinThreshold;
  if (retryAllowed) {
    const useLastFailed = versionAtLeast(pwVersion, '1.44.0') && args['no-last-failed'] !== 'true';
    for (let attempt = 1; attempt <= cfg.retries; attempt++) {
      const allTargets = [...records.values()].filter((r) => r.finalStatus === 'failed');
      if (!allTargets.length) break;
      log.section(`Phase 4 – retry attempt ${attempt} of ${cfg.retries} (${allTargets.length} failed test(s))`);
      for (const u of mainUnits) {
        const targets = allTargets.filter((t) => t.unit === u.name);
        if (!targets.length) continue;
        for (const t of targets) log.info(`  ↻ ${t.key}`);
        const label = `Retry ${attempt}${multi ? ` – ${u.name}` : ''}`;
        const runDir = unitDir(`retry-${attempt}`, u);
        const targetKeys = new Set(targets.map((t) => t.key));
        let flatTests = null;

        if (useLastFailed) {
          const lastRun = findLastRunFile(path.join(prevRunDir.get(u.name) || '', 'test-results'));
          if (lastRun) {
            // Seed the new run's output folder with the previous run's failure list (exact test ids).
            const p = await runPhase({ label, runDir, unit: u, cli, extraArgs: ['--last-failed', ...unitCliArgs(u)], env, seedLastRun: lastRun });
            if (p.report) { phases.push(p); flatTests = p.flat.tests; } else log.warn(`${label}: --last-failed produced no results (exit ${p.exitCode}); falling back to explicit test selection.`);
          } else log.warn(`${label}: no .last-run.json found; using explicit test selection.`);
        }
        if (!flatTests) {
          const groups = targetedArgs(targets, u);
          flatTests = [];
          let g = 0;
          for (const extra of groups) {
            g++;
            const sub = await runPhase({ label: `${label}${groups.length > 1 ? ` (group ${g})` : ''}`, runDir: groups.length > 1 ? path.join(runDir, `g${g}`) : runDir, unit: u, cli, extraArgs: extra, env });
            phases.push(sub);
            if (!sub.report) { infraErrors.push(sub.error); continue; }
            flatTests.push(...sub.flat.tests);
          }
        }

        const seen = new Set();
        for (const ft of flatTests) {
          const key = `${u.name} › ${ft.key}`;
          if (!targetKeys.has(key) || seen.has(key)) continue; // dependencies (setup projects) and non-targets are ignored
          seen.add(key);
          const r = records.get(key);
          r.attempts.push({ label: `retry-${attempt}`, status: ft.status });
          r.finalDuration = ft.duration;
          if (ft.status === 'passed') {
            r.finalStatus = 'passed'; r.flaky = true; r.lastError = ''; r.lastStack = '';
          } else if (ft.status === 'failed') {
            r.lastError = ft.error; r.lastStack = ft.stack; r.lastRawStatus = ft.rawStatus;
          }
          // a test that becomes 'skipped' on retry keeps its failed status (it never passed)
        }
        for (const k of targetKeys) if (!seen.has(k)) log.warn(`Retry target was not executed in ${label}: ${k} (status stays failed).`);
        prevRunDir.set(u.name, runDir);
      }
    }
  } else {
    log.section('Phase 4 – retry execution skipped');
    log.info(decision);
  }

  // Phase 4b – cleanup stages, after any reruns (once; never retried; not part of the failure rate) ----
  if (lateUnits.length) {
    log.section(`Phase 4b – cleanup stage(s) after retries (${lateUnits.map((u) => u.name).join(', ')})`);
    for (const u of lateUnits) await runUnitOnce(u, 'cleanup', 'Cleanup');
  }

  // Phase 5 ------------------------------------------------------------
  log.section('Phase 5 – consolidating final results');
  const finals = [...records.values()];
  const fc = countStatuses(finals.map((f) => ({ status: f.finalStatus })));
  const flaky = finals.filter((f) => f.flaky).length;
  const finalDir = path.join(cfg.resultsDir, 'final');
  fs.mkdirSync(finalDir, { recursive: true });
  fs.writeFileSync(path.join(finalDir, 'junit-final.xml'), buildJUnit(finals, `Playwright ${cfg.environment} ${sel.name}`, multi));
  log.setVar('PW_RESULTS_READY', 'true');

  // Copy each phase's HTML report into the artifact folder.
  for (const p of phases) {
    const html = path.join(p.runDir, 'html');
    if (fs.existsSync(path.join(html, 'index.html'))) {
      const rel = path.relative(cfg.resultsDir, p.runDir).split(path.sep).join('/');
      fs.cpSync(html, path.join(cfg.reportDir, rel), { recursive: true });
      p.htmlRel = rel;
    }
  }

  const summary = {
    environment: cfg.environment, module: sel.name, units: sel.units.map((u) => u.name), retryCount: cfg.retries, failureRateThreshold: cfg.threshold,
    initial: ic, initialCompleted: completed, initialFailureRate: rateText, retryAllowed, retryDecision: decision,
    final: fc, flaky, infraErrors, playwrightVersion: pwVersion,
    commit: process.env.BUILD_SOURCEVERSION || null, branch: process.env.BUILD_SOURCEBRANCH || null,
    tests: finals.map((f) => ({ key: f.key, initial: f.initialStatus, final: f.finalStatus, attempts: f.attempts })),
  };
  writeJson(path.join(finalDir, 'summary.json'), summary);
  fs.writeFileSync(path.join(cfg.reportDir, 'index.html'), buildReportIndex(summary, finals, phases));
  const md = `### Playwright – ${cfg.environment} / ${sel.name}\n\n| | Passed | Failed | Skipped |\n|---|---|---|---|\n| Initial | ${ic.passed} | ${ic.failed} | ${ic.skipped} |\n| Final | ${fc.passed} | ${fc.failed} | ${fc.skipped} |\n\n- Initial failure rate: **${rateText}%** (threshold ${cfg.threshold}%)\n- Retry decision: **${decision}**\n- Passed after retry (flaky): ${flaky}\n${infraErrors.length ? `- Infrastructure errors: ${infraErrors.length} (see log)\n` : ''}`;
  fs.writeFileSync(path.join(finalDir, 'summary.md'), md);
  log.uploadSummary(path.join(finalDir, 'summary.md'));

  log.info(`Final results          : ${fc.passed} passed (${flaky} after retry), ${fc.failed} failed, ${fc.skipped} skipped`);
  log.info(`Tests tab file         : ${path.join(finalDir, 'junit-final.xml')}`);
  log.info(`HTML report folder     : ${cfg.reportDir}`);
  for (const e of infraErrors) log.error(e);

  doCleanup();
  if (infraErrors.length) process.exit(2);
  process.exit(fc.failed > 0 ? 1 : 0);
}

main().catch((e) => { log.error(e.stack || String(e)); doCleanup(); process.exit(2); });
