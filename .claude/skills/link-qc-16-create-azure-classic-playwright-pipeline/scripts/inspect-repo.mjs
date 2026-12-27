#!/usr/bin/env node
// Inspects a local copy of the solution and prints facts the pipeline design depends on.
//   node scripts/inspect-repo.mjs --root <solution root> [--testing Testing] [--out inspection.json]
// Reads .env files for variable NAMES only. Values are never printed or stored.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const a = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1];
const root = path.resolve(a.root || '.');
const testingRel = a.testing || 'Testing';
const testing = path.join(root, testingRel);
const SENSITIVE = /(PASS|PWD|SECRET|TOKEN|KEY|CREDENTIAL|CONN|AUTH|COOKIE|SESSION|PRIVATE|CERT|SAS|SIGNATURE)/i;
const SKIP = new Set(['node_modules', '.git', 'playwright-report', 'test-results', 'blob-report', 'dist', 'bin', 'obj']);
const rel = (p) => path.relative(root, p).split(path.sep).join('/');

function walk(dir, depth = 0, acc = []) {
  if (!fs.existsSync(dir) || depth > 12) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, depth + 1, acc); else acc.push(p);
  }
  return acc;
}

function tree(dir, depth = 0, max = 3) {
  if (depth >= max || !fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => !SKIP.has(e.name)).sort((x, y) => x.name.localeCompare(y.name)).flatMap((e) => {
    const line = `${'  '.repeat(depth)}${e.isDirectory() ? `${e.name}/` : e.name}`;
    return e.isDirectory() ? [line, ...tree(path.join(dir, e.name), depth + 1, max)] : [line];
  });
}

function envNames(file) {
  // Names only. The value part of each line is discarded immediately.
  return fs.readFileSync(file, 'utf8').split(/\r?\n/)
    .map((l) => /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=/.exec(l))
    .filter(Boolean).map((m) => ({ name: m[1], likelySecret: SENSITIVE.test(m[1]) }));
}

function gitTracked(file) {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', file], { cwd: root, stdio: 'ignore' });
    return true;
  } catch { return null; }
}

const files = walk(testing.length ? testing : root);
const out = { root, testingFolder: rel(testing), testingTree: tree(testing), packages: [], playwrightConfigs: [], dotenvFiles: [], envUsage: {}, dotenvLoading: [], tags: {}, warnings: [] };
if (!fs.existsSync(testing)) out.warnings.push(`${testingRel} folder not found under ${root}. Ask the user where the automation lives.`);

// package.json may live ABOVE the Testing folder (e.g. at the repository root while the Playwright
// config sits in Testing/Automation). Check the Testing folder's ancestors up to the root as well.
const pkgFiles = files.filter((f) => path.basename(f) === 'package.json');
for (let d = path.dirname(testing); d.startsWith(root); d = path.dirname(d)) {
  const f = path.join(d, 'package.json');
  if (fs.existsSync(f) && !pkgFiles.includes(f)) pkgFiles.push(f);
  if (d === root || path.dirname(d) === d) break;
}
for (const pkgFile of pkgFiles) {
  const dir = path.dirname(pkgFile);
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8')); } catch { out.warnings.push(`${rel(pkgFile)} is not valid JSON`); continue; }
  const lock = ['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb'].find((l) => fs.existsSync(path.join(dir, l)));
  const pm = !lock ? (pkg.packageManager || 'npm (no lock file – npm ci not possible)') : lock.startsWith('yarn') ? 'yarn' : lock.startsWith('pnpm') ? 'pnpm' : lock.startsWith('bun') ? 'bun' : 'npm';
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const nodeFiles = ['.nvmrc', '.node-version', '.tool-versions'].map((n) => path.join(dir, n)).filter((f) => fs.existsSync(f));
  out.packages.push({
    dir: rel(dir) || '.', name: pkg.name, packageManager: pm, lockFile: lock || null, packageManagerField: pkg.packageManager || null,
    type: pkg.type || 'commonjs', scripts: pkg.scripts || {}, engines: pkg.engines || null,
    nodeVersionFiles: nodeFiles.map((f) => ({ file: rel(f), content: fs.readFileSync(f, 'utf8').trim().slice(0, 100) })),
    playwright: deps['@playwright/test'] || deps.playwright || null,
    dotenv: deps.dotenv || deps['dotenv-flow'] || deps['@dotenvx/dotenvx'] || null,
    otherRelevantDeps: Object.keys(deps).filter((d) => /cross-env|ts-node|typescript|allure|monocart|junit|reporter|faker|mssql|pg|mysql|mongo|axios/.test(d)),
  });
}

