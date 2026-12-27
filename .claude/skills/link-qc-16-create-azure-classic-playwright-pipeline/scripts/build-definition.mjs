#!/usr/bin/env node
// Builds Azure DevOps CLASSIC (designer, process.type = 1) build definition JSON.
// Never YAML.
//
//   node scripts/azdo.mjs GET "/_apis/distributedtask/tasks" --org <org> --save tasks.json
//   node scripts/build-definition.mjs --config pipeline-config.json --tasks tasks.json --env-map <repo>/Testing/Automation/ci/env-map.json --out-dir defs
//
// Task IDs and input names are resolved from tasks.json (the organization's real task
// catalog), so nothing is guessed. An unknown task or input aborts generation.
// See references/classic-pipeline-definition.md for the pipeline-config.json schema.
import fs from 'node:fs';
import path from 'node:path';

const a = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1];
const die = (m) => { console.error(`build-definition: ${m}`); process.exit(2); };
if (!a.config || !a.tasks) die('--config and --tasks are required');

const cfg = JSON.parse(fs.readFileSync(a.config, 'utf8'));
const catalogRaw = JSON.parse(fs.readFileSync(a.tasks, 'utf8'));
const catalog = catalogRaw.value || catalogRaw;
const envMap = a['env-map'] ? JSON.parse(fs.readFileSync(a['env-map'], 'utf8')) : { variables: {} };
const outDir = path.resolve(a['out-dir'] || 'defs');
const preflight = a.preflight ? JSON.parse(fs.readFileSync(a.preflight, 'utf8')) : null;
const ENVS = ['Testing', 'Staging', 'Production'];

for (const k of ['name', 'project', 'repository', 'queue', 'agentOs', 'automationDir', 'nodeVersion', 'installCommand', 'browserInstallCommand', 'variableGroups', 'mode']) {
  if (cfg[k] === undefined || cfg[k] === null || cfg[k] === '') die(`pipeline-config.json is missing '${k}'`);
}
if (!cfg.repository.branch) die('repository.branch is required – the user must provide the automation branch explicitly.');
if (!['single', 'per-environment'].includes(cfg.mode)) die("mode must be 'single' or 'per-environment'");

function task(name, major) {
  const matches = catalog.filter((t) => t.name === name && t.version && t.version.major === major && !t.deprecated);
  const t = (matches.length ? matches : catalog.filter((x) => x.name === name && x.version && x.version.major === major))
    .sort((x, y) => (y.version.minor - x.version.minor) || (y.version.patch - x.version.patch))[0];
  if (!t) die(`Task ${name}@${major} not found in the organization's task catalog.`);
  return t;
}

function step(name, major, displayName, inputs, extra = {}) {
  const t = task(name, major);
  const known = new Map();
  for (const inp of t.inputs || []) {
    known.set(inp.name, inp.name);
    for (const al of inp.aliases || []) known.set(al, inp.name);
  }
  const resolved = {};
  for (const [k, v] of Object.entries(inputs)) {
    if (!known.has(k)) die(`Input '${k}' does not exist on ${name}@${major}. Known: ${[...known.keys()].join(', ')}`);
    resolved[known.get(k)] = String(v);
  }
  return {
    environment: extra.environment || {}, enabled: true, continueOnError: false, alwaysRun: false,
    displayName, timeoutInMinutes: extra.timeoutInMinutes || 0, retryCountOnTaskFailure: 0,
    condition: extra.condition || 'succeeded()',
    task: { id: t.id, versionSpec: `${major}.*`, definitionType: 'task' }, inputs: resolved,
  };
}

const isWin = /windows/i.test(cfg.agentOs);
const q = (s) => `"${s}"`;
// Folder holding the CI scripts, relative to automationDir (e.g. 'Testing/Automation/ci' when package.json is at the repo root).
const ci = (cfg.ciDir || 'ci').replace(/\\/g, '/').replace(/\/+$/, '');
// Default Playwright config (relative to automationDir). Optional when every module in modules.json names its own config.
const configArg = cfg.playwrightConfig ? ` --config ${q(cfg.playwrightConfig)}` : '';
const results = '$(Common.TestResultsDirectory)/playwright';
const report = '$(Build.ArtifactStagingDirectory)/playwright-report';
const audit = '$(Build.ArtifactStagingDirectory)/production-audit';
const gateOut = '$(Agent.TempDirectory)/production-gate.json';

function secretEnvFor(envs) {
  const env = {};
  for (const [target, spec] of Object.entries(envMap.variables || {})) {
    if (!spec.secret) continue;
    for (const e of envs) {
      const src = (spec.source && (spec.source[e] || spec.source.default)) || target;
      env[src] = `$(${src})`; // secrets are not exposed to scripts unless mapped explicitly
    }
  }
  return env;
}

