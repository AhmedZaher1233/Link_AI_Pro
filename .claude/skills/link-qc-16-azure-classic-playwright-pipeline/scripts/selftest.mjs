#!/usr/bin/env node
// Self-test of the pipeline skill's scripts. Node >= 18, zero dependencies, NO network, NO real token:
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
//   9  the ci/ scripts stay readable by the automation skill's code scanner (it walks the whole automation root and does
//      not detect regex literals: a quote inside one makes the file unscannable and blocks its page-object check) —
//      checked with that skill's own stripper when it is installed beside this one, reported skipped otherwise
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toRawPat, discoverPat, getValidatedPat, authHeader, findAzureDevOpsServer, ENV_NAMES, MCP_KEYS } from './lib/pat.mjs';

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

await run(9, 'ci scripts scannable by the automation skill', async (expect) => {
  const lib = path.resolve(skillDir, '..', 'link-qc-5-test-run-automation', 'scripts', 'scan-lib.mjs');
  if (!fs.existsSync(lib)) { skipped.push(9); expect('skipped: the automation skill is not installed beside this one', true); return; }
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

const failed = cases.filter((c) => !c.ok);
const payload = { harness: 'link-qc-16 selftest', cases: cases.map((c) => ({ id: c.id, name: c.name, status: c.ok ? 'PASS' : 'FAIL', checks: c.total, ...(c.ok ? {} : { failed: c.checks }) })), skipped, overall: failed.length ? 'FAIL' : 'PASS' };
console.log(JSON.stringify(payload, null, pretty ? 2 : 0));
process.exitCode = failed.length ? 1 : 0;