for (const cfg of files.filter((f) => /^playwright(\.[\w-]+)?\.config\.(c|m)?[jt]s$/.test(path.basename(f)))) {
  const text = fs.readFileSync(cfg, 'utf8');
  const grab = (re) => { const m = re.exec(text); return m ? m[1].trim() : null; };
  out.playwrightConfigs.push({
    file: rel(cfg),
    testDir: grab(/testDir\s*:\s*([^,\n]+)/),
    testDirLine: grab(/testDir\s*:\s*([^\n]+)/),
    extendsBase: /from\s+['"`]\.\/playwright\.config['"`]/.test(text),
    setsEnvFile: (/ENV_FILE\s*\?\?=\s*['"`]([^'"`]+)/.exec(text) || [])[1] || null,
    readsEnvFileDirectly: /readFileSync\([^)]*env/i.test(text) || /path\.resolve\([^)]*['"`][^'"`]*\.env['"`]/.test(text),
    testMatch: grab(/testMatch\s*:\s*([^,\n]+)/),
    retries: grab(/retries\s*:\s*([^,\n]+)/),
    workers: grab(/workers\s*:\s*([^,\n]+)/),
    outputDir: grab(/outputDir\s*:\s*([^,\n]+)/),
    globalSetup: grab(/globalSetup\s*:\s*([^,\n]+)/),
    globalTeardown: grab(/globalTeardown\s*:\s*([^,\n]+)/),
    reporterBlock: (/reporter\s*:\s*(\[[\s\S]*?\]\s*\]|\[[^\]]*\]|['"`][^'"`]+['"`])/.exec(text) || [])[1] || null,
    projectNames: [...text.matchAll(/name\s*:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]),
    browsers: [...new Set([...text.matchAll(/devices\[\s*['"`]([^'"`]+)['"`]\s*\]|browserName\s*:\s*['"`](\w+)['"`]|channel\s*:\s*['"`]([\w-]+)['"`]/g)].map((m) => m[1] || m[2] || m[3]))],
    usesBaseURLFromEnv: /baseURL\s*:\s*process\.env/.test(text),
    loadsDotenv: /dotenv/.test(text),
  });
}

const code = files.filter((f) => /\.(c|m)?[jt]sx?$/.test(f));
const testFiles = code.filter((f) => /\.(spec|test)\.(c|m)?[jt]sx?$/.test(f));
out.testFiles = { count: testFiles.length, byFolder: {} };
for (const f of testFiles) {
  const k = path.dirname(rel(f));
  out.testFiles.byFolder[k] = (out.testFiles.byFolder[k] || 0) + 1;
}
out.setupFiles = code.filter((f) => /\.setup\.(c|m)?[jt]s$/.test(f)).map(rel);

out.customEnvReaders = [];
out.alternateEnvFiles = new Set();
const literalRefs = {};
const OWN = /(^|[\\/])ci[\\/](run-playwright-ci|production-gate|production-safety-scan|lib[\\/]common)\.mjs$/;
for (const f of code) {
  if (OWN.test(f)) continue; // the skill's own CI scripts
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(/process\.env(?:\.([A-Za-z_][A-Za-z0-9_]*)|\[\s*['"`]([^'"`]+)['"`]\s*\])/g)) {
    const n = m[1] || m[2];
    (out.envUsage[n] = out.envUsage[n] || new Set()).add(rel(f));
  }
  // Hand-written .env readers (no dotenv package): a file path to an env file + readFileSync.
  const envPathRefs = [...text.matchAll(/['"`]((?:[\w./ -]*\/)?\.?env(?:[ .][\w-]+)?)['"`]/g)].map((m) => m[1]).filter((p) => /(^|\/)(\.env(\.[\w-]+)?|env [\w-]+)$/.test(p));
  if (envPathRefs.length && /readFileSync/.test(text)) {
    out.customEnvReaders.push({
      file: rel(f), envFiles: [...new Set(envPathRefs)],
      processEnvWins: /process\.env\[\s*\w+\s*\]\s*\?\?/.test(text),
      note: /process\.env\[\s*\w+\s*\]\s*\?\?/.test(text) ? 'process.env takes precedence over the file' : 'reads the file directly – pipeline variables may NOT override it',
    });
  }
  for (const m of text.matchAll(/ENV_FILE\s*\?\?=\s*['"`]([^'"`]+)['"`]/g)) out.alternateEnvFiles.add(m[1]);
  for (const m of text.matchAll(/['"`]([A-Za-z_][A-Za-z0-9_]*)['"`]/g)) (literalRefs[m[1]] = literalRefs[m[1]] || new Set()).add(rel(f));
  if (/dotenv/.test(text)) {
    for (const m of text.matchAll(/(?:dotenv\.)?config\s*\(([^)]*)\)/g)) {
      out.dotenvLoading.push({ file: rel(f), call: m[0].slice(0, 200), override: /override\s*:\s*true/.test(m[1]) });
    }
    if (/import\s+['"]dotenv\/config['"]|require\(['"]dotenv\/config['"]\)/.test(text)) out.dotenvLoading.push({ file: rel(f), call: 'dotenv/config', override: false });
  }
  if (testFiles.includes(f)) {
    for (const m of text.matchAll(/['"`][^'"`]*?(@[A-Za-z][\w:-]*)/g)) out.tags[m[1]] = (out.tags[m[1]] || 0) + 1; // keeps @run:serial-{group} whole
  }
}
for (const k of Object.keys(out.envUsage)) out.envUsage[k] = [...out.envUsage[k]];

for (const f of walk(root).filter((x) => /(^|[\\/])\.env(\.[\w-]+)?$/.test(x) && !/node_modules/.test(x))) {
  out.dotenvFiles.push({ file: rel(f), gitTracked: gitTracked(f), variables: envNames(f) });
}
const declared = new Set(out.dotenvFiles.flatMap((d) => d.variables.map((v) => v.name)));
const builtIn = /^(CI|NODE_ENV|HOME|PATH|TF_BUILD|PWDEBUG|DEBUG|PLAYWRIGHT_.*|BUILD_.*|SYSTEM_.*|AGENT_.*)$/;
out.alternateEnvFiles = [...out.alternateEnvFiles];
// Names read through a custom reader (read('NAME'), pick('NAME'), `${prefix}_PASSWORD` …) appear as string literals.
out.envReadViaLiteral = Object.fromEntries([...declared].filter((n) => !out.envUsage[n] && literalRefs[n]).map((n) => [n, [...literalRefs[n]]]));
// PW_* names the project does not declare are run-time switches of its own runner (a Link QC local runner sets
// them per command). They are never variable-group variables; the few a pipeline needs go in env-map.json "constants".
const runnerVar = /^PW_[A-Z0-9_]+$/;
out.runnerEnv = Object.keys(out.envUsage).filter((n) => !declared.has(n) && runnerVar.test(n)).sort();
out.envUsedButNotInDotenv = Object.keys(out.envUsage).filter((n) => !declared.has(n) && !builtIn.test(n) && !runnerVar.test(n));
out.envInDotenvButUnused = [...declared].filter((n) => !out.envUsage[n] && !literalRefs[n]);
if (out.envInDotenvButUnused.length) out.warnings.push(`Declared but not referenced literally anywhere (may be built dynamically, e.g. \`\${prefix}_PASSWORD\` – check before dropping): ${out.envInDotenvButUnused.join(', ')}`);
if (out.customEnvReaders.some((r) => !r.processEnvWins)) out.warnings.push('Some files read an env file directly without letting process.env win (customEnvReaders[].processEnvWins=false). Pipeline variables cannot reach those values; with the env files hidden they read empty strings. Exclude those configs/modules or ask the team to switch them to the shared reader.');
if (out.alternateEnvFiles.length) out.warnings.push(`Configs select alternate env files via ENV_FILE: ${out.alternateEnvFiles.join(', ')} – hide these in CI too (--hide-dotenv accepts a comma-separated list).`);

// Module candidates: first-level folders under each config's testDir, and which configs target them.
out.moduleCandidates = {};
for (const c of out.playwrightConfigs) {
  const td = c.testDir && /^['"`]/.test(c.testDir) ? c.testDir.replace(/['"`]/g, '') : null;
  const resolved = td ? path.resolve(root, path.dirname(c.file), td) : null;
  const m = /tests\/([^'"`/]+)['"`]/.exec(c.testDirLine || '');
  const folder = m ? m[1] : null;
  if (folder) (out.moduleCandidates[folder] = out.moduleCandidates[folder] || { configs: [] }).configs.push(c.file);
  else if (resolved && fs.existsSync(resolved)) {
    for (const e of fs.readdirSync(resolved, { withFileTypes: true })) if (e.isDirectory()) (out.moduleCandidates[e.name] = out.moduleCandidates[e.name] || { configs: [] });
  }
}
for (const [k, v] of Object.entries(out.moduleCandidates)) {
  v.testFiles = Object.entries(out.testFiles.byFolder).filter(([d]) => d.split('/').includes(k)).reduce((s, [, n]) => s + n, 0);
  v.setupFiles = out.setupFiles.filter((s) => s.split('/').includes(k)).length;
}
if (out.dotenvLoading.some((d) => d.override)) out.warnings.push('dotenv is loaded with override:true – a committed .env would override pipeline values. The orchestrator hides the .env during runs; keep --hide-dotenv enabled.');
if (out.dotenvFiles.some((d) => d.gitTracked)) out.warnings.push('A .env file is tracked by git. Do not read or reuse its values; recommend removing secrets from source control.');

// The footprint of Link QC automation (manifest / runner helpers). When detected, read references/suite-automation.md before designing modules.
const suiteManifest = path.join(testing, 'qa-manifest.json');
const suiteHelpers = files.filter((f) => /[\\/]helpers[\\/](progress-reporter|steps|admission|rate-limit)\.ts$/.test(f)).map(rel);
out.linkQcSuite = { detected: fs.existsSync(suiteManifest) || suiteHelpers.length > 0, manifest: fs.existsSync(suiteManifest) ? rel(suiteManifest) : null, helpers: suiteHelpers };

const json = JSON.stringify(out, null, 2);
if (a.out) fs.writeFileSync(a.out, json);
console.log(json);
