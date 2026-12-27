#!/usr/bin/env node
// Self-test of the plugin build (build-plugin.mjs) and of the what's-new hook (hooks/whats-new.mjs).
// AUTHORING tooling — never synced. No network; writes only under a temporary folder. EXITS NON-ZERO ON MISMATCH BY
// DESIGN (a harness, not a reporting script).
//
//   node plugin/selftest-plugin.mjs [--pretty]
//
//   1  the build passes its own gate: manifest, hooks, command, notes and every skill of lib.mjs SKILLS under its SHORT
//      name (the folder without the suite prefix), each SKILL.md with front-matter name = folder and the plugin notice
//      exactly once.
//   2  the text rewrite: no project path `.claude/skills/link-qc-…` and no full skill name is left in instruction
//      text, every rewritten file differs from its source ONLY by the `{suite}` token, the short skill names and the
//      notice, rewritePaths() leaves prose about the project's folder (`.claude/skills/` alone) and `.claude/Skills`
//      untouched, and renameSkills() turns a command into `/link-qc:{short}` and leaves a longer legacy name alone.
//   3  everything that is not instruction text is the source file byte for byte after LF normalisation (scripts,
//      assets, fixtures, goldens) — so mirrors stay mirrors: the files that are byte-identical across skills in the
//      source (the Azure MCP guide ×8, the QC contract ×3, the report shell ×4) are byte-identical in the build.
//   4  the build is deterministic (two builds → the same bytes) and never deletes a folder that is not an earlier build.
//   5  the release-notes guard: a plugin.json version without its WHATS-NEW.md section on top fails the build.
//   6  the hook, run as Claude Code runs it (a process, CLAUDE_PLUGIN_DATA set): first run → "installed" + the notes of
//      the version, once; the same version → no output; a newer version → "updated a → b" with only the newer
//      sections, newest first, capped; a downgrade → no output; a broken state file or an unwritable data folder → no
//      crash; exit code always 0; the output is one JSON object with systemMessage + SessionStart additionalContext.
//   7  skill 0 inside the build: its scripts report a plugin install from their own location (preflight
//      `suite.install: plugin` with all skills present, validate-setup `Skill delivery`, sync fetching and writing nothing).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, treeHashes, rewritePaths, renameSkills, skillNameRe, injectNotice, isInstructionFile, NOTICE, REPO } from './build-plugin.mjs';
import { parseNotes, buildNotice, compareSemver } from './hooks/whats-new.mjs';

const pretty = process.argv.includes('--pretty');
const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'link-qc-plugin-selftest-'));
const results = [];
const check = (id, name, ok, detail = null) => results.push({ id, name, status: ok ? 'PASS' : 'FAIL', detail: ok ? null : detail });
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const lf = (buf) => (buf.subarray(0, 8000).includes(0) ? buf : Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8'));
const { SKILLS, pluginSkillFolder: short } = await import(pathToFileURL(path.join(REPO, '.claude', 'skills', 'link-qc-0-setup-qa-project-foundation', 'scripts', 'lib.mjs')).href);
const srcSkills = path.join(REPO, '.claude', 'skills');

const out = path.join(tmp, 'build-a', 'link-qc');
const payload = await build({ out });
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'plugin.json'), 'utf8'));

// ---- 1. the build ----
{
  const skillOk = SKILLS.map((s) => {
    const p = path.join(out, 'skills', short(s), 'SKILL.md');
    if (!fs.existsSync(p)) return { s, why: 'missing' };
    const t = fs.readFileSync(p, 'utf8');
    const name = (t.match(/^---\n[\s\S]*?\nname:\s*(\S+)/) || t.match(/^---\nname:\s*(\S+)/) || [])[1];
    return name === short(s) && short(s) !== s && t.split('**Plugin install — paths.**').length === 2 && t.includes('${CLAUDE_SKILL_DIR}') ? null : { s, why: `name=${name}` };
  }).filter(Boolean);
  const built = fs.existsSync(path.join(out, '.claude-plugin', 'plugin.json')) ? JSON.parse(fs.readFileSync(path.join(out, '.claude-plugin', 'plugin.json'), 'utf8')) : null;
  const extras = ['hooks/hooks.json', 'hooks/whats-new.mjs', 'commands/sync-skills.md', 'WHATS-NEW.md'].filter((f) => !fs.existsSync(path.join(out, f)));
  check(1, 'build gate PASS: manifest, hooks, command, notes and every skill of SKILLS under its short name, name = folder and the notice once',
    payload.gate === 'PASS' && payload.counts.skills === SKILLS.length && skillOk.length === 0 && extras.length === 0 && built?.name === manifest.name && built?.version === manifest.version
      && fs.readdirSync(path.join(out, 'skills')).sort().join() === SKILLS.map(short).sort().join()
      && /skills\/0-setup-qa-project-foundation\/scripts\/sync-qa-skills\.mjs/.test(fs.readFileSync(path.join(out, 'commands', 'sync-skills.md'), 'utf8')),
    { gate: payload.gate, errors: payload.errors, skillOk, extras });
}

