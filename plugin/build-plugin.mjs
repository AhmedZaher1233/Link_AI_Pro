#!/usr/bin/env node
// Builds the Claude Code plugin `link-qc` from this repository's skills.
// AUTHORING tooling of the source repository — never synced, never part of a skill. Node >= 18, zero dependencies.
//
//   node plugin/build-plugin.mjs [--out <dir>] [--extra <skill,…>] [--name <plugin name>] [--check] [--pretty]
//
//   (default)  writes the plugin to --out (default: ~/.link-ai-pro/plugin-build/<name>) and verifies it.
//              The folder must be OUTSIDE any git-ignored path: a publish sends only the files git does not ignore, so a
//              build under an ignored folder ships the manifest alone (the build FAILS there: out-git-ignored).
//   --name     publishes the SAME build under another plugin name (when the library refuses the name): the manifest
//              name, `/link-qc:` commands and "plugin `link-qc`" in the shipped text become that name. plugin.json is
//              untouched.
//   --check    builds into a temporary folder, verifies, deletes it. Writes nothing in the repository.
//   --extra    skill folders of .claude/skills/ outside lib.mjs SKILLS to ship as well (maintainer helpers).
//   Exit code: 0 = gate PASS, 1 = FAIL (the payload's errors[] say why; a failed build is never left as "the plugin").
//
// ONE source, two deliveries. The skills stay where they are (.claude/skills/, the layout /sync-skills copies into a
// project); the plugin is a BUILD of them — never edit the output. What the build does:
//   1. the manifest      plugin/plugin.json → .claude-plugin/plugin.json. Its `version` is THE plugin version: testers see
//                        the what's-new notice only when it is bumped, and WHATS-NEW.md must open with a section for it.
//   2. the extras        plugin/hooks/ (the what's-new notice), plugin/commands/, plugin/WHATS-NEW.md — copied as they are.
//   3. the skills        every folder of lib.mjs SKILLS (the same list /sync-skills uses) → skills/<short name>/ — the
//                        folder WITHOUT the suite prefix (`link-qc-13-run-manual-tests-with-playwright-cli` → `13-run-manual-tests-with-playwright-cli`,
//                        lib.mjs pluginSkillFolder): the plugin name is already in front of every skill
//                        (`/link-qc:13-…`). The files git knows (tracked + untracked-not-ignored), text normalised to LF.
//   4. the path rewrite  ONLY in instruction text (SKILL.md, INPUT.txt, README.md, references/**.md|.txt): a project path
//                        `.claude/skills/link-qc-13-…` becomes `{suite}/13-…`, every other mention of a skill by its full
//                        name becomes the short name (`/link-qc-13-…` typed as a command → `/link-qc:13-…`; the
//                        front-matter `name` included), and every SKILL.md gets one notice that
//                        defines `{suite}` from ${CLAUDE_SKILL_DIR} (the one variable Claude Code substitutes in a skill
//                        body; a reference file is read raw, hence the token). Scripts, assets, fixtures and goldens are
//                        copied byte for byte (after LF) — the mirrors stay mirrors and every harness still passes.
//   5. the verification  front-matter name = folder, the notice once per SKILL.md, no project path and no full skill
//                        name left, every `{suite}/…` and `../{skill}/…` reference names something in the build, the hook
//                        parses, the notes cover the version.
// Skill 0's scripts find out by themselves that they run from a plugin (lib.mjs scanPluginInstall) and read a skill
// folder under either name — no script is patched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseNotes } from './hooks/whats-new.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(here, '..');
const SKILLS_DIR = path.join(REPO, '.claude', 'skills');
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const NOTICE_MARK = '**Plugin install — paths.**';
// claude.ai refuses an upload whose archive holds a path more than 12 folders deep (the archive may add one of its own).
// A file under more folders than this is left out of the build and listed in the payload's omitted[] — today two
// fixtures of maintainer-only harnesses (selftest-check, selftest-run-data); the harnesses a skill runs during a run
// (the run-report ones) keep every file.
export const MAX_FOLDERS = 11;
// The block every built SKILL.md opens with. ${CLAUDE_SKILL_DIR} is substituted by Claude Code when the skill loads.
export const NOTICE = [
  `> ${NOTICE_MARK} This skill runs from the Claude Code plugin \`link-qc\`, not from the project. \`{suite}\` in this`,
  '> skill\'s files is the plugin\'s skills folder — the PARENT of this skill\'s own folder, `${CLAUDE_SKILL_DIR}` — and a',
  '> sibling skill written `../{skill}/` is in that same folder. Resolve `{suite}` once to an absolute path with forward',
  '> slashes and quote it in every command (`node "{suite}/{skill}/scripts/x.mjs" …`); when a file tells the user to run',
  '> a script in their own terminal, give them that absolute path. The project holds no copy of the skills under',
  '> `.claude/skills/` — never create one and never send the user to a skills download: updates arrive with the plugin.',
].join('\n');

