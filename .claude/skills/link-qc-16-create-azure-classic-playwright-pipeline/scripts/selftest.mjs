#!/usr/bin/env node
// Self-test of the pipeline skill's scripts. Node >= 18, zero dependencies, no network beyond 127.0.0.1, NO real token:
// every PAT value below is a fake built in memory, the environment and the registry reader are injected.
//   node scripts/selftest.mjs [--pretty]
// Exits non-zero on mismatch by design (it is a harness, not a reporting script).
//   0  the folder name equals the front-matter `name`; INPUT.txt carries the same version as metadata.version
//   1  toRawPat: raw unchanged, the suite's encoded form decoded, never encoded twice
//   2  cloud mcp.json: the `azure-devops` entry wins, `azure-devops-attachments` is never read, ${AZURE_DEVOPS_PAT_B64}
//   3  self-hosted mcp.json: env.AZURE_DEVOPS_PAT + AZURE_DEVOPS_ORG_URL
//   4  environment fallback: order, de-duplication across raw / encoded, the registry copy as a later candidate
//   5  getValidatedPat: next candidate after a rejection, no-org, not-found, network-error
//   6  inspect-repo.mjs on a shared-config repository: suite detected, PW_* runner variables apart, whole @run: tags
//   7  the example files: valid JSON, every module resolvable on the shared config, required constants present
//   8  placeholder-only: no URL in the skill folder names a real organization or host
//   9  the ci/ scripts stay readable by the suite's code scanner (scan-lib.mjs: a scanner that walks the whole automation
//      root does not detect regex literals, so a quote inside one makes the file unscannable) — checked with the stripper
//      of the copy in the lite automation skill when it is installed beside this one, reported skipped otherwise
// 10-13 run-playwright-ci.mjs story runs (a fake Playwright, a local web server) and the unchanged module run
//  14  build-definition.mjs: the story variables, never on Production
// 15-19 pipeline-run.mjs: status, push, queue, wait, git remotes (a fake Azure DevOps, a fake clock, real git in a temp folder)
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toRawPat, discoverPat, getValidatedPat, authHeader, findAzureDevOpsServer, ENV_NAMES, MCP_KEYS } from './lib/pat.mjs';
import { STORY_VARS, describeDefinition, parseRemote, main as pipelineMain } from './pipeline-run.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(here, '..');
const fx = (...p) => path.join(here, 'fixtures', ...p);
const pretty = process.argv.includes('--pretty');
const cases = [];
const skipped = [];
const run = async (id, name, fn) => {
  const checks = [];
  const expect = (label, ok, detail) => checks.push({ label, ok: !!ok, ...(ok ? {} : { detail: detail === undefined ? null : detail }) });
  try { await fn(expect); } catch (e) { checks.push({ label: 'threw', ok: false, detail: String(e && e.stack || e).slice(0, 600) }); }
  cases.push({ id, name, ok: checks.every((c) => c.ok), checks: checks.filter((c) => !c.ok), total: checks.length });
};

const FAKE_A = 'fakeTokenAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';   // 52 characters, the classic PAT length
const FAKE_B = 'fakeTokenBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';
const enc = (raw) => Buffer.from(`:${raw}`).toString('base64');
const noReg = () => null;

await run(0, 'folder = front-matter name; INPUT.txt version', (expect) => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skill);
  const name = fm && (/^name:\s*(.+)$/m.exec(fm[1]) || [])[1];
  const version = fm && (/^metadata:\s*\r?\n\s+version:\s*"([^"]+)"/m.exec(fm[1]) || [])[1];
  expect('front-matter name', name && name.trim() === path.basename(skillDir), { name, folder: path.basename(skillDir) });
  expect('lowercase, digits and hyphens only', /^[a-z0-9-]+$/.test(path.basename(skillDir)));
  expect('metadata.version is semver', /^\d+\.\d+\.\d+$/.test(version || ''), version);
  const input = fs.readFileSync(path.join(skillDir, 'INPUT.txt'), 'utf8');
  expect('INPUT.txt names the skill', input.includes(`SKILL: ${path.basename(skillDir)}`));
  expect('INPUT.txt carries the version', input.includes(`VERSION: ${version}`), version);
});

await run(1, 'toRawPat', (expect) => {
  expect('raw stays raw', toRawPat(FAKE_A) === FAKE_A);
  expect('encoded form decoded', toRawPat(enc(FAKE_A)) === FAKE_A);
  expect('surrounding space trimmed', toRawPat(`  ${enc(FAKE_A)}\n`) === FAKE_A);
  expect('empty → null', toRawPat('') === null && toRawPat(undefined) === null && toRawPat('   ') === null);
  expect('base64 of something without the leading colon stays as it is', toRawPat(Buffer.from('user:pw').toString('base64')) === Buffer.from('user:pw').toString('base64'));
  expect('base64 of a bare colon stays as it is', toRawPat(Buffer.from(':').toString('base64')) === Buffer.from(':').toString('base64'));
  expect('never encoded twice', authHeader(toRawPat(enc(FAKE_A))) === `Basic ${enc(FAKE_A)}`);
  expect('a raw PAT gives the same header', authHeader(toRawPat(FAKE_A)) === `Basic ${enc(FAKE_A)}`);
});

await run(2, 'cloud mcp.json', (expect) => {
  const json = JSON.parse(fs.readFileSync(fx('mcp', 'cloud.mcp.json'), 'utf8'));
  const server = findAzureDevOpsServer(json, process.cwd());
  expect('the azure-devops entry is chosen although attachments is listed first', server && server.name === 'azure-devops', server && server.name);
  const d = discoverPat({ mcpConfig: fx('mcp', 'cloud.mcp.json'), env: { AZURE_DEVOPS_PAT_B64: enc(FAKE_A), NEVER_READ: FAKE_B }, readWinEnv: noReg });
  expect('one candidate', d.candidates.length === 1, d.candidates.length);
  expect('the PAT behind the encoded value', d.token === FAKE_A);
  expect('source names the reference, never the value', /\$\{AZURE_DEVOPS_PAT_B64\}/.test(d.source || '') && !String(d.source).includes(FAKE_A) && !String(d.source).includes(enc(FAKE_A)), d.source);
  expect('org from the args', d.orgHint === 'example-org', d.orgHint);
  expect('the attachments entry contributed nothing', !d.candidates.some((c) => c.token === FAKE_B));
  const none = discoverPat({ mcpConfig: fx('mcp', 'no-server.mcp.json'), env: {}, readWinEnv: noReg });
  expect('only attachments + playwright → no server, no org, no token', none.candidates.length === 0 && none.orgHint === null && none.notes.some((n) => /no azure-devops MCP server/.test(n)), none);
  const unset = discoverPat({ mcpConfig: fx('mcp', 'cloud.mcp.json'), env: {}, readWinEnv: noReg });
  expect('unset reference → a note, no candidate', unset.candidates.length === 0 && unset.notes.some((n) => /not set/.test(n)), unset.notes);
});