// ---- 2. the path rewrite ----
{
  const left = [], wrongDiff = [];
  const full = skillNameRe(SKILLS);
  for (const s of SKILLS) for (const rel of Object.keys(treeHashes(path.join(out, 'skills', short(s))))) {
    if (!isInstructionFile(rel)) continue;
    const builtText = fs.readFileSync(path.join(out, 'skills', short(s), rel), 'utf8');
    if (/\.claude\/skills\/(link-qc-|\{this skill\})/.test(builtText) || full.test(builtText)) left.push(`${s}/${rel}`);
    // redo the build steps on the source → must be the built text
    const src = lf(fs.readFileSync(path.join(srcSkills, s, rel))).toString('utf8');
    let expected = rewritePaths(src).text;
    if (rel === 'SKILL.md') expected = injectNotice(expected);
    expected = renameSkills(expected, SKILLS, short, 'link-qc').text;
    if (expected !== builtText) wrongDiff.push(`${s}/${rel}`);
  }
  const r1 = rewritePaths('run `node .claude/skills/link-qc-13-run-manual-tests-with-playwright-cli/scripts/x.mjs` and bash "<repo>/.claude/skills/link-qc-1-a/scripts/y.sh" or .claude/skills/{this skill}/scripts/z.mjs');
  const r2 = rewritePaths('The skills folder is `.claude/skills/` (lowercase); `.claude/Skills` is migrated; .claude/skills/some-other-skill stays.');
  const names = ['link-qc-8-retest-fixed-bugs', 'link-qc-13-run-manual-tests-with-playwright-cli', 'find-skills'];
  const r3 = renameSkills('run /link-qc-13-run-manual-tests-with-playwright-cli or `/link-qc-8-retest-fixed-bugs --revision`; node {suite}/link-qc-13-run-manual-tests-with-playwright-cli/scripts/x.mjs; ../link-qc-13-run-manual-tests-with-playwright-cli/SKILL.md; name: link-qc-13-run-manual-tests-with-playwright-cli\nlegacy link-qc-8-retest-fixed-bugs-lite and link-qc-13-template and find-skills stay', names, short, 'link-qc');
  const renameOk = r3.count === 5 && r3.text === 'run /link-qc:13-run-manual-tests-with-playwright-cli or `/link-qc:8-retest-fixed-bugs --revision`; node {suite}/13-run-manual-tests-with-playwright-cli/scripts/x.mjs; ../13-run-manual-tests-with-playwright-cli/SKILL.md; name: 13-run-manual-tests-with-playwright-cli\nlegacy link-qc-8-retest-fixed-bugs-lite and link-qc-13-template and find-skills stay'
    && renameSkills('x', [], short, 'link-qc').count === 0
    // a number with a dot: renamed whole, and the dot is a dot (link-qc-5x1-… is another name)
    && renameSkills('/link-qc-5.1-a-b and ../link-qc-5.1-a-b/SKILL.md, link-qc-5x1-a-b', ['link-qc-5.1-a-b'], short, 'link-qc').text === '/link-qc:5.1-a-b and ../5.1-a-b/SKILL.md, link-qc-5x1-a-b';
  const unit = renameOk && r1.count === 3 && r1.text === 'run `node {suite}/link-qc-13-run-manual-tests-with-playwright-cli/scripts/x.mjs` and bash "{suite}/link-qc-1-a/scripts/y.sh" or {suite}/{this skill}/scripts/z.mjs'
    && r2.count === 0 && injectNotice('# no front-matter') === null && injectNotice(`---\nname: a\n---\n# A\n`) === `---\nname: a\n---\n\n${NOTICE}\n# A\n`
    && injectNotice(injectNotice(`---\nname: a\n---\n# A\n`)) === injectNotice(`---\nname: a\n---\n# A\n`)
    && isInstructionFile('SKILL.md') && isInstructionFile('references/schemas/x.md') && !isInstructionFile('scripts/fixtures/a/README.md') && !isInstructionFile('assets/t.template.md') && !isInstructionFile('references/pipe.yml');
  check(2, 'text rewrite: no project path and no full skill name left in instruction text; a rewritten file = its source + the {suite} token + the short skill names (+ the notice); prose about the project folder and legacy names untouched',
    left.length === 0 && wrongDiff.length === 0 && unit && payload.counts.rewrittenRefs > 0, { left, wrongDiff, unit, r1, r2, r3 });
}