function definitionFor(envs, fixedEnv) {
  const canRunProd = envs.includes('Production');
  const groupIds = envs.map((e) => cfg.variableGroups[e]).filter((x) => x !== undefined && x !== null);
  if (groupIds.length !== envs.length) die(`variableGroups must contain an id for: ${envs.join(', ')}`);
  // environmentLabels: the project's own environment name in the pipeline name ({"Testing": "qc2"} -> <name>-qc2)
  const label = fixedEnv && (cfg.environmentLabels || {})[fixedEnv];
  const name = fixedEnv && cfg.mode === 'per-environment' ? `${cfg.name}-${label || fixedEnv}` : cfg.name;
  // Absolute on the agent; automationDir '.' (package.json at the repo root) = the sources directory itself.
  const auto = String(cfg.automationDir).replace(/\\/g, '/').replace(/^\.\/?|\/+$/g, '');
  const wd = auto ? `$(Build.SourcesDirectory)/${auto}` : '$(Build.SourcesDirectory)';
  const hide = [].concat(cfg.dotenvPaths || [], cfg.dotenvPath || []);
  if (hide.some((p) => p.includes(','))) die('dotenvPaths entries must not contain commas');
  const dotenvArg = hide.length ? ` --hide-dotenv ${q(hide.join(','))}` : '';

  const steps = [
    step('NodeTool', 0, `Use Node.js ${cfg.nodeVersion}`, { versionSpec: cfg.nodeVersion, checkLatest: 'false' }),
    step('CmdLine', 2, 'Install dependencies', { script: cfg.installCommand, workingDirectory: wd, failOnStderr: 'false' }),
    step('CmdLine', 2, 'Install Playwright browsers', { script: cfg.browserInstallCommand, workingDirectory: wd, failOnStderr: 'false' }),
  ];
  if (canRunProd) {
    steps.push(step('CmdLine', 2, 'Production Safety Gate', {
      script: `node ${ci}/production-gate.mjs --environment ${q('$(Environment)')} --module ${q('$(TestModule)')} --confirmation ${q('$(ProductionConfirmation)')}${configArg} --modules ${ci}/modules.json --approvals ${ci}/production-safety-approvals.json --out ${q(gateOut)} --audit-dir ${q(audit)}`,
      workingDirectory: wd, failOnStderr: 'false',
    }));
  }
  steps.push(step('CmdLine', 2, 'Run Playwright tests (initial run + conditional retries)', {
    script: `node ${ci}/run-playwright-ci.mjs --environment ${q('$(Environment)')} --module ${q('$(TestModule)')} --retries ${q('$(RetryCount)')} --threshold ${q('$(FailureRateThreshold)')}${configArg} --modules ${ci}/modules.json --env-map ${ci}/env-map.json --results-dir ${q(results)} --report-dir ${q(report)}${dotenvArg}${canRunProd ? ` --gate-result ${q(gateOut)}` : ''}`,
    workingDirectory: wd, failOnStderr: 'false',
  }, { environment: secretEnvFor(envs), timeoutInMinutes: cfg.testTimeoutMinutes || 0 }));
  steps.push(step('PublishTestResults', 2, 'Publish final test results (Tests tab)', {
    testResultsFormat: 'JUnit', testResultsFiles: '**/junit-final.xml', searchFolder: `${results}/final`,
    mergeTestResults: 'false', failTaskOnFailedTests: 'false', testRunTitle: 'Playwright | $(Environment) | $(TestModule)', publishRunAttachments: 'true',
  }, { condition: "and(succeededOrFailed(), eq(variables['PW_RESULTS_READY'], 'true'))" }));
  steps.push(step('PublishPipelineArtifact', 1, 'Publish Playwright HTML report', {
    targetPath: report, artifact: 'Playwright-Report', publishLocation: 'pipeline',
  }, { condition: "and(succeededOrFailed(), eq(variables['PW_REPORT_READY'], 'true'))" }));
  steps.push(step('PublishPipelineArtifact', 1, 'Publish raw Playwright results (initial + retries)', {
    targetPath: results, artifact: 'Playwright-Results', publishLocation: 'pipeline',
  }, { condition: "and(succeededOrFailed(), eq(variables['PW_REPORT_READY'], 'true'))" }));
  if (canRunProd) {
    steps.push(step('PublishPipelineArtifact', 1, 'Publish production audit record', {
      targetPath: audit, artifact: 'Production-Audit', publishLocation: 'pipeline',
    }, { condition: "and(always(), eq(variables['PW_AUDIT_READY'], 'true'))" }));
  }

  const d = cfg.defaults || {};
  const variables = {
    Environment: { value: fixedEnv || d.Environment || 'Testing', allowOverride: !fixedEnv },
    TestModule: { value: d.TestModule || 'All', allowOverride: true },
    RetryCount: { value: String(d.RetryCount ?? '2'), allowOverride: true },
    FailureRateThreshold: { value: String(d.FailureRateThreshold ?? '10'), allowOverride: true },
  };
  if (canRunProd) variables.ProductionConfirmation = { value: '', allowOverride: true };
  // Story runs (references/story-run.md): read by run-playwright-ci.mjs from the environment, never placed in a script
  // line. Never declared where Production can run – its safety gate assesses modules, not a free selection.
  else for (const n of ['QC_STORY_SPECS', 'QC_STORY_TCS', 'QC_STORY_WORKERS', 'QC_STORY_SMOKE_GATE']) variables[n] = { value: '', allowOverride: true };
  for (const [k, v] of Object.entries(cfg.extraPipelineVariables || {})) {
    if (variables[k]) die(`extraPipelineVariables.${k} collides with a built-in variable`);
    variables[k] = { value: v.secret ? '' : String(v.value ?? ''), isSecret: !!v.secret, allowOverride: !!v.allowOverride };
  }

  const phase = {
    name: 'Playwright', refName: 'Job_1', condition: 'succeeded()',
    target: { executionOptions: { type: 0 }, allowScriptsAuthAccessOption: false, type: 1 },
    jobAuthorizationScope: 'project', jobTimeoutInMinutes: cfg.jobTimeoutMinutes || 120, jobCancelTimeoutInMinutes: 5, steps,
  };
  const process = { type: 1, phases: [phase] };
  if (cfg.queue.hosted) {
    if (!cfg.queue.vmImage) die('queue.vmImage (e.g. ubuntu-latest) is required for Microsoft-hosted pools');
    process.target = { agentSpecification: { identifier: cfg.queue.vmImage } };
  }

  return {
    name, path: cfg.folder || '\\', type: 'build', quality: 'definition', queueStatus: 'enabled',
    description: `Playwright automation (${envs.join('/')}). Generated by the link-qc-16-create-azure-classic-playwright-pipeline skill.`,
    project: { id: cfg.project.id, name: cfg.project.name },
    queue: { id: cfg.queue.id, name: cfg.queue.name },
    repository: {
      id: cfg.repository.id, type: 'TfsGit', name: cfg.repository.name,
      defaultBranch: `refs/heads/${cfg.repository.branch.replace(/^refs\/heads\//, '')}`,
      clean: 'true', checkoutSubmodules: false,
      properties: { cleanOptions: '3', labelSources: '0', fetchDepth: String(cfg.fetchDepth ?? 1), reportBuildStatus: 'false', checkoutNestedSubmodules: 'false', skipSyncSource: 'false' },
    },
    process,
    variables,
    variableGroups: groupIds.map((id) => ({ id })),
    triggers: [], // manual only; Production must never be CI/scheduled
    options: [],
    jobAuthorizationScope: 'project',
    jobTimeoutInMinutes: cfg.jobTimeoutMinutes || 120,
    buildNumberFormat: '$(date:yyyyMMdd)$(rev:.r)',
  };
}

