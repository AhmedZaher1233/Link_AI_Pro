#!/usr/bin/env node
// Pre-flight verification: authentication, read access, and the permissions the
// pipeline work needs. Read-only – it never changes anything in Azure DevOps.
//   node scripts/check-permissions.mjs --org https://dev.azure.com/Contoso --project MyProject \
//     --repo MyRepo --branch develop --queue "Self-Hosted Linux" --groups "<one variable group per environment>" [--out preflight.json]
//     [--api-version 6.0]   (an older self-hosted Azure DevOps Server; default 7.1)
// Prints variable NAMES and isSecret flags only – never variable values.
import fs from 'node:fs';
import { getValidatedPat, authHeader } from './lib/pat.mjs';

const a = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1];

async function main() {
const auth = await getValidatedPat({ org: a.org, mcpConfig: a['mcp-config'] });
const report = { authenticated: auth.ok, organization: auth.org || null, tokenSource: auth.source || null, user: auth.user || null, checks: [], missing: [] };
const done = (code) => {
  const out = JSON.stringify(report, null, 2);
  if (a.out) fs.writeFileSync(a.out, out);
  console.log(out);
  return code; // exitCode set by the caller: process.exit() with open fetch handles crashes Node on Windows
};
if (!auth.ok) { report.reason = auth.reason; report.notes = auth.notes; return done(4); }

async function call(method, path, body, apiVersion = a['api-version'] || '7.1') {
  const url = `${auth.org}${path}${path.includes('?') ? '&' : '?'}api-version=${apiVersion}`;
  const res = await fetch(url, { method, headers: { Authorization: authHeader(auth.token), Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, ok: res.ok, json };
}
function check(name, ok, detail) {
  report.checks.push({ check: name, ok, ...(detail ? { detail } : {}) });
  if (!ok) report.missing.push(name);
  return ok;
}
const P = encodeURIComponent(a.project || '');

const proj = await call('GET', `/_apis/projects/${P}`);
if (!check('Read project', proj.ok, proj.ok ? { id: proj.json.id, name: proj.json.name } : { status: proj.status })) return done(5);
const projectId = proj.json.id;

if (a.repo) {
  const repo = await call('GET', `/${P}/_apis/git/repositories/${encodeURIComponent(a.repo)}`);
  check('Read repository (Code: Read)', repo.ok, repo.ok ? { id: repo.json.id, name: repo.json.name, defaultBranch: repo.json.defaultBranch } : { status: repo.status });
  if (repo.ok && a.branch) {
    const ref = await call('GET', `/${P}/_apis/git/repositories/${repo.json.id}/refs?filter=${encodeURIComponent(`heads/${a.branch}`)}`);
    const exact = ref.ok && (ref.json.value || []).find((r) => r.name === `refs/heads/${a.branch}`);
    check(`Branch '${a.branch}' exists`, !!exact, exact ? { objectId: exact.objectId } : { status: ref.status });
  }
}

const defs = await call('GET', `/${P}/_apis/build/definitions?$top=200`);
check('Read build definitions (Build: Read)', defs.ok, defs.ok ? { existing: (defs.json.value || []).map((d) => d.name) } : { status: defs.status });

if (a.queue) {
  const q = await call('GET', `/${P}/_apis/distributedtask/queues?queueName=${encodeURIComponent(a.queue)}`);
  const queue = q.ok && (q.json.value || [])[0];
  if (check(`Agent queue '${a.queue}' visible in project (Agent Pools: Read)`, !!queue, queue ? { queueId: queue.id, poolId: queue.pool?.id, hosted: queue.pool?.isHosted } : { status: q.status })) {
    report.queue = { id: queue.id, name: queue.name, poolId: queue.pool?.id, hosted: !!queue.pool?.isHosted };
    if (!queue.pool?.isHosted) {
      const ag = await call('GET', `/_apis/distributedtask/pools/${queue.pool.id}/agents?includeCapabilities=true`);
      if (ag.ok) {
        report.agents = (ag.json.value || []).map((x) => {
          const caps = { ...(x.systemCapabilities || {}), ...(x.userCapabilities || {}) };
          return { name: x.name, status: x.status, enabled: x.enabled, os: caps['Agent.OS'] || null, osDescription: caps['Agent.OSDescription'] || null, node: caps.node || caps['node.js'] || null, npm: caps.npm || null, version: x.version };
        });
        check('At least one enabled, online agent', report.agents.some((x) => x.enabled && x.status === 'online'));
      } else check('Read agent capabilities', false, { status: ag.status, hint: 'Agent OS cannot be determined – ask the user.' });
    }
  }
}

if (a.groups) {
  report.variableGroups = [];
  for (const name of a.groups.split(',').map((s) => s.trim()).filter(Boolean)) {
    const g = await call('GET', `/${P}/_apis/distributedtask/variablegroups?groupName=${encodeURIComponent(name)}`);
    const grp = g.ok && (g.json.value || []).find((x) => x.name === name);
    if (check(`Variable group '${name}' readable (Variable Groups: Read)`, !!grp, grp ? undefined : { status: g.status })) {
      report.variableGroups.push({
        id: grp.id, name: grp.name, type: grp.type,
        variables: Object.entries(grp.variables || {}).map(([k, v]) => ({ name: k, isSecret: !!v.isSecret })),
      });
    }
  }
}

// Permission evaluation (user permissions; PAT scope problems surface as 401/403 above).
const nsList = await call('GET', '/_apis/securitynamespaces');
if (nsList.ok) {
  const findNs = (name) => (nsList.json.value || []).find((n) => n.name === name);
  const evals = [];
  const build = findNs('Build');
  if (build) {
    for (const action of ['ViewBuildDefinition', 'EditBuildDefinition', 'QueueBuilds']) {
      const act = build.actions.find((x) => x.name === action);
      if (act) evals.push({ label: `Build.${action}`, securityNamespaceId: build.namespaceId, token: projectId, permissions: act.bit });
    }
  }
  const lib = findNs('Library');
  if (lib && report.variableGroups) {
    for (const g of report.variableGroups) {
      for (const action of ['View', 'Use']) {
        const act = lib.actions.find((x) => x.name === action);
        if (act) evals.push({ label: `Library.${action} on '${g.name}'`, securityNamespaceId: lib.namespaceId, token: `Library/${projectId}/VariableGroup/${g.id}`, permissions: act.bit });
      }
    }
  }
  if (evals.length) {
    const r = await call('POST', '/_apis/security/permissionevaluationbatch', { alwaysAllowAdministrators: true, evaluations: evals.map(({ label, ...e }) => e) }, '7.1-preview.1');
    if (r.ok) (r.json.evaluations || []).forEach((e, i) => check(`Permission ${evals[i].label}`, !!e.value));
    else check('Evaluate permissions', false, { status: r.status, hint: 'Permission evaluation not available with this token; permissions will be confirmed on first write.' });
  }
} else check('Read security namespaces', false, { status: nsList.status });

return done(report.missing.length ? 5 : 0);
}

main().then((code) => { process.exitCode = code; }, (e) => { console.error(e.message); process.exitCode = 1; });
