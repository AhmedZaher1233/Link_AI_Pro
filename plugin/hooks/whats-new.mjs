#!/usr/bin/env node
// SessionStart hook of the `link-qc` plugin: the ONE-TIME "what changed" notice after an install or an update.
// Node >= 18, zero dependencies. It reads the plugin's own plugin.json + WHATS-NEW.md and writes ONE small state file.
//
//   {plugin root}/.claude-plugin/plugin.json   the installed version
//   {plugin root}/WHATS-NEW.md                 `## x.y.z — date` sections, newest first, one-line bullets
//   {CLAUDE_PLUGIN_DATA}/whats-new.json        { "seen": "x.y.z" } — kept across plugin updates
//                                              (no CLAUDE_PLUGIN_DATA → ~/.link-ai-pro/plugin-link-qc/)
//
// Behaviour — one JSON object on stdout or nothing at all, exit code always 0:
//   same version as last seen          nothing
//   first run (no state)               "installed" + the notes of the installed version
//   a newer version than last seen     "updated a → b" + the notes of every version in (a, b], newest first
//   an older version (a downgrade)     nothing; the state is rewritten
// `systemMessage` is the line the USER sees; `additionalContext` tells the model the same, so "what changed?" can be
// answered. The notice is shown ONLY after the state was saved — a folder that cannot be written means no notice,
// never the same notice at every session start. Any error (no file, bad JSON) is silence: a notice never breaks a
// session, and nothing here reads the project, the environment's secrets or the network.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BULLETS = 12;
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

export function compareSemver(a, b) {
  const x = SEMVER.exec(a || ''), y = SEMVER.exec(b || '');
  if (!x || !y) return null;
  for (let i = 1; i <= 3; i++) if (Number(x[i]) !== Number(y[i])) return Number(x[i]) < Number(y[i]) ? -1 : 1;
  return 0;
}

// [{ version, date, bullets[] }] in document order; text outside a version section is ignored
export function parseNotes(text) {
  const out = [];
  let cur = null;
  for (const line of String(text || '').split(/\r?\n/)) {
    const h = line.match(/^##\s+(\d+\.\d+\.\d+)\s*(?:[—–-]\s*(.*?))?\s*$/);
    if (h) { cur = { version: h[1], date: h[2] || null, bullets: [] }; out.push(cur); continue; }
    if (/^#{1,6}\s/.test(line)) { cur = null; continue; }
    const b = cur && line.match(/^\s*[-*]\s+(.+?)\s*$/);
    if (b) cur.bullets.push(b[1]);
  }
  return out;
}

// the notice for (seen → version), or null when there is nothing to say
export function buildNotice({ name, version, seen, notes, skillCount, notesPath }) {
  if (!SEMVER.test(version || '') || seen === version) return null;
  let title, sections;
  if (!seen || !SEMVER.test(seen)) {
    title = `Link QC plugin ${version} installed${skillCount ? ` — ${skillCount} skills, type /${name}: to list them` : ''}.`;
    sections = notes.filter((n) => n.version === version);
  } else if (compareSemver(version, seen) > 0) {
    title = `Link QC plugin updated: ${seen} → ${version}.`;
    sections = notes.filter((n) => compareSemver(n.version, seen) > 0 && compareSemver(n.version, version) <= 0)
      .sort((a, b) => compareSemver(b.version, a.version));
  } else return null; // a downgrade: nothing to announce
  const lines = [];
  let shown = 0, hidden = 0;
  for (const s of sections) {
    if (!s.bullets.length) continue;
    const room = MAX_BULLETS - shown;
    if (room <= 0) { hidden += s.bullets.length; continue; }
    if (sections.length > 1) lines.push(`${s.version}${s.date ? ` (${s.date})` : ''}:`);
    for (const b of s.bullets.slice(0, room)) lines.push(` • ${b}`);
    shown += Math.min(room, s.bullets.length);
    hidden += Math.max(0, s.bullets.length - room);
  }
  const body = lines.length ? ['What changed:', ...lines] : [];
  if (hidden) body.push(` … and ${hidden} more`);
  const user = [title, ...body, `Full notes: ${notesPath}`].join('\n');
  return { user, model: `${title} ${lines.length ? 'Release notes shown to the user: ' + lines.map((l) => l.trim()).join(' ') : ''} (full notes: ${notesPath})`.replace(/\s+/g, ' ').trim() };
}

function readState(file) { try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return typeof j.seen === 'string' ? j.seen : null; } catch { return null; } }
function writeState(file, version) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ seen: version, at: new Date().toISOString() }) + '\n');
    fs.renameSync(tmp, file);
    return true;
  } catch { return false; }
}

export function main({ root, env = process.env, home = os.homedir() } = {}) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin', 'plugin.json'), 'utf8'));
  const version = manifest.version, name = manifest.name || 'link-qc';
  if (!SEMVER.test(version || '')) return null;
  const dirs = [env.CLAUDE_PLUGIN_DATA, path.join(home, '.link-ai-pro', `plugin-${name}`)].filter(Boolean);
  const seen = dirs.map((d) => readState(path.join(d, 'whats-new.json'))).find(Boolean) || null;
  if (seen === version) return null;
  if (!dirs.some((d) => writeState(path.join(d, 'whats-new.json'), version))) return null; // never a notice that repeats
  const notesPath = path.join(root, 'WHATS-NEW.md');
  let notes = [];
  try { notes = parseNotes(fs.readFileSync(notesPath, 'utf8')); } catch {}
  let skillCount = 0;
  try { skillCount = fs.readdirSync(path.join(root, 'skills')).filter((e) => fs.existsSync(path.join(root, 'skills', e, 'SKILL.md'))).length; } catch {}
  const notice = buildNotice({ name, version, seen, notes, skillCount, notesPath: notesPath.replace(/\\/g, '/') });
  if (!notice) return null;
  return { systemMessage: notice.user, hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: notice.model } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const out = main({ root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') });
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
  } catch { /* silence: a notice never breaks a session */ }
  process.exit(0);
}
