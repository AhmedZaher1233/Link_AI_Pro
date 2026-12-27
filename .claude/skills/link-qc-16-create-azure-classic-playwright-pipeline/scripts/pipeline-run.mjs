#!/usr/bin/env node
// Runs ONE STORY of the Playwright automation on the team's Azure DevOps pipeline (references/story-run.md).
// Used by skill 5.2; the only script of this skill another skill pre-approves, so it can do these five things and no more:
//   status --env <name> [--on azure] [--specs a,b] [--vars N1,N2] [--definition <id>]   read-only
//   choice --env <name> --set local|azure                          saves THIS PC's choice (~/.link-ai-pro/run-on.json)
//   push   --env <name> --branch <b> --files a,b [--label <text>]  commits and pushes only these files, never forced
//   queue  --env <name> --branch <b> --specs a,b [--tcs …] [--workers N] [--smoke-gate N|off] [--max-minutes 8]
//   wait   --build <id> --out <dir> [--max-minutes 8]              polls, then saves summary.json + failure screenshots
// Common: [--root <project>] [--org <url>] [--project <Azure DevOps project>] [--api-version 6.0]
// It never creates, changes or deletes a pipeline, a variable or an agent, and never cancels a build it did not queue.
// Output: one compact JSON object. Exit codes: 0 answered · 1 failed · 2 refused / wrong input · 4 authentication.
// The PAT comes from scripts/lib/pat.mjs and goes only into the Authorization header. Variable NAMES only, never values.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getValidatedPat, authHeader } from './lib/pat.mjs';

export const STORY_VARS = ['QC_STORY_SPECS', 'QC_STORY_TCS', 'QC_STORY_WORKERS', 'QC_STORY_SMOKE_GATE'];
const RESULTS_ARTIFACT = 'Playwright-Results';
const POLL_MS = 20000;
const MAX_MINUTES = 9; // the shell tool of Claude Code stops at 10

export class Refused extends Error { constructor(reason, extra = {}) { super(reason); this.extra = extra; } }
const refuse = (reason, extra) => { throw new Refused(reason, extra); };
const csv = (v) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const posix = (p) => String(p).split(path.sep).join('/').replace(/\\/g, '/');
const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
const sleepReal = (ms) => new Promise((r) => { setTimeout(r, ms); });
const clean = (s) => String(s ?? '').replace(/\/\/[^@/\s]*@/g, '//').trim().slice(0, 600); // no credential of a remote URL

/* ---------------- git ---------------- */

export function makeGit(root) {
  return (...args) => {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', timeout: 180000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } });
    return { ok: r.status === 0, out: String(r.stdout || '').replace(/\s+$/, ''), err: clean(r.stderr || (r.error && r.error.message)) };
  };
}

/** Organization URL, project and repository of an Azure DevOps remote; null for any other host. */
export function parseRemote(url) {
  const u = String(url || '').trim();
  const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  let m = /^(?:ssh:\/\/)?git@ssh\.dev\.azure\.com:v3\/([^/]+)\/([^/]+)\/([^/]+?)\/?$/i.exec(u);
  if (m) return { org: `https://dev.azure.com/${m[1]}`, project: dec(m[2]), repo: dec(m[3]) };
  m = /^(https?):\/\/(?:[^@/]*@)?([^/]+)\/(.*?)_git\/(?:_full\/|_optimized\/)?([^/?#]+)\/?$/i.exec(u);
  if (!m) return null;
  const [, scheme, host, before, repo] = m;
  const segs = before.split('/').filter(Boolean);
  let org;
  if (/^dev\.azure\.com$/i.test(host)) { if (!segs.length) return null; org = `https://dev.azure.com/${segs.shift()}`; }
  else if (/\.visualstudio\.com$/i.test(host)) { if (same(segs[0], 'DefaultCollection')) segs.shift(); org = `https:${"//"}${host}`; }
  else { const project = segs.length > 1 ? segs.pop() : null; return { org: `${scheme}://${host}${segs.length ? '/' + segs.join('/') : ''}`, project: dec(project || repo), repo: dec(repo) }; }
  return { org, project: dec(segs[0] || repo), repo: dec(repo) }; // …/_git/{repo} without a project = the project of the same name
}

/* ---------------- this PC's choice ---------------- */

const choiceFile = () => process.env.QA_RUN_ON_FILE || path.join(os.homedir(), '.link-ai-pro', 'run-on.json');
const readChoices = () => { try { return JSON.parse(fs.readFileSync(choiceFile(), 'utf8')) || {}; } catch { return {}; } };
const choiceKey = (ctx, env) => `${ctx.remote ? `${ctx.remote.org}/${ctx.remote.project}/${ctx.remote.repo}` : posix(ctx.root)}|${env}`.toLowerCase();
export function getChoice(ctx, env) { const v = readChoices()[choiceKey(ctx, env)]; return v === 'local' || v === 'azure' ? v : null; }
export function setChoice(ctx, env, value) {
  if (value !== 'local' && value !== 'azure') refuse('--set must be local or azure');
  const all = readChoices(); all[choiceKey(ctx, env)] = value;
  const file = choiceFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2) + '\n');
  fs.renameSync(`${file}.tmp`, file);
  return { choice: value, savedTo: file };
}