// ---- 3. everything else byte for byte; mirrors stay mirrors ----
{
  const changed = [];
  let compared = 0;
  for (const s of SKILLS) for (const [rel, h] of Object.entries(treeHashes(path.join(out, 'skills', short(s))))) {
    if (isInstructionFile(rel)) continue;
    compared++;
    if (sha(lf(fs.readFileSync(path.join(srcSkills, s, rel)))) !== h) changed.push(`${s}/${rel}`);
  }
  const same = (rel, skills) => new Set(skills.map((s) => sha(fs.readFileSync(path.join(out, 'skills', short(s), rel))))).size === 1;
  const having = (rel) => SKILLS.filter((s) => fs.existsSync(path.join(out, 'skills', short(s), rel)));
  const guide = having('references/azure-mcp-troubleshooting.md'), contract = having('references/qc-contract.md'), shell = having('assets/report-shell.template.html'), scanLib = having('scripts/scan-lib.mjs');
  check(3, 'scripts, assets, fixtures and goldens are the source bytes (LF); the mirrored files are still byte-identical across skills',
    changed.length === 0 && compared > 100 && guide.length === 4 && same('references/azure-mcp-troubleshooting.md', guide) && contract.length === 1 && shell.length === 1 && same('assets/report-shell.template.html', shell) && scanLib.length === 2 && same('scripts/scan-lib.mjs', scanLib),
    { changed: changed.slice(0, 10), compared, guide: guide.length, contract: contract.length, shell: shell.length, scanLib: scanLib.length });
}

// ---- 4. deterministic; never deletes a foreign folder ----
{
  const out2 = path.join(tmp, 'build-b', 'link-qc');
  const p2 = await build({ out: out2 });
  const a = treeHashes(out), b = treeHashes(out2);
  const again = await build({ out: out2 }); // over an earlier build: replaced
  const foreign = path.join(tmp, 'foreign');
  fs.mkdirSync(foreign, { recursive: true });
  fs.writeFileSync(path.join(foreign, 'keep.txt'), 'mine');
  const refused = await build({ out: foreign });
  const intoRepo = await build({ out: REPO });
  check(4, 'two builds give the same bytes; an earlier build is replaced; a non-empty folder that is not a build, and the repository itself, are refused untouched',
    p2.gate === 'PASS' && JSON.stringify(a) === JSON.stringify(b) && again.gate === 'PASS' && JSON.stringify(treeHashes(out2)) === JSON.stringify(a)
      && refused.gate === 'FAIL' && refused.errors[0]?.code === 'out-not-a-build' && fs.readFileSync(path.join(foreign, 'keep.txt'), 'utf8') === 'mine' && fs.readdirSync(foreign).length === 1
      && intoRepo.gate === 'FAIL' && intoRepo.errors[0]?.code === 'out-unsafe',
    { files: [Object.keys(a).length, Object.keys(b).length], refused: refused.errors, intoRepo: intoRepo.errors });
}

