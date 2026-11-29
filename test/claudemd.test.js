import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

// CLAUDE.md tells AI sessions how to work here, including the rules for merging pull requests. It must not drift:
// every command it names must exist, every file path it points at must exist, and the merge rules must stay stated.
const root = new URL('../', import.meta.url).pathname;
const md = readFileSync(root + 'CLAUDE.md', 'utf8');
const pkg = JSON.parse(readFileSync(root + 'package.json', 'utf8'));

describe('CLAUDE.md', () => {
  it('names only npm scripts that exist', () => {
    const named = [...md.matchAll(/npm run ([a-z:]+)/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(5);
    for (const s of new Set(named)) expect(pkg.scripts[s], `npm run ${s}`).toBeTruthy();
  });

  it('points only at files and folders that exist', () => {
    const paths = [...md.matchAll(/`((?:docs|scripts|test|src|supabase|ios|\.github)\/[A-Za-z0-9_./-]+)`/g)].map((m) => m[1]).filter((p) => !p.includes('*') && !/\.\.\./.test(p));
    expect(paths.length).toBeGreaterThan(10);
    for (const p of new Set(paths)) expect(existsSync(root + p), p).toBe(true);
  });

  it('keeps the merge policy: conditions, the ask-first list and "never on red"', () => {
    expect(md).toMatch(/Never merge on red/);
    expect(md).toMatch(/Create a merge commit/);
    expect(md).toMatch(/Ask the owner first/);
    for (const w of ['.github/workflows/', 'Supabase', 'major version bump', 'raises a baseline']) expect(md).toContain(w);
    for (const check of ['static', 'test (1)', 'build', 'CodeQL']) expect(md).toContain(check);
  });

  it('keeps the safety rules about live data and secrets', () => {
    expect(md).toMatch(/Supabase is live production/);
    expect(md).toMatch(/explicit go-ahead/);
    expect(md).toMatch(/Never commit/);
  });
});