const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const posix = (p) => p.replace(/\\/g, '/');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const k = argv[i].slice(2), next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { out[k] = next; i++; } else out[k] = true;
  }
  return out;
}

// instruction text = what the model reads as rules; everything else ships untouched
export function isInstructionFile(relInSkill) {
  const r = posix(relInSkill);
  if (/^(SKILL\.md|INPUT\.txt|README\.md)$/.test(r)) return true;
  return /^references\/.+\.(md|txt)$/.test(r);
}

// project path → {suite} token. Returns { text, count }.
export function rewritePaths(text) {
  let count = 0;
  const out = text
    .replace(/<repo>\/\.claude\/skills\/(?=link-qc-|\{this skill\})/g, () => { count++; return '{suite}/'; })
    .replace(/\.claude\/skills\/(?=link-qc-|\{this skill\})/g, () => { count++; return '{suite}/'; });
  return { text: out, count };
}

// Full skill names → the plugin's names, in shipped TEXT only. `names` are the source folders, `short(name)` the plugin
// folder. A name typed as a command (`/link-qc-13-…` after a space, a quote or a bracket) becomes `/<plugin>:13-…`; a path
// segment or a bare mention becomes `13-…`. A longer token that only STARTS with a skill name (a legacy folder such as
// `link-qc-8-retest-fixed-bugs-lite`) is left alone. Returns { text, count }.
export function skillNameRe(names, flags = '') {
  const list = [...names].sort((a, b) => b.length - a.length);
  return list.length ? new RegExp('(?<![A-Za-z0-9-])(' + list.map((n) => n.replace(/\./g, '\\.')).join('|') + ')(?![A-Za-z0-9]|-[A-Za-z0-9])', flags) : null;
}
export function renameSkills(text, names, short, plugin) {
  const re = skillNameRe([...names].filter((n) => short(n) !== n), 'g');
  if (!re) return { text, count: 0 };
  let count = 0;
  const out = text.replace(re, (m, n, at) => {
    count++;
    const command = text[at - 1] === '/' && (at < 2 || !/[A-Za-z0-9_.}\/-]/.test(text[at - 2]));
    return (command ? plugin + ':' : '') + short(n);
  });
  return { text: out, count };
}

export function injectNotice(skillMd) {
  if (skillMd.includes(NOTICE_MARK)) return skillMd;
  const m = skillMd.match(/^---\n[\s\S]*?\n---\n/);
  if (!m) return null; // no front-matter: the caller reports it
  return m[0] + '\n' + NOTICE + '\n' + skillMd.slice(m[0].length);
}

function frontMatterOf(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split('\n')) { const k = line.match(/^([A-Za-z_-]+):\s*(.*)$/); if (k) fm[k[1]] = k[2]; }
  return fm;
}