// In single mode all three groups are linked to one definition. Azure DevOps Classic cannot
// choose a group per run, so identical variable names would silently shadow each other.
if (cfg.mode === 'single') {
  if (!preflight || !preflight.variableGroups) die("single mode requires --preflight (output of check-permissions.mjs) to prove the groups' variable names do not collide");
  const owner = new Map();
  const clashes = [];
  for (const g of preflight.variableGroups) {
    for (const v of g.variables) {
      const k = v.name.toUpperCase();
      if (owner.has(k) && owner.get(k) !== g.name) clashes.push(`${v.name} (${owner.get(k)} & ${g.name})`);
      else owner.set(k, g.name);
    }
  }
  if (clashes.length) die(`Variable names collide across groups, so 'single' mode would mix environments: ${clashes.join(', ')}. Use mode 'per-environment'.`);
}

fs.mkdirSync(outDir, { recursive: true });
const written = [];
if (cfg.mode === 'single') {
  const def = definitionFor(ENVS, null);
  const f = path.join(outDir, `${def.name}.json`);
  fs.writeFileSync(f, JSON.stringify(def, null, 2));
  written.push(f);
} else {
  for (const e of cfg.environments || ENVS) {
    const def = definitionFor([e], e);
    const f = path.join(outDir, `${def.name}.json`);
    fs.writeFileSync(f, JSON.stringify(def, null, 2));
    written.push(f);
  }
}
console.log(JSON.stringify({ written }, null, 2));