await run(3, 'self-hosted mcp.json', (expect) => {
  const d = discoverPat({ mcpConfig: fx('mcp', 'self-hosted.mcp.json'), env: { AZURE_DEVOPS_PAT: FAKE_A }, readWinEnv: noReg });
  expect('raw PAT from env.AZURE_DEVOPS_PAT', d.token === FAKE_A && d.candidates.length === 1, d.candidates.length);
  expect('org = AZURE_DEVOPS_ORG_URL', d.orgHint === 'https://devops.example.com/DefaultCollection', d.orgHint);
  expect('keys cover both servers', MCP_KEYS.includes('PERSONAL_ACCESS_TOKEN') && MCP_KEYS.includes('AZURE_DEVOPS_PAT'));
});

await run(4, 'environment fallback', (expect) => {
  const missing = fx('mcp', 'does-not-exist.json');
  expect('suite variables first, legacy last', ENV_NAMES.join() === 'AZURE_DEVOPS_PAT,AZURE_DEVOPS_PAT_B64,PERSONAL_ACCESS_TOKEN', ENV_NAMES);
  const same = discoverPat({ mcpConfig: missing, env: { AZURE_DEVOPS_PAT: FAKE_A, AZURE_DEVOPS_PAT_B64: enc(FAKE_A), PERSONAL_ACCESS_TOKEN: enc(FAKE_A) }, readWinEnv: noReg });
  expect('raw + encoded of one PAT = one candidate', same.candidates.length === 1 && same.token === FAKE_A, same.candidates.length);
  expect('first source is AZURE_DEVOPS_PAT', /AZURE_DEVOPS_PAT\b/.test(same.source || '') && !/B64/.test(same.source || ''), same.source);
  const two = discoverPat({ mcpConfig: missing, env: { PERSONAL_ACCESS_TOKEN: FAKE_B, AZURE_DEVOPS_PAT_B64: enc(FAKE_A) }, readWinEnv: noReg });
  expect('two different values, in ENV_NAMES order', two.candidates.map((c) => c.token).join() === [FAKE_A, FAKE_B].join(), two.candidates.map((c) => c.source));
  const reg = discoverPat({ mcpConfig: missing, env: { AZURE_DEVOPS_PAT: FAKE_A }, readWinEnv: (name, scopes) => (name === 'AZURE_DEVOPS_PAT' && scopes && scopes[0] === 'user' ? FAKE_B : null) });
  expect('a renewed registry value is a later candidate', reg.candidates.map((c) => c.token).join() === [FAKE_A, FAKE_B].join() && /Windows user environment/.test(reg.candidates[1].source), reg.candidates.map((c) => c.source));
  const nothing = discoverPat({ mcpConfig: missing, env: {}, readWinEnv: noReg });
  expect('nothing anywhere', nothing.candidates.length === 0 && nothing.token === null);
  expect('no note or source ever holds a token', ![same, two, reg].some((d) => JSON.stringify([d.notes, d.candidates.map((c) => c.source)]).match(/fakeToken/)));
});

await run(5, 'getValidatedPat', async (expect) => {
  const missing = fx('mcp', 'does-not-exist.json');
  const seen = [];
  const validate = async (org, token) => { seen.push({ org, token }); return token === FAKE_B ? { ok: true, status: 200, user: 'fixture user' } : { ok: false, status: 401 }; };
  const ok = await getValidatedPat({ org: 'example-org', mcpConfig: missing, env: { AZURE_DEVOPS_PAT: FAKE_A, PERSONAL_ACCESS_TOKEN: FAKE_B }, readWinEnv: noReg, validate });
  expect('second candidate accepted after the first was rejected', ok.ok && ok.token === FAKE_B && /fallback/.test(ok.source), ok.source);
  expect('both were tried, in order', seen.map((s) => s.token).join() === [FAKE_A, FAKE_B].join());
  expect('org normalised', ok.org === 'https://dev.azure.com/example-org', ok.org);
  expect('the rejection is noted by source', ok.notes.some((n) => /rejected by Azure DevOps \(HTTP 401\)/.test(n)), ok.notes);
  const selfHosted = await getValidatedPat({ mcpConfig: fx('mcp', 'self-hosted.mcp.json'), env: { AZURE_DEVOPS_PAT: FAKE_B }, readWinEnv: noReg, validate });
  expect('self-hosted org URL used as it is', selfHosted.ok && selfHosted.org === 'https://devops.example.com/DefaultCollection', selfHosted.org);
  const noOrg = await getValidatedPat({ mcpConfig: missing, env: { AZURE_DEVOPS_PAT: FAKE_A }, readWinEnv: noReg, validate });
  expect('no org → no-org, nothing validated', !noOrg.ok && noOrg.reason === 'no-org');
  const notFound = await getValidatedPat({ org: 'example-org', mcpConfig: missing, env: {}, readWinEnv: noReg, validate });
  expect('no token → not-found', !notFound.ok && notFound.reason === 'not-found');
  const rejected = await getValidatedPat({ org: 'example-org', mcpConfig: missing, env: { AZURE_DEVOPS_PAT: FAKE_A }, readWinEnv: noReg, validate });
  expect('every candidate rejected → rejected', !rejected.ok && rejected.reason === 'rejected');
  const net = await getValidatedPat({ org: 'example-org', mcpConfig: missing, env: { AZURE_DEVOPS_PAT: FAKE_A, PERSONAL_ACCESS_TOKEN: FAKE_B }, readWinEnv: noReg, validate: async () => ({ ok: false, status: 'network-error', error: 'ENOTFOUND' }) });
  expect('network error stops at once', !net.ok && net.reason === 'network-error');
});

