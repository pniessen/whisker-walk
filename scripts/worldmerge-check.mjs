// The proof that two world pull requests no longer conflict (docs/new-world.md, "One world, its own files"):
//
//   node scripts/worldmerge-check.mjs [--ids proofkelp,proofkelpie] [--keep]
//
// It clones this checkout's HEAD into a temporary folder (a shared clone: your checkout and its branches are not touched), makes one throwaway world
// with scripts/newworld.mjs on each of two branches cut from HEAD, commits each, and merges the second into the first. It passes when the merge has
// no conflict and the two branches touched no file in common. The default ids are neighbours with no id between them (the worst case for the old
// one-line-per-world tables). Commit your work first: it checks HEAD. --keep leaves the folder for a look. test/worldmerge.test.js runs the same
// check (twoWorldsMerge) on a small repository made from today's files.
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { generate, apply } from './newworld.mjs';

const ID = ['-c', 'user.name=worldmerge-check', '-c', 'user.email=worldmerge-check@localhost', '-c', 'commit.gpgsign=false'];
const git = (/** @type {string} */ cwd, /** @type {string[]} */ args) => execFileSync('git', [...ID, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/**
 * In the git repository `dir` (its HEAD is the base): world `a` on one branch, world `b` on another, then `b` merged into `a`.
 * @returns {{ ok: boolean, conflicts: string[], shared: string[], filesA: string[], filesB: string[] }}
 */
export function twoWorldsMerge(/** @type {string} */ dir, /** @type {[string, string]} */ [a, b]) {
  const base = git(dir, ['rev-parse', 'HEAD']);
  const read = (/** @type {string} */ p) => readFileSync(join(dir, p), 'utf8');
  const exists = (/** @type {string} */ p) => existsSync(join(dir, p));
  const make = (/** @type {string} */ id) => {
    git(dir, ['checkout', '--quiet', '-b', `world-${id}`, base]);
    const out = generate({ id, name: `Proof ${id}` }, read, exists);
    apply(out, dir);
    git(dir, ['add', '-A']);
    git(dir, ['commit', '--quiet', '-m', `throwaway world ${id}`]);
    return git(dir, ['diff', '--name-only', base, 'HEAD']).split('\n').filter(Boolean);
  };
  const filesA = make(a);
  const filesB = make(b);
  git(dir, ['checkout', '--quiet', `world-${a}`]);
  let conflicts = [];
  try {
    git(dir, ['merge', '--no-edit', '--quiet', `world-${b}`]);
  } catch {
    conflicts = git(dir, ['diff', '--name-only', '--diff-filter=U']).split('\n').filter(Boolean);
    git(dir, ['merge', '--abort']);
  }
  const shared = filesA.filter((f) => filesB.includes(f));
  return { ok: !conflicts.length && !shared.length, conflicts, shared, filesA, filesB };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (/** @type {string} */ k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const ids = /** @type {[string, string]} */ ((arg('ids') ?? 'proofkelp,proofkelpie').split(','));
  const here = fileURLToPath(new URL('..', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'worldmerge-'));
  try {
    if (git(here, ['status', '--porcelain'])) console.log('(uncommitted changes are not in the check: it clones HEAD)');
    execFileSync('git', ['clone', '--quiet', '--shared', here, dir], { stdio: 'ignore' });
    const r = twoWorldsMerge(dir, ids);
    console.log(`world ${ids[0]} adds ${r.filesA.length} files:\n${r.filesA.map((f) => `  ${f}`).join('\n')}`);
    console.log(`world ${ids[1]} adds ${r.filesB.length} files:\n${r.filesB.map((f) => `  ${f}`).join('\n')}`);
    console.log(`files both touch: ${r.shared.length ? r.shared.join(', ') : 'none'}`);
    console.log(`merge: ${r.conflicts.length ? `CONFLICTS in ${r.conflicts.join(', ')}` : 'clean, zero conflicts'}`);
    process.exitCode = r.ok ? 0 : 1;
  } finally {
    if (process.argv.includes('--keep')) console.log(`kept ${dir}`);
    else rmSync(dir, { recursive: true, force: true });
  }
}
