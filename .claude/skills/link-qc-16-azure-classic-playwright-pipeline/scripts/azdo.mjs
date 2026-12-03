#!/usr/bin/env node
// Minimal Azure DevOps REST client for the skill.
//   node scripts/azdo.mjs auth  [--org https://dev.azure.com/Contoso]
//   node scripts/azdo.mjs GET   "/MyProject/_apis/git/repositories" [--save out.json]
//   node scripts/azdo.mjs POST  "/MyProject/_apis/build/definitions" --body def.json
//   node scripts/azdo.mjs GET   "/MyProject/_apis/git/repositories/<id>/items?scopePath=/Testing&recursionLevel=Full&versionDescriptor.version=<branch>&versionDescriptor.versionType=branch&%24format=zip&download=true" --out testing.zip
// Paths are relative to the organization URL (cloud: https://dev.azure.com/{ORG}; self-hosted: https://{host}/{Collection}).
// api-version=7.1 is appended if absent (--api-version 6.0 for an older self-hosted server).
// The PAT is resolved by scripts/lib/pat.mjs and sent only in the Authorization header – never printed.
// Exit codes: 0 ok · 1 HTTP error · 2 usage · 4 authentication/authorization.
// process.exitCode is used instead of process.exit() – exiting with fetch handles open crashes Node on Windows.
import fs from 'node:fs';
import { getValidatedPat, authHeader } from './lib/pat.mjs';

async function main() {
  const argv = process.argv.slice(2);
  const opts = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) opts[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
    else pos.push(argv[i]);
  }
  const [cmd, resource] = pos;

  const auth = await getValidatedPat({ org: opts.org, mcpConfig: opts['mcp-config'] });
  if (cmd === 'auth') {
    console.log(JSON.stringify({ authenticated: auth.ok, organization: auth.org || null, tokenSource: auth.source || null, user: auth.user || null, reason: auth.reason || null, notes: auth.notes }, null, 2));
    return auth.ok ? 0 : 4;
  }
  if (!auth.ok) {
    console.error(JSON.stringify({ authenticated: false, reason: auth.reason, notes: auth.notes }, null, 2));
    return 4;
  }
  if (!cmd || !resource) { console.error('Usage: azdo.mjs <auth|GET|POST|PUT|PATCH|DELETE> <path> [--body file] [--out file] [--save file] [--org url] [--api-version v]'); return 2; }
  const method = cmd.toUpperCase();
  if (method === 'DELETE' && opts['i-have-user-approval'] !== 'true') {
    console.error('DELETE requires --i-have-user-approval true (the skill never deletes Azure DevOps resources without explicit approval).');
    return 2;
  }
  let url = `${auth.org}${resource.startsWith('/') ? '' : '/'}${resource}`;
  if (!/[?&]api-version=/.test(url)) url += `${url.includes('?') ? '&' : '?'}api-version=${opts['api-version'] || '7.1'}`;

  const headers = { Authorization: authHeader(auth.token), Accept: opts.out ? '*/*' : 'application/json' };
  let body;
  if (opts.body) { body = fs.readFileSync(opts.body, 'utf8'); headers['Content-Type'] = opts['content-type'] || 'application/json'; }

  const res = await fetch(url, { method, headers, body, redirect: 'manual' });
  if (res.status === 203 || (res.status >= 300 && res.status < 400)) {
    console.error(JSON.stringify({ status: res.status, error: 'Authentication was rejected (sign-in redirect). Check the PAT scopes/expiry.' }));
    return 4;
  }
  if (opts.out && res.ok) {
    fs.writeFileSync(opts.out, Buffer.from(await res.arrayBuffer()));
    console.log(JSON.stringify({ status: res.status, savedTo: opts.out }));
    return 0;
  }
  const text = await res.text();
  let parsed;
  try { parsed = JSON.parse(text); } catch { parsed = text.slice(0, 4000); }
  const output = JSON.stringify(res.ok ? parsed : { status: res.status, error: parsed }, null, 2);
  if (opts.save) fs.writeFileSync(opts.save, output);
  console.log(opts.save ? JSON.stringify({ status: res.status, savedTo: opts.save }) : output);
  return res.ok ? 0 : (res.status === 401 || res.status === 403 ? 4 : 1);
}

main().then((code) => { process.exitCode = code; }, (e) => { console.error(e.message); process.exitCode = 1; });
