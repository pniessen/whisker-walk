import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { noAgesPattern } from '../scripts/noages-patterns.mjs';
import { rangesFromPrePush } from '../scripts/noages-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checker = join(root, 'scripts', 'noages-check.mjs');
// Built from pieces so this file does not trip the scan itself.
const badLine = `a ${['11', 'year', 'old'].join('-')} reader`;

/** @param {string[]} args @param {string} cwd */
const git = (args, cwd) => execFileSync('git', args, { cwd }).toString().trim();

/** @param {string} text @param {string} msg */
function repoWith(text, msg) {
  const d = mkdtempSync(join(tmpdir(), 'noages-'));
  git(['init', '-q'], d);
  git(['config', 'user.email', 't@example.com'], d);
  git(['config', 'user.name', 't'], d);
  writeFileSync(join(d, 'a.md'), 'start\n');
  git(['add', '.'], d);
  git(['commit', '-qm', 'base'], d);
  const base = git(['rev-parse', 'HEAD'], d);
  writeFileSync(join(d, 'a.md'), `start\n${text}\n`);
  git(['commit', '-qam', msg], d);
  return { d, base, head: git(['rev-parse', 'HEAD'], d) };
}

/** @param {string} d @param {string} base @param {string} head */
const push = (d, base, head) =>
  spawnSync('node', [checker], { cwd: d, input: `refs/heads/x ${head} refs/heads/x ${base}\n`, encoding: 'utf8' });

describe('pre-push no-ages hook', () => {
  it('uses the shared pattern', () => {
    expect(noAgesPattern.test(badLine)).toBe(true);
    expect(noAgesPattern.test('two children')).toBe(false);
  });
  it('refuses an added line', () => {
    const { d, base, head } = repoWith(badLine, 'ok');
    const r = push(d, base, head);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('a.md');
  });
  it('refuses a commit message', () => {
    const { d, base, head } = repoWith('fine', badLine);
    expect(push(d, base, head).status).toBe(1);
  });
  it('lets clean pushes through', () => {
    const { d, base, head } = repoWith('two children', 'ok');
    expect(push(d, base, head).status).toBe(0);
  });
  it('ignores deletions and handles new branches', () => {
    expect(rangesFromPrePush(`(delete) ${'0'.repeat(40)} refs/heads/x ${'a'.repeat(40)}\n`)).toEqual([]);
    expect(rangesFromPrePush(`refs/heads/x ${'b'.repeat(40)} refs/heads/x ${'0'.repeat(40)}\n`)).toEqual([`${'b'.repeat(40)} --not --remotes`]);
  });
  it('ships an executable hook script that calls the checker', () => {
    const entry = git(['ls-files', '-s', 'scripts/githooks/pre-push'], root);
    expect(entry.startsWith('100755')).toBe(true);
    expect(readFileSync(join(root, 'scripts', 'githooks', 'pre-push'), 'utf8')).toContain('noages-check.mjs');
  });
});
