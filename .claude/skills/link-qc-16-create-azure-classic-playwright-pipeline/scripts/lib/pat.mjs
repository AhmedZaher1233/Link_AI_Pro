// Azure DevOps PAT discovery — the Link QC suite's variables first. Priority:
//   1. the `azure-devops` MCP server entry in mcp.json: env.PERSONAL_ACCESS_TOKEN (cloud server) or
//      env.AZURE_DEVOPS_PAT (self-hosted server) — a literal value, or ${VAR} / ${env:VAR} resolved from the environment.
//      The optional `azure-devops-attachments` entry is never read (it carries no token).
//   2. AZURE_DEVOPS_PAT, AZURE_DEVOPS_PAT_B64, PERSONAL_ACCESS_TOKEN from the process environment, then (Windows) the
//      user and system registry environment — every distinct value is a candidate.
//   3. nothing found -> the caller tells the user to run skill 1's set-azure-devops-pat script in their own terminal.
// A value may be the raw PAT or the suite's encoded form base64(":" + PAT) (what skill 1 stores in
// AZURE_DEVOPS_PAT_B64 and what the cloud MCP server reads as PERSONAL_ACCESS_TOKEN); toRawPat() tells them apart.
// The token value is NEVER printed, logged, written to disk or put in a URL.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/** Keys read from the MCP entry's env block, in order. */
export const MCP_KEYS = ['PERSONAL_ACCESS_TOKEN', 'AZURE_DEVOPS_PAT'];
/** Variables read from the local environment, in order (skill 1's two first, the legacy name last). */
export const ENV_NAMES = ['AZURE_DEVOPS_PAT', 'AZURE_DEVOPS_PAT_B64', 'PERSONAL_ACCESS_TOKEN'];
const SERVER = 'azure-devops';
const SKIP_SERVERS = new Set(['azure-devops-attachments']);
const SERVER_PACKAGES = ['@azure-devops/mcp', '@tiberriver256/mcp-server-azure-devops'];
const ORG_URL_KEY = 'AZURE_DEVOPS_ORG_URL';

