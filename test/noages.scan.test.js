import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// The repository is public: the owner's children's ages and school grades stay out of it (CLAUDE.md).
// The pattern is built from pieces so this file does not trip itself.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const n = ['9', '11'].join('|');
const yr = ['year', 'old'].join('-');
const bad = new RegExp(
  [`girl of 1${1}`, `boy of ${9}`, `\\b(${n})-${yr}s?\\b`, `aged (9 and 11|11 and 9)`, `\\b(3rd|5th|third|fifth)[- ]grade`, `1${1}th birthday`].join('|'),
  'i',
);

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
