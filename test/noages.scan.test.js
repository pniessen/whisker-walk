import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { noAgesPattern } from '../scripts/noages-patterns.mjs';

// The repository is public: the owner's children's ages and school grades stay out of it (CLAUDE.md).
// The pattern lives in scripts/noages-patterns.mjs, shared with the pre-push hook.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bad = noAgesPattern;

describe('no children ages in the repo', () => {
  it('finds no ages or grades in tracked docs, src, test, tools', () => {
    const out = execFileSync('git', ['ls-files', '-z', 'docs', 'src', 'test', 'tools', 'CLAUDE.md', 'CONTRIBUTING.md'], { cwd: root, maxBuffer: 64 * 1024 * 1024 }).toString();
    const found = [];
    for (const f of out.split('\0').filter(Boolean)) {
      if (/\.(png|jpe?g|gif|webp|ico|glb|gltf|mp3|ogg|wav|woff2?|pdf|zip|bin|mp4)$/i.test(f)) continue;
      let text;
      try { text = readFileSync(join(root, f), 'utf8'); } catch { continue; }
      if (text.includes('\0')) continue;
      text.split('\n').forEach((line, i) => { if (bad.test(line)) found.push(`${f}:${i + 1}`); });
    }
    expect(found).toEqual([]);
  });
});