export function candidateMcpFiles(explicit, cwd = process.cwd()) {
  if (explicit) return [path.resolve(explicit)];
  const home = os.homedir();
  const list = [
    path.join(cwd, '.mcp.json'), path.join(cwd, 'mcp.json'), path.join(cwd, '.vscode', 'mcp.json'),
    path.join(cwd, '.claude', 'mcp.json'), path.join(home, '.claude.json'), path.join(home, '.claude', 'mcp.json'),
  ];
  if (process.env.APPDATA) list.push(path.join(process.env.APPDATA, 'Claude', 'claude_desktop_config.json'));
  list.push(path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json'));
  list.push(path.join(home, '.config', 'Claude', 'claude_desktop_config.json'));
  return [...new Set(list)];
}

/** The entry named `azure-devops` wins; otherwise the first entry that runs a known Azure DevOps server package. */
export function findAzureDevOpsServer(json, cwd) {
  const pools = [json.mcpServers, json.servers];
  if (json.projects && json.projects[cwd]) pools.push(json.projects[cwd].mcpServers);
  let byPackage = null;
  for (const pool of pools) {
    if (!pool) continue;
    for (const [name, cfg] of Object.entries(pool)) {
      if (SKIP_SERVERS.has(name) || !cfg) continue;
      if (name === SERVER) return { name, cfg };
      const args = cfg.args || [];
      if (!byPackage && args.some((a) => SERVER_PACKAGES.some((p) => String(a).includes(p)))) byPackage = { name, cfg };
    }
  }
  return byPackage;
}

/** Cloud: the organization name after the package in the MCP args (["-y", "@azure-devops/mcp", "{ORG}", …]). */
function orgFromArgs(args = []) {
  const i = args.findIndex((a) => String(a).includes('@azure-devops/mcp'));
  const next = i > -1 ? args[i + 1] : null;
  return next && !String(next).startsWith('-') ? String(next) : null;
}

/** Self-hosted: env.AZURE_DEVOPS_ORG_URL (https://{host}/{Collection}); cloud: the name in the args. */
function orgFromServer(cfg, resolve) {
  const raw = cfg.env && cfg.env[ORG_URL_KEY];
  if (raw) {
    const r = resolve(raw);
    if (r.token && !/\$\{/.test(r.token)) return r.token;
  }
  return orgFromArgs(cfg.args);
}

function resolveReference(value, env, readWinEnv) {
  const m = /^\$\{(?:env:)?([A-Za-z_][A-Za-z0-9_]*)\}$|^\$([A-Za-z_][A-Za-z0-9_]*)$/.exec(String(value).trim());
  if (!m) return { literal: true, token: String(value) };
  const name = m[1] || m[2];
  return { literal: false, reference: name, token: env[name] || readWinEnv(name) || null };
}

const WIN_KEYS = { user: 'HKCU\\Environment', machine: 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment' };

/** Every distinct local value of a variable: process env, then (Windows) user and machine registry scopes.
 *  The process copy goes stale when the user renews the PAT without restarting, so all scopes are candidates. */
function localEnvCandidates(name, env, readWinEnv) {
  const out = [];
  const add = (token, source) => { if (token && !out.some((c) => c.token === token)) out.push({ token, source }); };
  add(env[name], `process environment ${name}`);
  add(readWinEnv(name, ['user']), `Windows user environment ${name}`);
  add(readWinEnv(name, ['machine']), `Windows system environment ${name}`);
  return out;
}

function readWindowsEnv(name, scopes = ['user', 'machine']) {
  if (process.platform !== 'win32') return null;
  for (const key of scopes.map((s) => WIN_KEYS[s])) {
    try {
      const outp = execFileSync('reg', ['query', key, '/v', name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const line = outp.split(/\r?\n/).find((l) => l.trim().startsWith(name));
      if (line) {
        const parts = line.trim().split(/\s{2,}|\t/);
        const v = parts[parts.length - 1];
        if (v && v !== name) return v;
      }
    } catch { /* not present */ }
  }
  return null;
}

/** The raw PAT behind a stored value. The suite's encoded form base64(":" + PAT) decodes — and re-encodes to the same
 *  text — to printable ASCII starting with ":"; anything else is already a raw PAT. */
export function toRawPat(value) {
  const v = String(value ?? '').trim();
  if (!v) return null;
  if (v.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(v)) {
    const dec = Buffer.from(v, 'base64').toString('latin1');
    if (dec.length > 1 && dec.startsWith(':') && /^[\x21-\x7e]+$/.test(dec) && Buffer.from(dec, 'latin1').toString('base64') === v) return dec.slice(1);
  }
  return v;
}

/** Candidates in priority order. `env` / `readWinEnv` / `cwd` are injectable so the harness needs no real token. */
export function discoverPat({ mcpConfig, env = process.env, readWinEnv = readWindowsEnv, cwd = process.cwd() } = {}) {
  const notes = [];
  const candidates = [];
  let orgHint = null;
  const add = (value, source) => {
    const token = toRawPat(value);
    if (token && !candidates.some((c) => c.token === token)) candidates.push({ token, source });
  };
  const resolve = (value) => resolveReference(value, env, readWinEnv);
  // Priority 1: mcp.json
  let sawServer = false;
  for (const file of candidateMcpFiles(mcpConfig, cwd)) {
    if (!fs.existsSync(file)) continue;
    let json;
    try { json = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { notes.push(`${file}: not valid JSON`); continue; }
    const server = findAzureDevOpsServer(json, cwd);
    if (!server) { notes.push(`${file}: no azure-devops MCP server`); continue; }
    sawServer = true;
    orgHint = orgHint || orgFromServer(server.cfg, resolve);
    const key = MCP_KEYS.find((k) => server.cfg.env && server.cfg.env[k]);
    if (!key) { notes.push(`${file}: ${server.name} server has no ${MCP_KEYS.join(' / ')} in env`); continue; }
    const r = resolve(server.cfg.env[key]);
    if (r.literal && /\$\{/.test(r.token)) { notes.push(`${file}: unresolvable placeholder in ${key}`); continue; }
    if (r.token) add(r.token, r.literal ? `mcp.json literal ${key} (${file})` : `mcp.json reference \${${r.reference}} (${file})`);
    else notes.push(`${file}: ${key} references \${${r.reference}} but that variable is not set`);
  }
  if (!sawServer && !notes.length) notes.push('No mcp.json with an azure-devops server was found in the known locations.');
  // Priority 2: local environment
  const before = candidates.length;
  for (const name of ENV_NAMES) for (const c of localEnvCandidates(name, env, readWinEnv)) add(c.token, c.source);
  if (candidates.length === before) {
    notes.push(`None of ${ENV_NAMES.join(', ')} adds a value from the process environment${process.platform === 'win32' ? ' or the Windows registry environment' : ''}.`);
  }
  const first = candidates[0] || null;
  return { candidates, token: first ? first.token : null, source: first ? first.source : null, orgHint, notes };
}

export function authHeader(token) {
  return `Basic ${Buffer.from(`:${token}`).toString('base64')}`;
}

export function normalizeOrg(org) {
  if (!org) throw new Error('Organization URL is required (e.g. https://dev.azure.com/{ORG}, or https://{host}/{Collection} for a self-hosted server).');
  if (!/^https?:\/\//.test(org)) org = `https://dev.azure.com/${org}`;
  return org.replace(/\/+$/, '');
}

/** Validate a token against an org. 203/302 means the PAT was rejected (sign-in page). */
export async function validatePat(org, token) {
  let res;
  try {
    res = await fetch(`${normalizeOrg(org)}/_apis/connectionData`, {
      headers: { Authorization: authHeader(token), Accept: 'application/json' }, redirect: 'manual',
    });
  } catch (e) {
    return { ok: false, status: 'network-error', error: (e.cause && e.cause.code) || e.message };
  }
  if (res.status !== 200) return { ok: false, status: res.status };
  const body = await res.json().catch(() => ({}));
  const user = body.authenticatedUser || {};
  const anonymous = !user.id || /anonymous/i.test(user.providerDisplayName || '');
  return { ok: !anonymous, status: res.status, user: user.providerDisplayName || null };
}

/** Full flow: discover in priority order and try every distinct candidate until one is accepted
 *  (a stale process copy must not hide a renewed registry value). `validate` is injectable for the harness. */
export async function getValidatedPat({ org, mcpConfig, env, readWinEnv, cwd, validate = validatePat } = {}) {
  const d = discoverPat({ mcpConfig, env, readWinEnv, cwd });
  const orgUrl = org || d.orgHint;
  if (!orgUrl) return { ok: false, reason: 'no-org', notes: d.notes };
  if (!d.candidates.length) return { ok: false, reason: 'not-found', org: normalizeOrg(orgUrl), notes: d.notes };
  for (const [i, a] of d.candidates.entries()) {
    const source = i ? `${a.source} (fallback after the previous token was rejected)` : a.source;
    const v = await validate(orgUrl, a.token);
    if (v.ok) return { ok: true, token: a.token, source, org: normalizeOrg(orgUrl), user: v.user, notes: d.notes };
    if (v.status === 'network-error') {
      d.notes.push(`Could not reach ${normalizeOrg(orgUrl)} (${v.error}). Check network/proxy access to Azure DevOps.`);
      return { ok: false, reason: 'network-error', org: normalizeOrg(orgUrl), notes: d.notes };
    }
    d.notes.push(`${a.source}: rejected by Azure DevOps (HTTP ${v.status})`);
  }
  return { ok: false, reason: 'rejected', org: normalizeOrg(orgUrl), notes: d.notes };
}
