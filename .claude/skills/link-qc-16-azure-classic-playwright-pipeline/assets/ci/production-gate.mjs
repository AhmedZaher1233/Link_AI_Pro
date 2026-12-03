#!/usr/bin/env node
// Production Safety Gate (runs in the Classic pipeline before any test executes).
//
// For Environment != Production: writes a non-authorizing result and exits 0 (no-op).
// For Environment == Production, ALL of the following must hold, otherwise exit 3:
//   1. The run was queued manually by a person (no CI / schedule / PR triggers).
//   2. The safety scan of the exact selected module allows it: every test file is
//      'safe', or 'potentially-unsafe' with a valid, hash-matching approval committed
//      in ci/production-safety-approvals.json. 'unsafe' and 'unverified' are never allowed.
//   3. The queue-time variable ProductionConfirmation equals exactly:
//        AUTHORIZE PRODUCTION <TestModule> <branch name>
//      It has no default value, so it must be typed for every run. It is an ADDITIONAL
//      requirement and can never override a failed safety scan.
//
// Usage:
//   node ci/production-gate.mjs --environment "$(Environment)" --module "$(TestModule)" \
//     --confirmation "$(ProductionConfirmation)" --config playwright.config.ts \
//     --modules ci/modules.json --approvals ci/production-safety-approvals.json \
//     --out "$(Agent.TempDirectory)/production-gate.json" --audit-dir "$(Build.ArtifactStagingDirectory)/production-audit"
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, log, writeJson } from './lib/common.mjs';
import { scan, toMarkdown } from './production-safety-scan.mjs';

const a = parseArgs(process.argv.slice(2));
const environment = String(a.environment || '').trim();
const moduleName = String(a.module || 'All').trim() || 'All';
const confirmation = String(a.confirmation ?? '').trim();
const out = path.resolve(a.out || 'production-gate.json');
const auditDir = a['audit-dir'] ? path.resolve(a['audit-dir']) : null;
const branch = (process.env.BUILD_SOURCEBRANCH || '').replace(/^refs\/heads\//, '');
const commit = process.env.BUILD_SOURCEVERSION || null;
const reason = process.env.BUILD_REASON || 'Manual';
const MANUAL_REASONS = ['Manual', 'UserCreated'];

function finish(result, code) {
  writeJson(out, result);
  if (auditDir) {
    fs.mkdirSync(auditDir, { recursive: true });
    writeJson(path.join(auditDir, 'production-audit.json'), { ...result, scan: result.scan ? { ...result.scan, tests: result.scan.tests.map((t) => ({ testFile: t.testFile, classification: t.classification, allowed: t.allowed, approvalStatus: t.approvalStatus, contentHash: t.contentHash })) } : undefined });
    if (result.scan) fs.writeFileSync(path.join(auditDir, 'production-safety-scan.md'), toMarkdown(result.scan));
    log.setVar('PW_AUDIT_READY', 'true');
  }
  process.exit(code);
}

const base = {
  environment, module: moduleName, branch, commit, buildId: process.env.BUILD_BUILDID || null,
  buildNumber: process.env.BUILD_BUILDNUMBER || null, requestedFor: process.env.BUILD_REQUESTEDFOR || null,
  buildReason: reason, evaluatedAt: new Date().toISOString(),
};

if (!['Testing', 'Staging', 'Production'].includes(environment)) {
  log.error(`Environment must be exactly Testing, Staging or Production (received '${environment}').`);
  finish({ ...base, authorized: false, outcome: 'invalid-environment' }, 3);
}

if (environment !== 'Production') {
  log.info(`Environment is ${environment}; production gate not required.`);
  finish({ ...base, authorized: false, outcome: 'not-production' }, 0);
}

log.section('Production Safety Gate');
log.info(`Branch: ${branch} | Commit: ${commit} | Module: ${moduleName} | Requested for: ${base.requestedFor} | Reason: ${reason}`);

if (!MANUAL_REASONS.includes(reason)) {
  log.error(`Production runs must be queued manually by a person (build reason was '${reason}').`);
  finish({ ...base, authorized: false, outcome: 'blocked-non-manual-trigger' }, 3);
}

let result;
try {
  result = await scan({
    configFile: a.config, modulesFile: a.modules || 'ci/modules.json', moduleName,
    approvalsFile: a.approvals, listMode: 'playwright', // the pipeline has node_modules: require exact listing
  });
} catch (e) {
  log.error(`Safety scan could not complete – treating the suite as unverified: ${e.message}`);
  finish({ ...base, authorized: false, outcome: 'blocked-scan-error' }, 3);
}
console.log(toMarkdown(result));

if (!result.allowed) {
  for (const b of result.blockedTests) log.error(`Blocked for Production: ${b.testFile} (${b.classification}; approval: ${b.approvalStatus})`);
  finish({ ...base, scan: result, scanOutcome: result.overallClassification, confirmation: 'not-evaluated', authorized: false, outcome: 'blocked-unsafe-or-unverified' }, 3);
}

const expected = `AUTHORIZE PRODUCTION ${result.module} ${branch}`;
if (!confirmation || /^\$\(.+\)$/.test(confirmation)) {
  log.error(`Explicit confirmation missing. Queue the run again and set ProductionConfirmation to exactly: ${expected}`);
  finish({ ...base, scan: result, scanOutcome: result.overallClassification, confirmation: 'missing', authorized: false, outcome: 'blocked-no-confirmation' }, 3);
}
if (confirmation !== expected) {
  log.error(`ProductionConfirmation does not match. Expected exactly: ${expected}`);
  finish({ ...base, scan: result, scanOutcome: result.overallClassification, confirmation: 'mismatch', authorized: false, outcome: 'blocked-confirmation-mismatch' }, 3);
}

log.info(`Production execution authorized for module '${result.module}' on '${branch}' (${result.testFileCount} file(s), ${result.testCount ?? 'unknown'} test(s)).`);
finish({ ...base, module: result.module, scan: result, scanOutcome: result.overallClassification, confirmation: 'matched', authorized: true, outcome: 'authorized' }, 0);
