// Two world pull requests never conflict (docs/new-world.md, "One world, its own files"): the generator makes two throwaway worlds, with neighbouring ids
// (the worst case for the old one-line-per-world tables), on two branches of a small git repository holding today's copies of the files it reads, and
// the second branch merges into the first with no conflict and no file in common. scripts/worldmerge-check.mjs runs the same check on a clone of HEAD.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { generate } from '../scripts/newworld.mjs';
import { twoWorldsMerge } from '../scripts/worldmerge-check.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const IDS = /** @type {[string, string]} */ (['proofkelp', 'proofkelpie']);

describe('two new worlds, two branches, one merge', () => {
  it('merges with zero conflicts, and the two worlds touch no file in common', () => {
    // the files the generator reads, traced by running it here
    /** @type {Set<string>} */ const reads = new Set();
    for (const id of IDS) generate({ id, name: `Proof ${id}` }, (p) => { reads.add(p); return readFileSync(join(ROOT, p), 'utf8'); }, (p) => existsSync(join(ROOT, p)));
    const dir = mkdtempSync(join(tmpdir(), 'worldmerge-'));
    try {
      for (const p of reads) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), readFileSync(join(ROOT, p))); }
      const git = (/** @type {string[]} */ a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, stdio: 'pipe' });
      git(['init', '--quiet']);
      git(['add', '-A']);
      git(['commit', '--quiet', '-m', 'base']);
      const r = twoWorldsMerge(dir, IDS);
      expect(r.conflicts, 'conflicting files').toEqual([]);
      expect(r.shared, 'files both worlds touch').toEqual([]);
      expect(r.ok).toBe(true);
      for (const [id, files] of [[IDS[0], r.filesA], [IDS[1], r.filesB]]) {
        expect(files.length, id).toBe(10);
        for (const f of /** @type {string[]} */ (files)) expect(f.split('/').pop(), `${id} wrote into a file that is not its own`).toMatch(new RegExp(`^${id}[a-z]*\\.(contract\\.test\\.js|js|json)$`));
      }
      expect(existsSync(join(dir, `features/worlds/${IDS[0]}.json`)) && existsSync(join(dir, `features/worlds/${IDS[1]}.json`)), 'both worlds are there after the merge').toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