// the files of one folder git knows about (tracked + untracked, never ignored); a plain walk without git
function listFiles(dir) {
  try {
    const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', '.'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    const files = out.split('\0').filter(Boolean).filter((f) => isFile(path.join(dir, f)));
    if (files.length) return files.sort();
  } catch { /* not a git checkout — walk */ }
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name === '.git') continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out.push(posix(path.relative(dir, p))); } };
  walk(dir);
  return out.sort();
}

// text (no NUL in the first 8000 bytes — git's own test) is shipped with LF, the form the repository stores
function normalise(buf) {
  if (buf.subarray(0, 8000).includes(0)) return buf;
  return buf.includes(13) ? Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : buf;
}

function writeFile(file, buf) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); }

function copyTree(from, to, counts) {
  for (const rel of listFiles(from)) {
    const buf = normalise(fs.readFileSync(path.join(from, rel)));
    writeFile(path.join(to, rel), buf);
    counts.files++; counts.bytes += buf.length;
  }
}

export async function build({ out, extra = [], repo = REPO, name = null } = {}) {
  const errors = [], warnings = [];
  const err = (code, detail) => errors.push({ code, detail });
  const pluginSrc = path.join(repo, 'plugin'), skillsSrc = path.join(repo, '.claude', 'skills');
  const counts = { skills: 0, files: 0, bytes: 0, rewrittenFiles: 0, rewrittenRefs: 0 };
  const omitted = [];

  // ---- inputs ----
  let manifest = null;
  try { manifest = JSON.parse(fs.readFileSync(path.join(pluginSrc, 'plugin.json'), 'utf8')); } catch (e) { err('manifest-unreadable', e.message); }
  // --name: the same build under another plugin name — the name is part of every command (`/<name>:…`), so the shipped text follows it
  const srcName = manifest?.name ?? null;
  if (manifest && name) manifest = { ...manifest, name };
  const renamed = (text) => (!name || !srcName || name === srcName) ? text
    : text.split(`/${srcName}:`).join(`/${name}:`).split(`plugin \`${srcName}\``).join(`plugin \`${name}\``);
  if (manifest && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(manifest.name || '')) err('manifest-name', `plugin.json name must be kebab-case, got ${JSON.stringify(manifest.name)}`);
  if (manifest && !SEMVER.test(manifest.version || '')) err('manifest-version', `plugin.json version must be x.y.z, got ${JSON.stringify(manifest.version)}`);
  let notes = [];
  try { notes = parseNotes(fs.readFileSync(path.join(pluginSrc, 'WHATS-NEW.md'), 'utf8')); } catch (e) { err('notes-unreadable', e.message); }
  if (manifest && notes.length) {
    if (notes[0].version !== manifest.version) err('notes-version', `WHATS-NEW.md opens with ${notes[0].version} but plugin.json is ${manifest.version} — add a "## ${manifest.version} — {date}" section on top (testers see it once after the update)`);
    for (const n of notes) if (n.bullets.length < 1 || n.bullets.length > 8) err('notes-bullets', `WHATS-NEW.md section ${n.version} has ${n.bullets.length} bullets — 1 to 8`);
    const seen = new Set();
    for (const n of notes) { if (seen.has(n.version)) err('notes-duplicate', `WHATS-NEW.md has two sections for ${n.version}`); seen.add(n.version); }
  } else if (manifest) err('notes-empty', 'WHATS-NEW.md has no "## x.y.z" section');
  const { SKILLS, pluginSkillFolder } = await import(pathToFileURL(path.join(skillsSrc, 'link-qc-0-setup-qa-project-foundation', 'scripts', 'lib.mjs')).href);
  const skills = [...SKILLS, ...extra.filter((e) => !SKILLS.includes(e))];
  const short = (s) => (SKILLS.includes(s) ? pluginSkillFolder(s) : s); // an --extra helper keeps its folder name
  const shortNames = skills.map(short);
  for (const s of new Set(shortNames)) if (shortNames.indexOf(s) !== shortNames.lastIndexOf(s)) err('skill-name-clash', `two skills would ship as skills/${s}`);
  const toPlugin = (text) => renamed(renameSkills(text, SKILLS, short, srcName ?? 'link-qc').text);
  for (const s of skills) if (!isFile(path.join(skillsSrc, s, 'SKILL.md'))) err('skill-missing', `.claude/skills/${s}/SKILL.md not found (a skill folder must sit directly under .claude/skills/)`);
  if (errors.length) return finish();

  // ---- the output folder: only ever replace a previous build of this plugin ----
  const outAbs = path.resolve(out);
  if (outAbs === repo || repo.startsWith(outAbs + path.sep) || outAbs.startsWith(skillsSrc) || outAbs.startsWith(pluginSrc)) { err('out-unsafe', `${outAbs} — choose a folder that is not the repository, the skills or plugin/`); return finish(); }
  if (isDir(outAbs) && fs.readdirSync(outAbs).length) {
    let prev = null;
    try { prev = JSON.parse(fs.readFileSync(path.join(outAbs, '.claude-plugin', 'plugin.json'), 'utf8')); } catch {}
    if (!prev || prev.name !== manifest.name) { err('out-not-a-build', `${outAbs} is not empty and is not an earlier build of ${manifest.name} — nothing deleted`); return finish(); }
    fs.rmSync(outAbs, { recursive: true, force: true });
  }

  // ---- 1-2. manifest + extras ----
  writeFile(path.join(outAbs, '.claude-plugin', 'plugin.json'), JSON.stringify(manifest, null, 2) + '\n'); counts.files++;
  for (const dir of ['hooks', 'commands']) if (isDir(path.join(pluginSrc, dir))) copyTree(path.join(pluginSrc, dir), path.join(outAbs, dir), counts);
  writeFile(path.join(outAbs, 'WHATS-NEW.md'), toPlugin(normalise(fs.readFileSync(path.join(pluginSrc, 'WHATS-NEW.md'))).toString('utf8'))); counts.files++;
  if (isDir(path.join(outAbs, 'commands'))) for (const rel of listFilesPlain(path.join(outAbs, 'commands'))) {
    if (!rel.endsWith('.md')) continue;
    const f = path.join(outAbs, 'commands', rel); fs.writeFileSync(f, toPlugin(fs.readFileSync(f, 'utf8')));
  }

  // ---- 3-4. skills + path rewrite ----
  const rewritten = [];
  for (const skill of skills) {
    const from = path.join(skillsSrc, skill), to = path.join(outAbs, 'skills', short(skill));
    for (const rel of listFiles(from)) {
      if (/^link-qc-[^/]+\/SKILL\.md$/.test(posix(rel))) { err('nested-skill', `.claude/skills/${skill}/${posix(rel)} — a skill folder sits INSIDE ${skill} (a folder dropped there by mistake?). Move or delete it: it would ship as a second copy of that skill`); continue; }
      if (2 + posix(rel).split('/').length - 1 > MAX_FOLDERS) { omitted.push(`skills/${short(skill)}/${posix(rel)}`); continue; } // skills/<skill>/… too deep for the library
      let buf = normalise(fs.readFileSync(path.join(from, rel)));
      if (isInstructionFile(rel)) {
        let { text, count } = rewritePaths(buf.toString('utf8'));
        if (rel === 'SKILL.md') {
          const withNotice = injectNotice(text);
          if (withNotice === null) err('skill-front-matter', `${skill}/SKILL.md has no front-matter`); else text = withNotice;
        }
        if (count) { counts.rewrittenFiles++; counts.rewrittenRefs += count; rewritten.push({ file: `skills/${short(skill)}/${rel}`, refs: count }); }
        buf = Buffer.from(toPlugin(text), 'utf8');
      }
      writeFile(path.join(to, rel), buf);
      counts.files++; counts.bytes += buf.length;
    }
    counts.skills++;
  }

  // ---- 5. verify the build as a tester's machine will hold it ----
  const skillsOut = path.join(outAbs, 'skills');
  const checkRef = (file, skill, rest, kind) => {
    const target = path.join(skillsOut, skill, ...rest.split('/').filter(Boolean));
    if (!fs.existsSync(target)) err('broken-reference', `${file}: ${kind}${skill}${rest} does not exist in the build`);
  };
  const fullName = skillNameRe(SKILLS.filter((s) => short(s) !== s));
  for (const skill of shortNames) {
    const md = path.join(skillsOut, skill, 'SKILL.md');
    const text = fs.readFileSync(md, 'utf8');
    const fm = frontMatterOf(text);
    if (!fm || fm.name !== skill) err('skill-name', `skills/${skill}/SKILL.md front-matter name is ${JSON.stringify(fm?.name)} — must equal the folder`);
    // the library's own validation: a description holds no XML-looking tag (`<page>`) and at most 1024 characters
    const desc = (text.match(/^---\n[\s\S]*?^description:([\s\S]*?)(?=^[A-Za-z_-]+:|^---$)/m)?.[1] ?? '').replace(/\s+/g, ' ').trim().replace(/^[>|][+-]?\s*/, '').replace(/^["']|["']$/g, '');
    const tag = desc.match(/<[^>\s][^>]*>/);
    if (tag) err('skill-description-tag', `skills/${skill}/SKILL.md description contains ${tag[0]} — the library refuses an XML-looking tag there (write {name})`);
    if (desc.length > 1024) err('skill-description-length', `skills/${skill}/SKILL.md description is ${desc.length} characters — the library allows 1024`);
    if (text.split(NOTICE_MARK).length !== 2) err('notice', `skills/${skill}/SKILL.md must carry the plugin notice exactly once`);
    for (const rel of listFilesPlain(path.join(skillsOut, skill))) {
      if (!isInstructionFile(rel)) continue;
      const file = `skills/${skill}/${rel}`, body = fs.readFileSync(path.join(skillsOut, skill, rel), 'utf8');
      if (/\.claude\/skills\/(link-qc-|\{this skill\})/.test(body)) err('project-path-left', `${file} still names a project path .claude/skills/link-qc-…`);
      const full = fullName ? body.match(fullName) : null;
      if (full) err('skill-name-left', `${file} still names ${full[1]} — the plugin ships it as ${short(full[1])}`);
      for (const m of body.matchAll(/\{suite\}\/((?:link-qc-(?:\d+\.\d+-)?|\d+(?:\.\d+)?L?-)[A-Za-z0-9-]*)((?:\/[A-Za-z0-9_.@-]+)*)/g)) checkRef(file, m[1], m[2].replace(/\.+$/, ''), '{suite}/');
      for (const m of body.matchAll(/(?<![A-Za-z0-9_.\/-])\.\.\/((?:link-qc-(?:\d+\.\d+-)?|\d+(?:\.\d+)?L?-)[A-Za-z0-9-]*)((?:\/[A-Za-z0-9_.@-]+)*)/g)) checkRef(file, m[1], m[2].replace(/\.+$/, ''), '../');
    }
  }
  try { JSON.parse(fs.readFileSync(path.join(outAbs, 'hooks', 'hooks.json'), 'utf8')); } catch (e) { err('hooks-json', e.message); }
  const hook = path.join(outAbs, 'hooks', 'whats-new.mjs');
  if (!isFile(hook)) err('hook-missing', 'hooks/whats-new.mjs');
  else { const r = spawnSync(process.execPath, ['--check', hook], { encoding: 'utf8' }); if (r.status !== 0) err('hook-syntax', (r.stderr || '').split('\n')[0]); }
  const ignored = gitIgnoredCount(outAbs);
  if (ignored) err('out-git-ignored', `${ignored} file(s) of ${outAbs} are git-ignored there — a publish would leave them behind (an empty plugin). Build into a folder outside the repository (the default) or one git does not ignore`);
  if (isDir(path.join(outAbs, 'bin'))) err('top-level-bin', 'a plugin synced through an organization library must not have a top-level bin/');
  if (omitted.length) warnings.push(`${omitted.length} file(s) left out — more than ${MAX_FOLDERS} folders deep, the library refuses them: ${omitted.join(', ')}`);
  return finish(outAbs, shortNames, rewritten);

  function finish(outDir = null, list = [], rewrittenFiles = []) {
    return {
      tool: 'build-plugin', out: outDir ? posix(outDir) : null,
      plugin: manifest ? { name: manifest.name ?? null, version: manifest.version ?? null } : null,
      notes: notes[0] ? { version: notes[0].version, date: notes[0].date, bullets: notes[0].bullets.length } : null,
      skills: list, counts, rewritten: rewrittenFiles, omitted, warnings, errors, gate: errors.length ? 'FAIL' : 'PASS',
    };
  }
}

// how many files of a folder git would ignore (0 outside a git work tree). A publish sends only what git does not ignore.
function gitIgnoredCount(dir) {
  try {
    const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', '.'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    return Math.max(0, listFilesPlain(dir).length - out.split(' ').filter(Boolean).length);
  } catch { return 0; }
}

function listFilesPlain(dir) {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out.push(posix(path.relative(dir, p))); } };
  walk(dir);
  return out;
}