// ---- 5. a version without its release notes does not build ----
{
  const fake = path.join(tmp, 'fake-repo');
  fs.mkdirSync(path.join(fake, '.claude'), { recursive: true });
  fs.cpSync(path.join(REPO, 'plugin'), path.join(fake, 'plugin'), { recursive: true });
  // the fake repository needs only lib.mjs (the SKILLS list) — the guard fails before any skill is read
  const lib = path.join('.claude', 'skills', 'link-qc-0-setup-qa-project-foundation', 'scripts', 'lib.mjs');
  fs.mkdirSync(path.dirname(path.join(fake, lib)), { recursive: true });
  fs.copyFileSync(path.join(REPO, lib), path.join(fake, lib));
  const bump = { ...manifest, version: '99.0.0' };
  fs.writeFileSync(path.join(fake, 'plugin', 'plugin.json'), JSON.stringify(bump));
  const noNotes = await build({ out: path.join(tmp, 'never'), repo: fake });
  fs.writeFileSync(path.join(fake, 'plugin', 'plugin.json'), JSON.stringify({ ...manifest, version: 'two' }));
  const badVersion = await build({ out: path.join(tmp, 'never'), repo: fake });
  check(5, 'release-notes guard: plugin.json 99.0.0 without a "## 99.0.0" section on top → FAIL notes-version, nothing written; a non-semver version → FAIL',
    noNotes.gate === 'FAIL' && noNotes.errors.some((e) => e.code === 'notes-version') && badVersion.gate === 'FAIL' && badVersion.errors.some((e) => e.code === 'manifest-version') && !fs.existsSync(path.join(tmp, 'never')),
    { noNotes: noNotes.errors, badVersion: badVersion.errors });
}

// ---- 6. the hook as a process ----
{
  const root = path.join(tmp, 'hook-root');
  fs.mkdirSync(path.join(root, '.claude-plugin'), { recursive: true });
  fs.mkdirSync(path.join(root, 'hooks'), { recursive: true });
  for (const s of ['a', 'b', 'c']) { fs.mkdirSync(path.join(root, 'skills', s), { recursive: true }); fs.writeFileSync(path.join(root, 'skills', s, 'SKILL.md'), '---\nname: x\n---\n'); }
  fs.copyFileSync(path.join(here, 'hooks', 'whats-new.mjs'), path.join(root, 'hooks', 'whats-new.mjs'));
  const many = Array.from({ length: 8 }, (_, i) => `- three line ${i + 1}`).join('\n');
  fs.writeFileSync(path.join(root, 'WHATS-NEW.md'), `# Notes\n\n- an intro bullet that is not a release note\n\n## 3.0.0 — 2026-03-03\n\n${many}\n\n## 2.1.0 — 2026-02-02\n\n${many.replace(/three/g, 'two-one')}\n\n## 2.0.0 — 2026-01-01\n\n- two line\n\n## 1.0.0\n\n- one line\n`);
  const setVersion = (v) => fs.writeFileSync(path.join(root, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'link-qc', version: v }));
  const data = path.join(tmp, 'hook-data'), home = path.join(tmp, 'hook-home');
  const run = (env = {}) => {
    const r = spawnSync(process.execPath, [path.join(root, 'hooks', 'whats-new.mjs')], { encoding: 'utf8', input: '{"hook_event_name":"SessionStart","source":"startup"}', env: { ...process.env, CLAUDE_PLUGIN_DATA: data, HOME: home, USERPROFILE: home, ...env } });
    let json = null; try { json = r.stdout.trim() ? JSON.parse(r.stdout) : null; } catch { json = { unparsable: r.stdout }; }
    return { status: r.status, json, stderr: r.stderr };
  };
  setVersion('2.0.0');
  const first = run(), second = run();
  setVersion('3.0.0');
  const update = run(), afterUpdate = run();
  setVersion('2.1.0');
  const downgrade = run();
  const state = () => { try { return JSON.parse(fs.readFileSync(path.join(data, 'whats-new.json'), 'utf8')).seen; } catch { return null; } };
  const stateAfterDowngrade = state();
  fs.writeFileSync(path.join(data, 'whats-new.json'), '{ not json');
  const broken = run(); // unreadable state = first run again, recorded
  const blocked = path.join(tmp, 'a-file'); fs.writeFileSync(blocked, 'x'); // a FILE where a folder is needed → cannot be written
  setVersion('3.0.0');
  const unwritable = run({ CLAUDE_PLUGIN_DATA: path.join(blocked, 'data'), HOME: path.join(blocked, 'home'), USERPROFILE: path.join(blocked, 'home') });
  fs.rmSync(path.join(root, '.claude-plugin', 'plugin.json'));
  const noManifest = run();
  const um = update.json?.systemMessage || '';
  const firstOk = first.status === 0 && /^Link QC plugin 2\.0\.0 installed — 3 skills, type \/link-qc: to list them\.\nWhat changed:\n • two line\nFull notes: /.test(first.json?.systemMessage || '')
    && first.json.hookSpecificOutput?.hookEventName === 'SessionStart' && /two line/.test(first.json.hookSpecificOutput.additionalContext) && !/intro bullet|one line/.test(first.json.systemMessage);
  const updateOk = update.status === 0 && um.startsWith('Link QC plugin updated: 2.0.0 → 3.0.0.\nWhat changed:\n3.0.0 (2026-03-03):\n • three line 1\n') && um.indexOf('3.0.0 (') < um.indexOf('2.1.0 (')
    && (um.match(/ • /g) || []).length === 12 && / … and 4 more\n/.test(um) && !/ • two line\n/.test(um) && !/ • one line/.test(um);
  const unit = compareSemver('1.10.0', '1.9.9') === 1 && compareSemver('x', '1.0.0') === null && parseNotes('## 1.2.3 - d\n- a\n* b\n### sub\n- not').map((n) => n.bullets.length).join() === '2'
    && buildNotice({ name: 'p', version: '1.0.0', seen: '1.0.0', notes: [], skillCount: 0, notesPath: 'n' }) === null;
  check(6, 'hook: first run "installed" + that version\'s notes, once; newer version "updated a → b" with only newer sections, newest first, capped at 12; same version, downgrade, unwritable folder, missing manifest → silent; broken state recovers; exit 0 always',
    firstOk && second.status === 0 && second.json === null && updateOk && afterUpdate.json === null && downgrade.status === 0 && downgrade.json === null && stateAfterDowngrade === '2.1.0'
      && broken.status === 0 && /installed/.test(broken.json?.systemMessage || '') && state() === '2.1.0'
      && unwritable.status === 0 && unwritable.json === null && noManifest.status === 0 && noManifest.json === null && unit,
    { first, second, update, afterUpdate, downgrade, stateAfterDowngrade, broken, unwritable, noManifest, unit });
}