await run(6, 'inspect-repo.mjs on a shared-config repository', (expect) => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, 'inspect-repo.mjs'), '--root', fx('suite-repo'), '--testing', 'Testing'], { encoding: 'utf8' }));
  expect('suite detected (manifest + helpers)', out.linkQcSuite && out.linkQcSuite.detected && out.linkQcSuite.manifest === 'Testing/qa-manifest.json' && out.linkQcSuite.helpers.length === 2, out.linkQcSuite);
  expect('one config', out.playwrightConfigs.length === 1 && out.playwrightConfigs[0].file === 'Testing/Automation/playwright.config.ts', out.playwrightConfigs.map((c) => c.file));
  expect('projects chromium + backend', ['chromium', 'backend'].every((p) => out.playwrightConfigs[0].projectNames.includes(p)), out.playwrightConfigs[0].projectNames);
  expect('chrome channel seen', out.playwrightConfigs[0].browsers.includes('chrome'), out.playwrightConfigs[0].browsers);
  const runner = ['PW_HEADLESS', 'PW_OUTPUT_DIR', 'PW_PROGRESS_FILE', 'PW_STAGE_JSON', 'PW_WORKERS'];
  expect('undeclared PW_* are runner variables', JSON.stringify(out.runnerEnv) === JSON.stringify(runner), out.runnerEnv);
  expect('… and not variable-group candidates', !out.envUsedButNotInDotenv.some((n) => n.startsWith('PW_')), out.envUsedButNotInDotenv);
  expect('a PW_ name the project declares stays a project variable', !out.runnerEnv.includes('PW_LOCALE') && out.dotenvFiles[0].variables.some((v) => v.name === 'PW_LOCALE'));
  expect('API_BASE_URL is used but undeclared', out.envUsedButNotInDotenv.includes('API_BASE_URL'), out.envUsedButNotInDotenv);
  expect('declared names only, secret flag by name', out.dotenvFiles[0].variables.find((v) => v.name === 'A1_PASSWORD').likelySecret === true && !('value' in out.dotenvFiles[0].variables[0]));
  expect('module candidates = area folders', ['Products_Tests', 'Orders_Tests'].every((m) => m in out.moduleCandidates) && out.moduleCandidates.Products_Tests.testFiles === 2, out.moduleCandidates);
  expect('run tags kept whole', out.tags['@run:serial-stock'] === 1 && out.tags['@run:parallel'] === 2 && out.tags['@run:setup-product'] === 1 && out.tags['@setup'] === 1, out.tags);
});

await run(7, 'example files', (expect) => {
  const modules = JSON.parse(fs.readFileSync(path.join(skillDir, 'assets', 'ci', 'modules.example.json'), 'utf8'));
  const envMap = JSON.parse(fs.readFileSync(path.join(skillDir, 'assets', 'ci', 'env-map.example.json'), 'utf8'));
  expect('one shared default config', modules.defaultConfig === 'playwright.config.ts', modules.defaultConfig);
  expect('all.modules name real modules', modules.all.modules.every((m) => m in modules.modules), modules.all.modules);
  const shared = Object.entries(modules.modules).filter(([, m]) => !m.config);
  expect('shared-config modules select by paths / grep / projects', shared.length >= 3 && shared.every(([, m]) => m.paths || m.grep || m.projects), shared.map(([k]) => k));
  expect('browser modules never select the backend project', shared.every(([, m]) => (m.projects || []).join() === 'chromium'), shared.map(([k, m]) => [k, m.projects]));
  const stages = modules.modules.products.stages;
  expect('setup first with one worker, serial group alone', stages[0].grep === '@setup' && stages[0].workers === 1 && stages[stages.length - 1].workers === 1 && /^@run:serial-/.test(stages[stages.length - 1].grep), stages);
  expect('required constants', envMap.constants.PW_HEADLESS === '1' && envMap.constants.PW_SCREENSHOTS === 'failed', envMap.constants);
  expect('names only: no value field anywhere', !JSON.stringify(envMap.variables).includes('"value"'));
  expect('a password is a secret', envMap.variables.A1_PASSWORD.secret === true);
  const empty = JSON.parse(fs.readFileSync(path.join(skillDir, 'assets', 'ci', 'production-safety-approvals.empty.json'), 'utf8'));
  expect('empty approvals template', Array.isArray(empty.approvals) && empty.approvals.length === 0, empty);
});

await run(8, 'placeholder-only', (expect) => {
  const TEXT = /\.(md|mjs|json|txt|ts|yml|yaml|ps1|psm1)$/i;
  const files = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (TEXT.test(e.name) || e.name === '.env') files.push(p); } };
  walk(skillDir);
  const ORGS = new Set(['{ORG}', '<org>', 'Contoso', 'example-org', 'other-org']);
  const HOSTS = [/^dev\.azure\.com$/, /^\{host\}$/, /^<token>@?/, /^([a-z0-9-]+\.)*example\.(com|org)$/];
  const bad = [];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(/https?:\/\/([^\s/"'`)\]>]+>?)(?:\/([^\s/"'`)\]?]+))?/g)) {
      const host = m[1]; const first = m[2] || '';
      if (!HOSTS.some((re) => re.test(host))) { bad.push(`${path.relative(skillDir, f)}: host ${host}`); continue; }
      if (host === 'dev.azure.com' && first && !ORGS.has(first) && !/^[${<]/.test(first)) bad.push(`${path.relative(skillDir, f)}: organization ${first}`);
    }
    if (/\.visualstudio\.com/i.test(text)) bad.push(`${path.relative(skillDir, f)}: a visualstudio.com organization`);
  }
  expect('every URL is a placeholder', bad.length === 0, bad.slice(0, 20));
  expect('the scan saw the skill', files.length > 25, files.length);
  expect('no authoring brief or project notes shipped', !fs.existsSync(path.join(skillDir, 'references', 'master-prompt.md')) && !fs.readdirSync(path.join(skillDir, 'references')).some((n) => /notes\.md$/i.test(n)));
});

await run(9, 'ci scripts scannable by the suite code scanner', async (expect) => {
  // the folder name in a project copy, then in the plugin
  const lib = ['link-qc-5.2-automate-and-run-playwright-tests-lite', '5.2-automate-and-run-playwright-tests-lite'].map((n) => path.resolve(skillDir, '..', n, 'scripts', 'scan-lib.mjs')).find((p) => fs.existsSync(p));
  if (!lib) { skipped.push(9); expect('skipped: the lite automation skill is not installed beside this one', true); return; }
  const { stripSource } = await import(pathToFileURL(lib).href);
  const files = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (/.[cm]?js$/.test(e.name)) files.push(p); } };
  walk(path.join(skillDir, 'assets', 'ci'));
  expect('the ci scripts were found', files.length >= 4, files.length);
  for (const f of files) {
    const r = stripSource(fs.readFileSync(f, 'utf8'));
    expect(`scannable: ${path.relative(skillDir, f)} (write a quote inside a regex literal as \x22 / \x27 / \x60)`, !r.parseError, r.parseError);
  }
});

/* ---------------- story runs (references/story-run.md): a fake Playwright, a fake Azure DevOps, real git in a temp folder ---------------- */