/* ---------------- Azure DevOps ---------------- */

export function makeApi({ org, token, apiVersion = '7.1', fetchImpl = fetch }) {
  const headers = { Authorization: authHeader(token) };
  return {
    org,
    async call(method, p, body, version = apiVersion) {
      const url = `${org}${p}${p.includes('?') ? '&' : '?'}api-version=${version}`;
      const res = await fetchImpl(url, { method, headers: { ...headers, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
      let json = null; try { json = await res.json(); } catch { /* no body */ }
      const signIn = res.status === 203 || (res.status >= 300 && res.status < 400);
      return { status: signIn ? 401 : res.status, ok: res.ok && !signIn, json };
    },
    /** An artifact's own download address. The PAT goes only to the organization's host or an Azure DevOps host. */
    async download(url) {
      const host = new URL(url).hostname;
      if (host !== new URL(org).hostname && !/(^|\.)(visualstudio|dev\.azure)\.com$/i.test(host)) throw new Error(`unexpected download host ${host}`);
      const res = await fetchImpl(url, { headers, redirect: 'follow' });
      if (!res.ok || res.status === 203) throw new Error(`artifact download answered HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    },
  };
}
const why = (r, scope) => `HTTP ${r.status}${r.json && r.json.message ? ` – ${String(r.json.message).slice(0, 300)}` : ''}${r.status === 401 || r.status === 403 ? ` (PAT scope needed: ${scope})` : ''}`;

/** The team line skill 16 writes into the learning file: a pointer only, Azure DevOps decides. */
export function pointerFromLearning(text, env) {
  for (const m of String(text || '').matchAll(/\[type: env\]\s*\**Azure test pipeline for (.+?): "(.+?)" \(definition (\d+)\)/gi)) if (same(m[1], env)) return { id: Number(m[3]), name: m[2] };
  return null;
}

/** The team's pipeline of an environment: explicit id -> learning-file pointer -> name in Azure DevOps. Never a guess. */
export async function findDefinition({ api, project, env, id, learning }) {
  const P = encodeURIComponent(project);
  const notes = [];
  const pointer = id ? { id: Number(id) } : pointerFromLearning(learning, env);
  if (pointer) {
    const d = await api.call('GET', `/${P}/_apis/build/definitions/${pointer.id}`);
    if (d.ok) return { definition: d.json, foundBy: id ? 'id' : 'learning file', candidates: [], notes };
    if (d.status !== 404) throw new Error(`cannot read pipeline ${pointer.id}: ${why(d, 'Build Read')}`);
    notes.push(`pipeline ${pointer.id} no longer exists in Azure DevOps`);
    if (id) return { definition: null, foundBy: null, candidates: [], notes };
  }
  const list = await api.call('GET', `/${P}/_apis/build/definitions?name=${encodeURIComponent('*Playwright*')}&$top=200`);
  if (!list.ok) throw new Error(`cannot list pipelines: ${why(list, 'Build Read')}`);
  const all = (list.json.value || []).filter((d) => /playwright/i.test(d.name));
  const exact = all.filter((d) => same(d.name, `${project}-Playwright-${env}`));
  if (exact.length === 1) {
    const d = await api.call('GET', `/${P}/_apis/build/definitions/${exact[0].id}`);
    if (!d.ok) throw new Error(`cannot read pipeline ${exact[0].id}: ${why(d, 'Build Read')}`);
    return { definition: d.json, foundBy: 'name', candidates: [], notes };
  }
  return { definition: null, foundBy: null, candidates: (exact.length ? exact : all).map((d) => ({ id: d.id, name: d.name })).slice(0, 10), notes };
}

/** What a story run needs to know about a definition, from its own steps and variables. */
export function describeDefinition(d) {
  const steps = ((d.process && d.process.phases) || []).flatMap((p) => p.steps || []);
  const run = steps.find((s) => /run-playwright-ci\.mjs/.test((s.inputs && s.inputs.script) || ''));
  const vars = d.variables || {};
  const script = run ? run.inputs.script : '';
  const wd = run ? posix(run.inputs.workingDirectory || '') : '';
  const environment = (vars.Environment && vars.Environment.value) || null;
  const production = !environment || /production/i.test(environment) || !!vars.ProductionConfirmation || (vars.Environment && vars.Environment.allowOverride === true);
  const phase = ((d.process && d.process.phases) || [])[0] || {};
  const limits = [phase.jobTimeoutInMinutes || d.jobTimeoutInMinutes, run && run.timeoutInMinutes].filter((n) => n > 0);
  const missing = STORY_VARS.filter((n) => !(vars[n] && vars[n].allowOverride === true));
  return {
    id: d.id, name: d.name, environment, class: production ? 'production or not fixed' : same(environment, 'Testing') ? 'test' : same(environment, 'Staging') ? 'staging' : 'unknown',
    defaultBranch: String((d.repository && d.repository.defaultBranch) || '').replace(/^refs\/heads\//, ''),
    pool: { id: d.queue && d.queue.pool && d.queue.pool.id, name: d.queue && ((d.queue.pool && d.queue.pool.name) || d.queue.name), hosted: !!(d.queue && d.queue.pool && d.queue.pool.isHosted) },
    automationDir: wd.replace(/^\$\(Build\.SourcesDirectory\)\/?/i, '').replace(/\/+$/, '') || '.',
    ciDir: (/node\s+\x22?([^\s\x22]*?)\/?run-playwright-ci\.mjs/.exec(script) || [null, 'ci'])[1] || '.',
    storyRuns: !run ? 'no: not built by skill 16' : production ? 'no: Production, or the environment is not fixed' : d.queueStatus && d.queueStatus !== 'enabled' ? `no: the pipeline is ${d.queueStatus}` : missing.length ? `no: outdated – skill 16 must add ${missing.join(', ')}` : 'yes',
    mappedSecrets: Object.keys((run && run.environment) || {}), variables: vars, jobMinutes: limits.length ? Math.min(...limits) : 0, groups: (d.variableGroups || []).map((g) => g.id),
  };
}

async function agentState(api, pool) {
  if (pool.hosted) return { state: 'hosted' };
  if (!pool.id) return { state: 'unknown', reason: 'the pool is not visible with this PAT' };
  const r = await api.call('GET', `/_apis/distributedtask/pools/${pool.id}/agents`);
  if (!r.ok) return { state: 'unknown', reason: why(r, 'Agent Pools Read') };
  const online = (r.json.value || []).filter((a) => a.enabled && a.status === 'online').length;
  return { state: online ? 'online' : 'offline', online, total: (r.json.value || []).length };
}

const buildUrl = (b) => (b._links && b._links.web && b._links.web.href) || null;
async function activeBuilds(api, project, id) {
  const r = await api.call('GET', `/${encodeURIComponent(project)}/_apis/build/builds?definitions=${id}&statusFilter=inProgress,notStarted,cancelling,postponed&$top=50`);
  if (!r.ok) throw new Error(`cannot read the builds: ${why(r, 'Build Read')}`);
  return (r.json.value || []).map((b) => ({ id: b.id, number: b.buildNumber, status: b.status, url: buildUrl(b) })).sort((a, b) => a.id - b.id);
}

/** Names the tests read that the pipeline does not deliver: absent, or a secret not mapped to the run step. */
async function checkVariables(api, project, def, ctx, names) {
  const have = new Map(Object.entries(def.variables).map(([k, v]) => [k.toUpperCase(), !!v.isSecret]));
  for (const id of def.groups) {
    const g = await api.call('GET', `/${encodeURIComponent(project)}/_apis/distributedtask/variablegroups/${id}`);
    if (!g.ok || !g.json) return { state: 'unknown', reason: `variable group ${id}: ${why(g, 'Variable Groups Read')}` };
    for (const [k, v] of Object.entries(g.json.variables || {})) have.set(k.toUpperCase(), !!v.isSecret);
  }
  let map = { variables: {}, constants: {} };
  try { map = JSON.parse(fs.readFileSync(path.join(ctx.root, def.automationDir, def.ciDir, 'env-map.json'), 'utf8')); } catch { /* not on this branch yet */ }
  const mapped = new Set(def.mappedSecrets.map((n) => n.toUpperCase()));
  const missing = []; const unmappedSecrets = [];
  for (const n of names) {
    if (map.constants && n in map.constants) continue;
    const spec = (map.variables || {})[n] || {};
    const source = ((spec.source && (spec.source[def.environment] || spec.source.default)) || n).toUpperCase();
    if (!have.has(source)) missing.push(n); else if (have.get(source) && !mapped.has(source)) unmappedSecrets.push(n);
  }
  return { state: missing.length || unmappedSecrets.length ? 'incomplete' : 'ok', missing, unmappedSecrets };
}

/* ---------------- commands ---------------- */

const branchOf = (git) => { const b = git('rev-parse', '--abbrev-ref', 'HEAD'); return b.ok && b.out !== 'HEAD' ? b.out : null; };
export function protectedBranch(git, branch) {
  if (/^(main|master|develop|development|release|production)$/i.test(branch) || /^(release|hotfix)\//i.test(branch)) return true;
  const head = git('symbolic-ref', '--short', 'refs/remotes/origin/HEAD');
  return head.ok && head.out === `origin/${branch}`;
}
function ciState(ctx, git, def) {
  const rel = posix(path.join(def.automationDir, def.ciDir));
  const own = git('show', `HEAD:${rel}/run-playwright-ci.mjs`);
  return own.ok ? (own.out.includes('QC_STORY_SPECS') ? 'present' : 'outdated') : 'missing';
}

async function locate(ctx, a, env) {
  const learning = (() => { try { return fs.readFileSync(path.join(ctx.root, 'Testing', 'project-learning.md'), 'utf8'); } catch { return ''; } })();
  const f = await findDefinition({ api: ctx.api, project: ctx.project, env, id: a.definition, learning });
  return { ...f, def: f.definition ? describeDefinition(f.definition) : null };
}

export async function status(ctx, a) {
  const env = a.env || refuse('--env is required');
  const choice = getChoice(ctx, env);
  const out = { env, choice };
  if (choice === 'local' && a.on !== 'azure') return { ...out, runOn: 'local' };
  await ctx.connect();
  if (!ctx.api) return { ...out, azure: { available: false, reason: ctx.connectError } };
  const f = await locate(ctx, a, env);
  if (!f.def) return { ...out, azure: { available: true, pipeline: null, ...(f.candidates.length ? { candidates: f.candidates } : {}), notes: f.notes } };
  const { def } = f;
  const branch = branchOf(ctx.git);
  const az = {
    available: true, pipeline: { id: def.id, name: def.name, environment: def.environment, class: def.class, foundBy: f.foundBy, pool: def.pool.name, automationDir: def.automationDir },
    storyRuns: def.storyRuns, agent: await agentState(ctx.api, def.pool), busy: (await activeBuilds(ctx.api, ctx.project, def.id)).map((b) => b.url || b.id),
    branch: { name: branch, pushable: !!branch && !protectedBranch(ctx.git, branch), ci: ciState(ctx, ctx.git, def), ciFrom: def.defaultBranch },
    notes: f.notes,
  };
  const ahead = branch ? ctx.git('rev-list', '--count', '@{upstream}..HEAD') : { ok: false };
  az.branch.unpushedCommits = ahead.ok ? Number(ahead.out) : null;
  if (a.vars) az.variables = await checkVariables(ctx.api, ctx.project, def, ctx, csv(a.vars));
  return { ...out, azure: az };
}

/** Repository-relative path of a file inside the automation folder, or a refusal. */
export function allowedFile(ctx, top, def, f) {
  const base = path.resolve(top, def.automationDir);
  const abs = [path.resolve(ctx.root, f), path.resolve(base, f)].find((p) => fs.existsSync(p)) || refuse(`file not found: ${f}`);
  const real = fs.realpathSync.native(abs); const realBase = fs.realpathSync.native(base);
  const inside = path.relative(realBase, real);
  if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) refuse(`outside the automation folder ${def.automationDir}: ${f}`);
  if (!fs.statSync(real).isFile()) refuse(`not a file: ${f}`);
  const segs = posix(inside).split('/');
  if (segs.some((s) => /^\.env|^\.auth$|^\.git$|^node_modules$|^test-results$|^playwright-report$/i.test(s)) || /\.(pem|pfx|p12|key)$/i.test(real)) refuse(`never pushed (credentials, session or generated file): ${f}`);
  return posix(path.relative(fs.realpathSync.native(top), real));
}

export async function push(ctx, a) {
  const { git } = ctx;
  const branch = a.branch || refuse('--branch is required');
  const files = csv(a.files); if (!files.length) refuse('--files is required');
  const current = branchOf(git);
  if (current !== branch) refuse(`the checked-out branch is ${current || 'detached'}, not ${branch}`);
  if (protectedBranch(git, branch)) refuse(`${branch} is a shared branch – work on your own branch`);
  await ctx.connect(); if (!ctx.api) refuse(ctx.connectError);
  const { def } = await locate(ctx, a, a.env || refuse('--env is required')); if (!def) refuse('no team pipeline found for this environment');
  const top = git('rev-parse', '--show-toplevel').out;
  const rel = files.map((f) => allowedFile(ctx, top, def, f));
  const gitTop = makeGit(top);
  const ignored = gitTop('check-ignore', '--', ...rel); if (ignored.ok && ignored.out) refuse(`ignored by git: ${ignored.out.split(/\r?\n/).join(', ')}`);
  // the pipeline's own scripts live on the branch it was created from: a tester's branch gets them once, as they are
  let ciAdded = false;
  const ciRel = posix(path.join(def.automationDir, def.ciDir));
  if (ciState(ctx, git, def) !== 'present' && def.defaultBranch && def.defaultBranch !== branch) {
    if (gitTop('status', '--porcelain', '--', ciRel).out) refuse(`${ciRel} has local changes – commit or discard them first`);
    const fetched = gitTop('fetch', 'origin', def.defaultBranch); if (!fetched.ok) refuse(`cannot fetch ${def.defaultBranch}: ${fetched.err}`);
    if (!gitTop('show', `FETCH_HEAD:${ciRel}/run-playwright-ci.mjs`).out.includes('QC_STORY_SPECS')) refuse(`the pipeline scripts on ${def.defaultBranch} do not support story runs yet – update them with skill 16`);
    const got = gitTop('checkout', 'FETCH_HEAD', '--', ciRel); if (!got.ok) refuse(`cannot copy ${ciRel} from ${def.defaultBranch}: ${got.err}`);
    ciAdded = true; rel.push(ciRel);
  } else if (ciState(ctx, git, def) !== 'present') refuse(`${ciRel} on ${branch} does not support story runs yet – update it with skill 16`);
  const add = gitTop('add', '--', ...rel); if (!add.ok) refuse(`git add failed: ${add.err}`);
  let committed = false;
  if (gitTop('status', '--porcelain', '--', ...rel).out) {
    const label = String(a.label || 'story').replace(/[^\p{L}\p{N} ._#-]/gu, ' ').slice(0, 80);
    // pathspec commit: whatever else the tester has staged stays staged and is not part of it
    const c = gitTop('commit', '-m', `test: Playwright automation for ${label}`, '--', ...rel); if (!c.ok) refuse(`git commit failed: ${c.err || clean(c.out)}`);
    committed = true;
  }
  const p = gitTop('push', 'origin', `HEAD:refs/heads/${branch}`);
  if (!p.ok) refuse(/rejected|non-fast-forward|fetch first/i.test(p.err) ? `the remote branch ${branch} has newer commits – pull first; never forced` : `git push failed: ${p.err}`);
  return { pushed: true, branch, commit: git('rev-parse', 'HEAD').out, committed, files: files.length, pipelineScriptsAdded: ciAdded };
}

export function storyParameters(a) {
  const specs = csv(a.specs).map(posix); const tcs = csv(a.tcs);
  if (!specs.length) refuse('--specs is required');
  for (const s of specs) if (!/^[A-Za-z0-9_][A-Za-z0-9_./-]*\.(spec|test)\.[cm]?[jt]sx?$/.test(s) || s.split('/').includes('..')) refuse(`not a spec path (letters, digits, _ . / - only, relative to the automation folder): ${s}`);
  for (const t of tcs) if (!/^TC-[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(t)) refuse(`not a TC-ID: ${t}`);
  const workers = String(a.workers || '1'); if (!/^[1-9]\d?$/.test(workers)) refuse('--workers must be 1-99');
  // a re-run of named TCs has no smoke stage of its own to judge
  const gate = String(a['smoke-gate'] || (tcs.length ? 'off' : '30')).toLowerCase(); if (gate !== 'off' && !(/^\d{1,3}$/.test(gate) && Number(gate) <= 100)) refuse('--smoke-gate must be 0-100 or off');
  return { QC_STORY_SPECS: specs.join(','), QC_STORY_TCS: tcs.join(','), QC_STORY_WORKERS: workers, QC_STORY_SMOKE_GATE: gate };
}
const minutes = (v) => Math.min(MAX_MINUTES, Math.max(0, Number(v ?? 8) || 0)) * 60000;

export async function queue(ctx, a) {
  const { git } = ctx; const params = storyParameters(a);
  const branch = a.branch || refuse('--branch is required');
  const env = a.env || refuse('--env is required');
  await ctx.connect(); if (!ctx.api) refuse(ctx.connectError);
  const { def } = await locate(ctx, a, env); if (!def) refuse('no team pipeline found for this environment');
  if (def.storyRuns !== 'yes') refuse(`this pipeline cannot run a story – ${def.storyRuns}`);
  const top = git('rev-parse', '--show-toplevel').out; const gitTop = makeGit(top);
  const specs = params.QC_STORY_SPECS.split(',').map((s) => posix(path.join(def.automationDir, s)));
  for (const s of specs) if (!gitTop('cat-file', '-e', `HEAD:${s}`).ok) refuse(`not committed on ${branch}: ${s}`);
  if (gitTop('status', '--porcelain', '--', ...specs).out) refuse('a spec has changes that are not pushed – run push first');
  const remote = gitTop('ls-remote', 'origin', `refs/heads/${branch}`); const head = git('rev-parse', 'HEAD').out;
  if (!remote.ok) refuse(`cannot read the remote branch: ${remote.err}`);
  if (remote.out.split(/\s/)[0] !== head) refuse(`the remote branch ${branch} is not at this commit – run push first`);
  return enqueue(ctx, def, { branch, commit: head, params, maxMinutes: a['max-minutes'] });
}

/** One build at a time per pipeline: waits (bounded) for the others, then queues `commit` of `branch`. */
async function enqueue(ctx, def, { branch, commit: head, params, maxMinutes }) {
  const P = encodeURIComponent(ctx.project);
  const until = ctx.now() + minutes(maxMinutes);
  for (;;) {
    const busy = await activeBuilds(ctx.api, ctx.project, def.id);
    if (!busy.length) {
      const q = await ctx.api.call('POST', `/${P}/_apis/build/builds`, { definition: { id: def.id }, sourceBranch: `refs/heads/${branch}`, sourceVersion: head, parameters: JSON.stringify(params) });
      if (!q.ok) {
        const v = q.json && q.json.customProperties && q.json.customProperties.ValidationResults;
        throw new Error(`Azure DevOps did not accept the build: ${why(q, 'Build Read & execute')}${v ? ` ${v.map((x) => x.message).join('; ').slice(0, 400)}` : ''}`);
      }
      const mine = q.json.id;
      // two testers at the same moment: the older build stays, the later one steps back and waits
      const older = (await activeBuilds(ctx.api, ctx.project, def.id)).filter((b) => b.id < mine);
      if (!older.length) return { state: 'queued', build: { id: mine, number: q.json.buildNumber, url: buildUrl(q.json) }, pipeline: def.name, branch, commit: head };
      const c = await ctx.api.call('PATCH', `/${P}/_apis/build/builds/${mine}`, { status: 'cancelling' });
      if (!c.ok) return { state: 'queued', build: { id: mine, number: q.json.buildNumber, url: buildUrl(q.json) }, pipeline: def.name, branch, commit: head, warning: 'another build of this pipeline started at the same moment' };
      busy.push(...older);
    }
    if (ctx.now() + POLL_MS > until) return { state: 'busy', waitingFor: busy[0], pipeline: def.name };
    await ctx.sleep(POLL_MS);
  }
}

/** Entries of a zip archive (stored or deflated, zip64 sizes included): name -> function returning the bytes. */
export function readZip(buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('the artifact is not a zip archive');
  let count = buf.readUInt16LE(e + 10); let at = buf.readUInt32LE(e + 16);
  if ((count === 0xffff || at === 0xffffffff) && e >= 20 && buf.readUInt32LE(e - 20) === 0x07064b50) {
    const z = Number(buf.readBigUInt64LE(e - 12)); count = Number(buf.readBigUInt64LE(z + 32)); at = Number(buf.readBigUInt64LE(z + 48));
  }
  const out = new Map();
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error('the artifact archive is damaged');
    const method = buf.readUInt16LE(at + 10); const nameLen = buf.readUInt16LE(at + 28); const extraLen = buf.readUInt16LE(at + 30);
    let packed = buf.readUInt32LE(at + 20); const full = buf.readUInt32LE(at + 24); let local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nameLen);
    for (let x = at + 46 + nameLen, end = x + extraLen; x + 4 <= end; x += 4 + buf.readUInt16LE(x + 2)) {
      if (buf.readUInt16LE(x) !== 1) continue;
      let p = x + 4; const next = () => { const v = Number(buf.readBigUInt64LE(p)); p += 8; return v; };
      if (full === 0xffffffff) next();
      if (packed === 0xffffffff) packed = next();
      if (local === 0xffffffff) local = next();
    }
    const entry = { method, packed, local };
    out.set(posix(name), () => {
      const start = entry.local + 30 + buf.readUInt16LE(entry.local + 26) + buf.readUInt16LE(entry.local + 28);
      const data = buf.subarray(start, start + entry.packed);
      if (entry.method === 0) return data;
      if (entry.method === 8) return zlib.inflateRawSync(data);
      throw new Error(`unsupported compression in the artifact: ${name}`);
    });
    at += 46 + nameLen + extraLen + buf.readUInt16LE(at + 32);
  }
  return out;
}

async function failedTasks(ctx, id) {
  const t = await ctx.api.call('GET', `/${encodeURIComponent(ctx.project)}/_apis/build/builds/${id}/timeline`);
  return ((t.ok && t.json && t.json.records) || []).filter((r) => r.type === 'Task' && r.result === 'failed')
    .map((r) => `${r.name}: ${((r.issues || []).filter((i) => i.type === 'error').map((i) => clean(i.message)).slice(0, 2).join(' | ') || 'failed').slice(0, 400)}`);
}

export async function wait(ctx, a) {
  const id = String(a.build || ''); if (!/^\d+$/.test(id)) refuse('--build <id> is required');
  const outRoot = a.out || refuse('--out <folder> is required');
  await ctx.connect(); if (!ctx.api) refuse(ctx.connectError);
  const P = encodeURIComponent(ctx.project);
  const until = ctx.now() + minutes(a['max-minutes']);
  let b = null; let misses = 0;
  for (;;) {
    let problem;
    try { const r = await ctx.api.call('GET', `/${P}/_apis/build/builds/${id}`); if (r.ok) { b = r.json; misses = 0; } else if (r.status === 404 || r.status === 401 || r.status === 403) refuse(`cannot read build ${id}: ${why(r, 'Build Read')}`); else problem = why(r, 'Build Read'); }
    catch (e) { if (e instanceof Refused) throw e; problem = (e.cause && e.cause.code) || e.message; }
    if (problem && ++misses > 5) throw new Error(`Azure DevOps stopped answering: ${problem}`); // a short network drop is ridden out
    if (b && b.status === 'completed') break;
    if (ctx.now() + POLL_MS > until) return { state: b ? (b.status === 'notStarted' ? 'waiting for an agent' : 'running') : 'unknown', build: { id: Number(id), url: b && buildUrl(b) } };
    await ctx.sleep(POLL_MS);
  }
  const build = { id: Number(id), number: b.buildNumber, result: b.result, url: buildUrl(b), commit: b.sourceVersion };
  const art = await ctx.api.call('GET', `/${P}/_apis/build/builds/${id}/artifacts?artifactName=${RESULTS_ARTIFACT}`);
  const noResults = async (reason) => ({ state: 'finished', outcome: 'no_results', reason, build, failedTasks: await failedTasks(ctx, id) });
  if (!art.ok || !(art.json && art.json.resource && art.json.resource.downloadUrl)) return noResults(b.result === 'canceled' ? 'the build was cancelled' : 'the build published no test results');
  const zip = readZip(await ctx.api.download(art.json.resource.downloadUrl));
  const names = [...zip.keys()]; const sumName = names.find((n) => /(^|\/)final\/summary\.json$/.test(n));
  const summary = sumName ? JSON.parse(zip.get(sumName)().toString('utf8')) : null;
  if (!summary || summary.kind !== 'story') return noResults('the build holds no story result – was it queued by this script?');
  const base = sumName.slice(0, -'final/summary.json'.length);
  const dir = path.resolve(ctx.root, outRoot, id); fs.mkdirSync(dir, { recursive: true });
  const shown = (p) => posix(path.relative(ctx.root, p));
  for (const t of summary.tests) {
    const shots = [];
    for (const [i, s] of (t.screenshots || []).entries()) {
      if (t.status !== 'FAIL' || !zip.has(base + s)) continue;
      const slug = (v) => String(v || '').replace(/[^A-Za-z0-9-]+/g, '-').slice(0, 40);
      const file = path.join(dir, `${slug(t.tc)}-${slug(t.stage)}-${slug(t.project)}-L${Number(t.line) || 0}-${summary.tests.indexOf(t)}-${i + 1}${/\.jpe?g$/i.test(s) ? '.jpg' : '.png'}`);
      fs.writeFileSync(file, zip.get(base + s)()); shots.push(shown(file));
    }
    t.screenshots = shots;
  }
  fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  const pick = (st) => summary.tests.filter((t) => t.status === st);
  return {
    state: 'finished', outcome: summary.outcome, reason: summary.reason, build, totals: summary.totals, stages: summary.stages,
    failed: pick('FAIL').map((t) => ({ tc: t.tc, title: t.title, stage: t.stage, project: t.project, error: String(t.error || '').slice(0, 500), screenshot: t.screenshots[0] || null })),
    skipped: pick('SKIP').map((t) => ({ tc: t.tc, reason: t.reason })), notRun: pick('NOT_RUN').map((t) => ({ tc: t.tc, reason: t.reason })),
    problems: summary.infraErrors, results: shown(path.join(dir, 'summary.json')),
  };
}

/* ---------------- entry ---------------- */

/** connect() is lazy: a tester who runs locally never needs a PAT or the network. */
export function makeContext(a, { git, api, now = Date.now, sleep = sleepReal } = {}) {
  const root = path.resolve(a.root || process.cwd());
  const g = git || makeGit(root);
  const url = g('remote', 'get-url', 'origin');
  const remote = parseRemote(url.ok ? url.out : '');
  const ctx = { root, git: g, remote, project: a.project || (remote && remote.project), api: api || null, connectError: null, now, sleep };
  ctx.connect = async () => {
    if (ctx.api || ctx.connectError) return;
    if (!ctx.project) { ctx.connectError = 'the repository is not in Azure DevOps (git remote "origin") – name the project with --project'; return; }
    const org = a.org || (remote && remote.org);
    const auth = await getValidatedPat({ org, cwd: root });
    if (!auth.ok) { ctx.connectError = `no access to Azure DevOps (${auth.reason}) – run skill 0's set-azure-devops-pat in your own terminal`; ctx.authFailed = true; return; }
    ctx.api = makeApi({ org: auth.org, token: auth.token, apiVersion: a['api-version'] || '7.1' });
  };
  return ctx;
}

export async function main(argv, deps) {
  const a = {}; const pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : 'true'; else pos.push(argv[i]);
  }
  const commands = { status, push, queue, wait, choice: async (ctx) => setChoice(ctx, a.env || refuse('--env is required'), a.set) };
  const ctx = makeContext(a, deps);
  try {
    if (!commands[pos[0]]) refuse('usage: pipeline-run.mjs status|choice|push|queue|wait … (see the header of this file)');
    return { code: 0, out: await commands[pos[0]](ctx, a) };
  } catch (e) {
    if (e instanceof Refused) return { code: ctx.authFailed ? 4 : 2, out: { refused: e.message, ...e.extra } };
    return { code: 1, out: { error: clean((e.cause && e.cause.code ? `${e.message} (${e.cause.code})` : e.message)) } };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await main(process.argv.slice(2));
  console.log(JSON.stringify(r.out));
  process.exitCode = r.code; // never process.exit(): open fetch handles crash Node on Windows
}