// ---- 7. skill 0 inside the build: a plugin install, by location ----
{
  const scripts = path.join(out, 'skills', short(SKILLS[0]), 'scripts');
  const project = path.join(tmp, 'tester-project');
  fs.mkdirSync(project, { recursive: true });
  const env = { ...process.env }; delete env.QA_SUITE_INSTALL;
  const runJson = (script, argv) => { const r = spawnSync(process.execPath, [path.join(scripts, script), ...argv], { encoding: 'utf8', env, timeout: 180000 }); try { return JSON.parse(r.stdout); } catch { return { parseError: (r.stdout || r.stderr || '').slice(0, 300) }; } };
  const pre = runJson('preflight.mjs', ['--root', project]);
  const rows = runJson('validate-setup.mjs', ['--root', project]).rows || [];
  const row = (n) => rows.find((r) => r.item === n) || null;
  const sync = runJson('sync-qa-skills.mjs', ['--apply', '--no-mcp', '--target', project]);
  check(7, 'skill 0 in the build: preflight suite.install plugin with every skill present and the plugin version; validate-setup QA Skills PASS + Skill delivery PASS, no sync rows; sync --apply fetches nothing and leaves the project untouched',
    pre.suite?.install === 'plugin' && pre.suite.plugin?.version === manifest.version && pre.suite.present?.length === SKILLS.length && pre.suite.missing?.length === 0 && pre.suite.invalid?.length === 0
      && row('QA Skills')?.status === 'PASS' && row('Skill delivery')?.status === 'PASS' && !row('Skills current') && !row('sync-skills cmd')
      && sync.install?.mode === 'plugin' && sync.source?.ref === manifest.version && !sync.error && sync.files?.length === 0 && JSON.stringify(sync.applied) === '[]' && fs.readdirSync(project).length === 0,
    { suite: pre.suite ?? pre, qa: row('QA Skills'), delivery: row('Skill delivery'), sync: { install: sync.install, source: sync.source, error: sync.error, applied: sync.applied, parseError: sync.parseError } });
}

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
const failed = results.filter((r) => r.status !== 'PASS');
const report = { tool: 'selftest-plugin', cases: results.length, passed: results.length - failed.length, failed: failed.length, results, overall: failed.length ? 'FAIL' : 'PASS' };
if (pretty) { for (const r of results) console.log(`${r.status}  ${r.id}  ${r.name}${r.status === 'PASS' ? '' : '\n      ' + JSON.stringify(r.detail).slice(0, 2500)}`); console.log(`${report.overall}  ${report.passed}/${report.cases}`); }
else console.log(JSON.stringify(report, null, 2));
process.exit(failed.length ? 1 : 0);