// sha256 of every file of a build, by relative path — the harness compares two builds and the untouched files with it
export function treeHashes(dir) {
  const out = {};
  for (const rel of listFilesPlain(dir).sort()) out[rel] = sha(fs.readFileSync(path.join(dir, rel)));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const extra = typeof args.extra === 'string' ? args.extra.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const check = Boolean(args.check);
  const tmp = check ? fs.mkdtempSync(path.join(os.tmpdir(), 'link-qc-plugin-')) : null;
  const name = typeof args.name === 'string' ? args.name : null;
  const out = check ? path.join(tmp, 'link-qc') : path.resolve(typeof args.out === 'string' ? args.out : path.join(os.homedir(), '.link-ai-pro', 'plugin-build', name || 'link-qc'));
  let payload;
  try { payload = await build({ out, extra, name }); }
  catch (e) { payload = { tool: 'build-plugin', out: null, errors: [{ code: 'crash', detail: e.stack || String(e) }], gate: 'FAIL' }; }
  payload.mode = check ? 'check' : 'build';
  if (check) { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} payload.out = null; }
  else if (payload.gate === 'FAIL' && payload.out) { try { fs.rmSync(payload.out, { recursive: true, force: true }); } catch {} payload.removed = payload.out; payload.out = null; } // never leave a failed build behind
  if (args.pretty) {
    const c = payload.counts || {};
    console.log(`${payload.gate}  ${payload.plugin?.name ?? 'plugin'} ${payload.plugin?.version ?? ''}  (${payload.mode})`);
    if (payload.gate === 'PASS') {
      console.log(`  ${c.skills} skills · ${c.files} files · ${(c.bytes / 1048576).toFixed(1)} MB · ${c.rewrittenRefs} project paths rewritten in ${c.rewrittenFiles} files`);
      console.log(`  what's new: ${payload.notes.version}${payload.notes.date ? ` (${payload.notes.date})` : ''} — ${payload.notes.bullets} line(s)`);
      console.log(payload.out ? `  written to ${payload.out}` : '  nothing written (--check)');
    }
    for (const e of payload.errors || []) console.log(`  ✗ ${e.code}: ${e.detail}`);
    for (const w of payload.warnings || []) console.log(`  ! ${w}`);
  } else console.log(JSON.stringify(payload, null, 2));
  process.exit(payload.gate === 'PASS' ? 0 : 1);
}