const tmpRoot = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'qc16-')));
const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const local = (port) => 'http' + `://127.0.0.1:${port}/`;
const appServer = http.createServer((q, s) => { s.statusCode = 401; s.end('x'); }); // any answer = reachable
await new Promise((r) => { appServer.listen(0, '127.0.0.1', r); });
const APP = local(appServer.address().port);
const closedPort = await new Promise((r) => { const s = http.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

const FAKE_CLI = `const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2); const val = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const dir = process.env.PW_CI_RUN_DIR; fs.appendFileSync('calls.jsonl', JSON.stringify(argv) + '\\n');
const all = JSON.parse(fs.readFileSync('fake-tests.json', 'utf8'));
const files = argv.slice(1).filter((x, i, l) => /spec/.test(x) && !/^--[^=]+$/.test(String(l[i - 1]))).map((x) => new RegExp(x));
const g = val('--grep') && new RegExp(val('--grep'), 'i'), gi = val('--grep-invert') && new RegExp(val('--grep-invert'), 'i');
const pick = all.filter((t) => t.setup || ((!files.length || files.some((r) => r.test(t.file))) && (() => { const s = ['chromium', t.file, 'AC-1', t.title, ...(t.tags || [])].join(' '); return (!g || g.test(s)) && !(gi && gi.test(s)); })()));
const real = pick.filter((t) => !t.setup); const list = real.length ? pick : [];
const broken = list.some((t) => t.setup && t.fail);
fs.mkdirSync(path.join(dir, 'html'), { recursive: true }); fs.writeFileSync(path.join(dir, 'html', 'index.html'), 'r');
const specs = list.map((t, n) => { let results = [], status = 'expected';
  if (broken && !t.setup) status = 'skipped';
  else if (t.skip) { status = 'skipped'; results = [{ status: 'skipped', duration: 0 }]; }
  else if (t.fail) { status = 'unexpected'; const p = path.join(dir, 'test-results', 't' + n + '.png'); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, 'PNG' + t.title);
    results = [{ status: 'failed', duration: 5, errors: [{ message: t.fail }], error: { message: t.fail, stack: 'at x' }, attachments: [{ name: 'screenshot', contentType: 'image/png', path: p }] }]; }
  else results = [{ status: 'passed', duration: 5 }];
  return { title: t.title, file: t.file, line: 10 + n, tags: (t.tags || []).map((x) => x.slice(1)), tests: [{ projectName: t.setup ? 'setup' : 'chromium', status, results, annotations: t.skip ? [{ type: 'skip', description: t.skip }] : [] }] }; });
fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify({ config: { rootDir: process.cwd() }, suites: [{ title: 'f', specs: [], suites: [{ title: 'AC-1', specs }] }], errors: list.length ? [] : [{ message: 'Error: No tests found' }] }));
process.exit(specs.some((s) => s.tests[0].status === 'unexpected') ? 1 : 0);`;

let storyDefinition = null; // the generated non-production definition of case 14, reused as the fake server's
let projectNo = 0;
function fakeProject(tests) {
  const dir = path.join(tmpRoot, `p${++projectNo}`);
  write(path.join(dir, 'package.json'), '{}');
  write(path.join(dir, 'node_modules', '@playwright', 'test', 'package.json'), '{"name":"@playwright/test","version":"1.50.0"}');
  write(path.join(dir, 'node_modules', '@playwright', 'test', 'cli.js'), FAKE_CLI);
  write(path.join(dir, 'playwright.config.ts'), 'export default {};');
  write(path.join(dir, 'tests', 'a.spec.ts'), '//'); write(path.join(dir, 'tests', 'b.spec.ts'), '//');
  write(path.join(dir, 'fake-tests.json'), JSON.stringify(tests));
  write(path.join(dir, 'ci', 'modules.json'), JSON.stringify({ defaultConfig: 'playwright.config.ts', modules: { a: { paths: ['tests/a'] } } }));
  write(path.join(dir, 'ci', 'env-map.json'), JSON.stringify({ variables: { BASE_URL: {}, A1_PASSWORD: { secret: true, required: false } } }));
  return dir;
}
const PASSWORD = 'fixture-pass-word';
function orchestrate(dir, env, { environment = 'Testing', retries = '0', threshold = '0' } = {}) {
  const clean = { ...process.env }; for (const k of Object.keys(clean)) if (/^(QC_STORY_|TF_BUILD|BUILD_|https?_proxy)/i.test(k)) delete clean[k];
  return new Promise((resolve) => {
    execFile(process.execPath, [path.join(skillDir, 'assets', 'ci', 'run-playwright-ci.mjs'), '--environment', environment, '--module', 'a', '--retries', retries, '--threshold', threshold,
      '--modules', 'ci/modules.json', '--env-map', 'ci/env-map.json', '--results-dir', 'out/results', '--report-dir', 'out/report'],
    { cwd: dir, env: { ...clean, BASE_URL: APP, A1_PASSWORD: PASSWORD, QC_STORY_PROBE_PAUSE_MS: '0', ...env }, encoding: 'utf8' }, (err, stdout, stderr) => {
      const j = (f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return null; } };
      const sum = j('out/results/final/summary.json'); const calls = j('calls.jsonl');
      resolve({ code: err ? err.code : 0, log: stdout + stderr, summary: sum && JSON.parse(sum), junit: j('out/results/final/junit-final.xml'), calls: calls ? calls.trim().split('\n').map((l) => JSON.parse(l)) : [], left: fs.readdirSync(dir).filter((n) => /ci-wrapper/.test(n)) });
    });
  });
}
const T = (n, stage, more = {}) => ({ title: `[TC-A-0${n}] Validate that ${n}`, file: more.file || 'tests/a.spec.ts', tags: more.smoke ? ['@smoke', `@${stage}`] : [`@${stage}`], ...more });
const SPEC = { QC_STORY_SPECS: 'tests/a.spec.ts' };

await run(10, 'story run: stages, results, screenshots, masking', async (expect) => {
  const dir = fakeProject([{ setup: true, title: 'sign in' , file: 'tests/auth.setup.ts' }, T(1, 'positive', { smoke: true }), T(2, 'positive', { fail: `expected A\nfill("${PASSWORD}")` }), T(3, 'negative', { skip: 'credential variable missing: X' }), T(4, 'negative'), T(5, 'positive', { file: 'tests/b.spec.ts' })]);
  const r = await orchestrate(dir, SPEC);
  const by = Object.fromEntries((r.summary ? r.summary.tests : []).map((t) => [t.tc, t]));
  expect('exit 1 on a failed test', r.code === 1, r.log.slice(-900));
  expect('kind story, completed', r.summary && r.summary.kind === 'story' && r.summary.outcome === 'completed', r.summary);
  expect('each TC once with its status; the other spec is not run', Object.keys(by).sort().join() === 'TC-A-01,TC-A-02,TC-A-03,TC-A-04' && by['TC-A-01'].status === 'PASS' && by['TC-A-02'].status === 'FAIL' && by['TC-A-03'].status === 'SKIP' && by['TC-A-04'].status === 'PASS', by);
  expect('a smoke + positive test runs in smoke only', by['TC-A-01'].stage === 'smoke' && r.summary.tests.length === 4);
  expect('skip reason kept', by['TC-A-03'].reason === 'credential variable missing: X', by['TC-A-03']);
  expect('screenshot path inside the results', by['TC-A-02'].screenshots[0] === 'positive/test-results/t1.png', by['TC-A-02'].screenshots);
  expect('no secret in summary or junit', !JSON.stringify(r.summary).includes(PASSWORD) && r.junit && !r.junit.includes(PASSWORD) && /\*\*\*/.test(by['TC-A-02'].error));
  expect('one worker, retries 0, a time limit per stage', r.calls.length === 3 && r.calls.every((c) => c[c.indexOf('--workers') + 1] === '1' && c.includes('--retries=0') && c.some((x) => /^--global-timeout=\d+$/.test(x))), r.calls[0]);
  expect('wrapper removed', r.left.length === 0, r.left);
});

await run(11, 'story run: smoke gate, re-run selection, failed sign-in', async (expect) => {
  const failing = [T(1, 'positive', { smoke: true, fail: 'x' }), T(2, 'positive', { smoke: true }), T(3, 'positive'), T(4, 'negative')];
  const [closed, off, rerun, noSmoke, setup] = await Promise.all([
    orchestrate(fakeProject(failing), SPEC),
    orchestrate(fakeProject(failing), { ...SPEC, QC_STORY_SMOKE_GATE: 'off' }),
    orchestrate(fakeProject([...failing, T(30, 'positive', { title: '[TC-A-030] near name' })]), { ...SPEC, QC_STORY_TCS: 'TC-A-03', QC_STORY_SMOKE_GATE: 'off', QC_STORY_WORKERS: '2' }),
    orchestrate(fakeProject([T(3, 'positive')]), SPEC),
    orchestrate(fakeProject([{ setup: true, title: 'sign in as admin', file: 'tests/auth.setup.ts', fail: 'login refused' }, T(1, 'positive', { smoke: true })]), SPEC),
  ]);
  expect('50% > 30% closes the gate', closed.code === 1 && closed.summary.outcome === 'smoke_gate_closed' && closed.calls.length === 1 && closed.summary.stages[1].state === 'not started', closed.summary);
  expect('gate off runs every stage', off.summary.outcome === 'completed' && off.calls.length === 3 && off.summary.tests.length === 4, off.summary && off.summary.stages);
  expect('only the named TC, exact ID, 2 workers', rerun.code === 0 && rerun.summary.tests.map((t) => t.tc).join() === 'TC-A-03' && rerun.calls[0][rerun.calls[0].indexOf('--workers') + 1] === '2', rerun.summary && rerun.summary.tests);
  expect('no smoke verdict closes the gate', noSmoke.code === 1 && noSmoke.summary.outcome === 'smoke_gate_closed' && noSmoke.calls.length === 1, noSmoke.summary);
  expect('failed sign-in: dependants NOT_RUN with the reason, never SKIP or PASS', setup.summary.tests[0].status === 'NOT_RUN' && /sign in as admin/.test(setup.summary.tests[0].reason) && setup.summary.infraErrors.some((e) => /login refused/.test(e)), setup.summary);
});

await run(12, 'story run: refusals and the unreachable application', async (expect) => {
  const dirs = [0, 1, 2, 3, 4, 5].map(() => fakeProject([T(1, 'positive', { smoke: true })]));
  const [down, prod, inject, dots, tc, none] = await Promise.all([
    orchestrate(dirs[0], { ...SPEC, BASE_URL: local(closedPort) }),
    orchestrate(dirs[1], SPEC, { environment: 'Production' }),
    orchestrate(dirs[2], { QC_STORY_SPECS: 'tests/a.spec.ts" & whoami & ".spec.ts' }),
    orchestrate(dirs[3], { QC_STORY_SPECS: '../p1/tests/a.spec.ts' }),
    orchestrate(dirs[4], { ...SPEC, QC_STORY_TCS: 'TC-1|.*' }),
    orchestrate(dirs[5], { ...SPEC, QC_STORY_TCS: 'TC-NOPE', QC_STORY_SMOKE_GATE: 'off' }),
  ]);
  expect('no answer → exit 3, a summary, no test started', down.code === 3 && down.summary.outcome === 'environment_unreachable' && down.calls.length === 0, [down.code, down.summary]);
  for (const [n, r] of Object.entries({ prod, inject, dots, tc })) expect(`${n} refused before any test`, r.code === 2 && r.calls.length === 0 && !r.summary, [r.code, r.log.slice(-300)]);
  expect('nothing selected is an error, never green', none.code === 2 && none.summary.outcome === 'error' && /No test of the story matched/.test(none.summary.reason), none.summary);
});

await run(13, 'a module run is unchanged by story mode', async (expect) => {
  const [r, expanded] = await Promise.all([orchestrate(fakeProject([T(1, 'positive', { fail: 'x' }), T(2, 'positive')]), {}, { retries: '1', threshold: '60' }), orchestrate(fakeProject([T(2, 'positive')]), { QC_STORY_SPECS: '$(QC_STORY_SPECS)' })]);
  expect('module summary, rerun of the failed test', r.code === 1 && r.summary.module === 'a' && !r.summary.kind && r.summary.retryAllowed === true && r.summary.final.failed === 1, r.summary);
  expect('module arguments as before', !r.calls[0].includes('--global-timeout') && !r.calls[0].includes('--pass-with-no-tests') && r.calls[0].includes('tests/a'), r.calls[0]);
  expect('an unexpanded or empty story variable = module run', expanded.code === 0 && expanded.summary.module === 'a', expanded.summary);
});

await run(14, 'definition: story variables, environment label', (expect) => {
  const dir = path.join(tmpRoot, 'defs'); const inputs = (...n) => n.map((name) => ({ name }));
  const task = (name, major, ...n) => ({ id: `id-${name}`, name, version: { major, minor: 0, patch: 0 }, inputs: inputs(...n) });
  write(path.join(dir, 'tasks.json'), JSON.stringify({ value: [task('NodeTool', 0, 'versionSpec', 'checkLatest'), task('CmdLine', 2, 'script', 'workingDirectory', 'failOnStderr'), task('PublishTestResults', 2, 'testResultsFormat', 'testResultsFiles', 'searchFolder', 'mergeTestResults', 'failTaskOnFailedTests', 'testRunTitle', 'publishRunAttachments'), task('PublishPipelineArtifact', 1, 'targetPath', 'artifact', 'publishLocation')] }));
  write(path.join(dir, 'cfg.json'), JSON.stringify({ name: 'Shop-Playwright', mode: 'per-environment', environments: ['Testing', 'Production'], environmentLabels: { Testing: 'qc2' }, project: { id: 'p', name: 'Shop' }, repository: { id: 'r', name: 'Shop', branch: 'qa/a' }, queue: { id: 1, name: 'Pool' }, agentOs: 'Windows', automationDir: 'Testing/Automation', ciDir: 'ci', nodeVersion: '22.x', installCommand: 'npm ci', browserInstallCommand: 'x', variableGroups: { Testing: 7, Production: 9 } }));
  execFileSync(process.execPath, [path.join(here, 'build-definition.mjs'), '--config', path.join(dir, 'cfg.json'), '--tasks', path.join(dir, 'tasks.json'), '--out-dir', path.join(dir, 'o')]);
  const test = JSON.parse(fs.readFileSync(path.join(dir, 'o', 'Shop-Playwright-qc2.json'), 'utf8')); const prod = JSON.parse(fs.readFileSync(path.join(dir, 'o', 'Shop-Playwright-Production.json'), 'utf8'));
  expect('declared and settable at queue time', STORY_VARS.every((n) => test.variables[n] && test.variables[n].allowOverride === true && test.variables[n].value === ''), test.variables);
  expect('never on Production', STORY_VARS.every((n) => !(n in prod.variables)));
  expect('no story value inside a script line', !JSON.stringify(test.process).includes('QC_STORY'));
  const d = describeDefinition({ id: 5, ...test, queue: { name: 'Pool', pool: { id: 3, name: 'Pool' } } }); const p = describeDefinition({ id: 6, ...prod });
  expect('read back from its own steps', d.storyRuns === 'yes' && d.class === 'test' && d.automationDir === 'Testing/Automation' && d.ciDir === 'ci' && d.defaultBranch === 'qa/a', d);
  expect('Production is refused', /^no: Production/.test(p.storyRuns), p.storyRuns);
  const { QC_STORY_TCS, ...older } = test.variables; expect('an older pipeline is named outdated', /outdated.*QC_STORY_TCS/.test(describeDefinition({ id: 7, ...test, variables: older }).storyRuns));
  storyDefinition = { ...test, id: 5, queue: { name: 'Pool', pool: { id: 3, name: 'Pool', isHosted: false } } };
});

/** Azure DevOps in memory: definitions, one pool, builds. `routes` overrides a path fragment. */
function fakeAzure({ definitions = [], agents = [{ enabled: true, status: 'online' }], builds = [], group = {}, onPost, zip } = {}) {
  const log = [];
  return {
    log, builds,
    async call(method, p, body) {
      log.push(`${method} ${p}`); const ok = (json) => ({ ok: true, status: 200, json }); const m = /\/build\/definitions\/(\d+)/.exec(p);
      if (m) { const d = definitions.find((x) => x.id === Number(m[1])); return d ? ok(d) : { ok: false, status: 404, json: null }; }
      if (p.includes('/build/definitions?')) return ok({ value: definitions.map((d) => ({ id: d.id, name: d.name })) });
      if (p.includes('/agents')) return ok({ value: agents });
      if (p.includes('/variablegroups/')) return ok({ variables: group });
      if (p.includes('/timeline')) return ok({ records: [{ type: 'Task', name: 'Install dependencies', result: 'failed', issues: [{ type: 'error', message: 'npm failed' }] }] });
      if (p.includes('/artifacts?')) return zip ? ok({ resource: { downloadUrl: 'zip' } }) : { ok: false, status: 404, json: null };
      if (method === 'POST') { const b = { id: 100, buildNumber: 'n', status: 'notStarted', body }; builds.push(b); if (onPost) onPost(builds); return ok(b); }
      if (method === 'PATCH') { const b = builds.find((x) => p.endsWith(`/${x.id}`)); builds.splice(builds.indexOf(b), 1); return ok(b); }
      const one = /\/build\/builds\/(\d+)$/.exec(p); if (one) { const b = builds.find((x) => x.id === Number(one[1])); return b ? ok(b) : { ok: false, status: 404, json: null }; }
      if (p.includes('/build/builds?')) return ok({ value: builds.filter((b) => b.status !== 'completed') });
      throw new Error(`unexpected ${method} ${p}`);
    },
    async download() { return zip; },
  };
}
const definitionCopy = (over = {}) => ({ ...storyDefinition, ...over });
/** A fake clock: sleeping only moves it, and `tick` runs at each sleep. */
const clock = (tick = () => {}) => { let t = 0; return { now: () => t, sleep: async (ms) => { t += ms; tick(t); } }; };

/** origin (bare) + a clone on branch qa/b; the pipeline scripts exist on qa/a only. */
let repoNo = 0;
function fakeRepo() {
  const base = path.join(tmpRoot, `r${++repoNo}`); const origin = path.join(base, 'origin.git'); const work = path.join(base, 'work'); fs.mkdirSync(work, { recursive: true });
  const g = (...x) => execFileSync('git', ['-c', 'core.autocrlf=false', ...x], { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  execFileSync('git', ['init', '--bare', '-q', origin]); g('init', '-q', '-b', 'main'); g('config', 'user.name', 'T'); g('config', 'user.email', 't@example.com'); g('config', 'core.autocrlf', 'false'); g('config', 'commit.gpgsign', 'false'); g('remote', 'add', 'origin', origin);
  const auto = path.join(work, 'Testing', 'Automation');
  write(path.join(auto, 'tests', 'a.spec.ts'), '// a'); write(path.join(work, 'src', 'app.ts'), '// product'); g('add', '-A'); g('commit', '-qm', 'base'); g('push', '-q', 'origin', 'main');
  g('checkout', '-q', '-b', 'qa/a'); write(path.join(auto, 'ci', 'run-playwright-ci.mjs'), '// QC_STORY_SPECS'); write(path.join(auto, 'ci', 'env-map.json'), JSON.stringify({ variables: { A1_PASSWORD: { secret: true } }, constants: { PW_HEADLESS: '1' } })); g('add', '-A'); g('commit', '-qm', 'ci'); g('push', '-q', 'origin', 'qa/a');
  g('checkout', '-q', 'main'); g('checkout', '-q', '-b', 'qa/b');
  return { work, auto, g, heads: (b) => execFileSync('git', ['ls-tree', '-r', '--name-only', b], { cwd: origin, encoding: 'utf8' }) };
}
const go = (args, repo, api, c = clock()) => pipelineMain([...args, '--root', repo.work, '--project', 'Shop'], { api, ...c });

await run(15, 'pipeline-run status: the team pipeline is found, never guessed', async (expect) => {
  process.env.QA_RUN_ON_FILE = path.join(tmpRoot, 'run-on.json');
  const repo = fakeRepo(); const named = definitionCopy({ name: 'Shop-Playwright-qc2' }); const st = (api, ...more) => go(['status', '--env', 'QC2', ...more], repo, api).then((r) => r.out);
  const byName = await st(fakeAzure({ definitions: [named, definitionCopy({ id: 6, name: 'Shop-Playwright-uat' })] }), '--vars', 'A1_USER,A1_PASSWORD,PW_HEADLESS');
  expect('found by name although this branch has no record', byName.azure.pipeline && byName.azure.pipeline.id === 5 && byName.azure.pipeline.foundBy === 'name' && byName.choice === null, byName);
  expect('agent online, branch pushable, scripts to be added', byName.azure.agent.state === 'online' && byName.azure.branch.pushable && byName.azure.branch.ci === 'missing' && byName.azure.branch.ciFrom === 'qa/a', byName.azure);
  expect('missing variables by name', byName.azure.variables.state === 'incomplete' && byName.azure.variables.missing.includes('A1_USER'), byName.azure.variables);
  write(path.join(repo.work, 'Testing', 'project-learning.md'), '- [module: Project] [type: env] Azure test pipeline for qc2: "Team tests" (definition 8), class test.\n');
  const byRecord = await st(fakeAzure({ definitions: [definitionCopy({ id: 8, name: 'Team tests' }), named] }));
  expect('the learning-file pointer first', byRecord.azure.pipeline.id === 8 && byRecord.azure.pipeline.foundBy === 'learning file', byRecord.azure.pipeline);
  const stale = await st(fakeAzure({ definitions: [named] }));
  expect('a stale pointer falls back to the name', stale.azure.pipeline.id === 5 && stale.azure.notes.length === 1, stale.azure);
  const several = await st(fakeAzure({ definitions: [definitionCopy({ id: 6, name: 'Shop-Playwright-uat' }), definitionCopy({ id: 9, name: 'Old playwright' })] }));
  expect('no exact match → candidates, no pick', several.azure.pipeline === null && several.azure.candidates.length === 2, several.azure);
  const none = await st(fakeAzure()); expect('none', none.azure.pipeline === null && !none.azure.candidates, none.azure);
  const off = await st(fakeAzure({ definitions: [named], agents: [{ enabled: true, status: 'offline' }] })); expect('agent offline', off.azure.agent.state === 'offline', off.azure.agent);
  const api = fakeAzure({ definitions: [named] });
  await go(['choice', '--env', 'qc2', '--set', 'local'], repo, api); const quiet = await st(api);
  expect('a saved local choice needs no network', quiet.runOn === 'local' && api.log.length === 0, [quiet, api.log]);
  expect('… unless Azure is asked for', !!(await st(api, '--on', 'azure')).azure.pipeline && (await go(['choice', '--env', 'qc2', '--set', 'cloud'], repo, api)).code === 2);
});

await run(16, 'pipeline-run push: only the named files, never a shared branch', async (expect) => {
  const repo = fakeRepo(); const api = fakeAzure({ definitions: [definitionCopy({ name: 'Shop-Playwright-qc2' })] });
  const push = (files, branch = 'qa/b') => go(['push', '--env', 'qc2', '--branch', branch, '--files', files], repo, api);
  write(path.join(repo.auto, 'tests', 'new.spec.ts'), '// new'); write(path.join(repo.auto, '.env'), 'x'); write(path.join(repo.auto, '.auth', 'admin.json'), '{}'); write(path.join(repo.work, 'src', 'app.ts'), '// edited'); repo.g('add', 'src/app.ts');
  for (const [n, f] of Object.entries({ env: '.env', session: '.auth/admin.json', product: 'src/app.ts', missing: 'tests/none.spec.ts' })) { const r = await push(f); expect(`refused: ${n}`, r.code === 2 && r.out.refused, r); }
  expect('refused: another branch than the checked-out one', (await push('tests/new.spec.ts', 'qa/a')).code === 2);
  const ok = await push('tests/new.spec.ts');
  const tree = ok.code === 0 ? repo.heads('qa/b') : '';
  expect('pushed with the pipeline scripts of qa/a', ok.code === 0 && ok.out.pipelineScriptsAdded && /tests\/new\.spec\.ts/.test(tree) && /ci\/run-playwright-ci\.mjs/.test(tree), ok);
  expect('the staged product file stayed out of the commit', repo.g('status', '--porcelain').includes('M  src/app.ts') && !repo.g('show', '--name-only', '--format=', 'HEAD').includes('app.ts'), repo.g('status', '--porcelain'));
  const again = await push('tests/new.spec.ts'); expect('nothing new → no empty commit', again.code === 0 && again.out.committed === false && again.out.commit === ok.out.commit, again);
  repo.g('stash', '-q'); repo.g('checkout', '-q', 'main'); expect('refused: main', (await push('tests/a.spec.ts', 'main')).code === 2);
});

await run(17, 'pipeline-run queue: one build at a time, own branch, own build only', async (expect) => {
  const repo = fakeRepo(); const definitions = [definitionCopy({ name: 'Shop-Playwright-qc2' })]; repo.g('push', '-q', 'origin', 'qa/b');
  const q = (api, c, ...more) => go(['queue', '--env', 'qc2', '--branch', 'qa/b', '--specs', 'tests/a.spec.ts', ...more], repo, api, c);
  const free = fakeAzure({ definitions }); const r = await q(free, clock(), '--tcs', 'TC-A-01'); const sent = free.builds[0] && free.builds[0].body; const params = sent && JSON.parse(sent.parameters);
  expect('queued on the own branch at the pushed commit', r.out.state === 'queued' && sent.sourceBranch === 'refs/heads/qa/b' && sent.sourceVersion === repo.g('rev-parse', 'HEAD').trim(), [r, sent]);
  expect('parameters; no smoke gate for named TCs', params.QC_STORY_SPECS === 'tests/a.spec.ts' && params.QC_STORY_TCS === 'TC-A-01' && params.QC_STORY_WORKERS === '1' && params.QC_STORY_SMOKE_GATE === 'off', params);
  const busy = fakeAzure({ definitions, builds: [{ id: 50, status: 'inProgress' }] }); const b = await q(busy, clock());
  expect('busy: waited, nothing queued', b.out.state === 'busy' && b.out.waitingFor.id === 50 && busy.builds.length === 1, b);
  const later = fakeAzure({ definitions, builds: [{ id: 50, status: 'inProgress' }] }); const l = await q(later, clock((t) => { if (t >= 60000) later.builds.splice(0, later.builds.length, ...later.builds.filter((x) => x.id !== 50)); }));
  expect('free after a while → queued', l.out.state === 'queued', l);
  let raced = false; const race = fakeAzure({ definitions, onPost: (list) => { if (!raced) { raced = true; list.push({ id: 99, status: 'notStarted' }); } } }); const rc = await q(race, clock());
  expect('same moment: the later build steps back, the older one is untouched', rc.out.state === 'busy' && race.builds.map((x) => x.id).join() === '99' && race.log.filter((x) => x.startsWith('PATCH')).every((x) => x.endsWith('/100')), [rc, race.builds]);
  for (const [n, s] of Object.entries({ inject: 'tests/a.spec.ts;x', parent: '../a.spec.ts', space: 'a b.spec.ts' })) { const x = fakeAzure({ definitions }); const z = await go(['queue', '--env', 'qc2', '--branch', 'qa/b', '--specs', s], repo, x); expect(`refused spec: ${n}`, z.code === 2 && x.builds.length === 0, z); }
  const vars = { ...storyDefinition.variables, Environment: { value: 'Production' } }; const p = fakeAzure({ definitions: [definitionCopy({ name: 'Shop-Playwright-qc2', variables: vars })] });
  expect('refused: Production', (await q(p, clock())).code === 2 && p.builds.length === 0);
  write(path.join(repo.auto, 'tests', 'a.spec.ts'), '// changed'); const dirty = await q(fakeAzure({ definitions }), clock()); expect('refused: changes not pushed', dirty.code === 2 && /push first/.test(dirty.out.refused), dirty);
});

/** A small zip archive, half stored and half deflated. */
function makeZip(entries) {
  const locals = []; const central = []; let at = 0;
  entries.forEach(([name, text], i) => {
    const raw = Buffer.isBuffer(text) ? text : Buffer.from(text); const data = i % 2 ? zlib.deflateRawSync(raw) : raw; const n = Buffer.from(name);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(i % 2 ? 8 : 0, 8); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(i % 2 ? 8 : 0, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    locals.push(l, n, data); central.push(c, n); at += 30 + n.length + data.length;
  });
  const cd = Buffer.concat(central); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...locals, cd, e]);
}

await run(18, 'pipeline-run wait: bounded, results saved, a broken build is never a result', async (expect) => {
  const root = path.join(tmpRoot, 'w'); fs.mkdirSync(root); const w = (api, c = clock()) => pipelineMain(['wait', '--build', '7', '--out', 'rep/pipeline', '--root', root, '--project', 'Shop', '--max-minutes', '60'], { api, ...c });
  let last = 0; const running = await w(fakeAzure({ builds: [{ id: 7, status: 'inProgress' }] }), clock((t) => { last = t; }));
  expect('still running after at most 9 minutes', running.out.state === 'running' && last <= 9 * 60000, [running, last]);
  const summary = { kind: 'story', outcome: 'completed', totals: { failed: 1 }, stages: [], infraErrors: [], tests: [{ tc: 'TC-A-02', title: 't', line: 1, stage: 'positive', project: 'chromium', status: 'FAIL', error: 'boom', screenshots: ['positive/../../evil.png', 'positive/t1.png'] }, { tc: 'TC-A-03', status: 'SKIP', reason: 'why', screenshots: [] }] };
  const done = await w(fakeAzure({ builds: [{ id: 7, status: 'completed', result: 'failed' }], zip: makeZip([['Playwright-Results/positive/t1.png', 'PNG'], ['Playwright-Results/final/summary.json', JSON.stringify(summary)], ['Playwright-Results/x.txt', 'x']]) }));
  expect('failures, skips and totals', done.out.state === 'finished' && done.out.failed[0].tc === 'TC-A-02' && done.out.failed[0].error === 'boom' && done.out.skipped[0].reason === 'why', done);
  const dir = path.join(root, 'rep', 'pipeline', '7');
  expect('only summary + the failing screenshot are written, inside the folder', fs.readdirSync(dir).length === 2 && done.out.failed[0].screenshot.startsWith('rep/pipeline/7/TC-A-02') && fs.readFileSync(path.join(root, done.out.failed[0].screenshot), 'utf8') === 'PNG', fs.readdirSync(dir));
  const broken = await w(fakeAzure({ builds: [{ id: 7, status: 'completed', result: 'failed' }] }));
  expect('no artifact → no_results with the failed task', broken.out.outcome === 'no_results' && /Install dependencies: npm failed/.test(broken.out.failedTasks[0]), broken);
  const moduleRun = await w(fakeAzure({ builds: [{ id: 7, status: 'completed', result: 'succeeded' }], zip: makeZip([['final/summary.json', '{"module":"All"}']]) }));
  expect('a module build is not a story result', moduleRun.out.outcome === 'no_results', moduleRun);
});

await run(19, 'git remotes → organization, project, repository', (expect) => {
  const vs = 'https:' + '//example.visual' + 'studio.com';
  const j = (u) => { const r = parseRemote(u); return r && [r.org, r.project, r.repo].join(' | '); };
  expect('cloud', j('https://dev.azure.com/example-org/My%20Shop/_git/Web') === 'https://dev.azure.com/example-org | My Shop | Web', j('https://dev.azure.com/example-org/My%20Shop/_git/Web'));
  expect('cloud, project = repository', j('https://dev.azure.com/example-org/_git/Shop') === 'https://dev.azure.com/example-org | Shop | Shop');
  expect('older cloud address', j(`${vs}/Shop/_git/Web`) === `${vs} | Shop | Web` && j(`${vs}/DefaultCollection/Shop/_git/Web`) === `${vs} | Shop | Web`, j(`${vs}/Shop/_git/Web`));
  expect('ssh', j('git@ssh.dev.azure.com:v3/example-org/Shop/Web') === 'https://dev.azure.com/example-org | Shop | Web');
  expect('self-hosted', j('https://devops.example.com/DefaultCollection/Shop/_git/Web') === 'https://devops.example.com/DefaultCollection | Shop | Web', j('https://devops.example.com/DefaultCollection/Shop/_git/Web'));
  expect('another host is not Azure DevOps', parseRemote('https://git.example.com/a/b.git') === null && parseRemote('') === null);
});

await new Promise((r) => { appServer.close(r); appServer.closeAllConnections?.(); });
fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });

const failed = cases.filter((c) => !c.ok);
const payload = { harness: 'link-qc-16 selftest', cases: cases.map((c) => ({ id: c.id, name: c.name, status: c.ok ? 'PASS' : 'FAIL', checks: c.total, ...(c.ok ? {} : { failed: c.checks }) })), skipped, overall: failed.length ? 'FAIL' : 'PASS' };
console.log(JSON.stringify(payload, null, pretty ? 2 : 0));
process.exitCode = failed.length ? 1 : 0;
