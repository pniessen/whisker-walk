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

  it('keeps the merge policy: conditions, the short ask-first list (three things), self-revert and the hard nevers', () => {
    expect(md).toMatch(/Create a merge commit/);
    for (const check of ['static', 'test (1)', 'build', 'CodeQL']) expect(md).toContain(check);
    expect(md).toMatch(/Ask the owner first, before merging, for these three things only/);
    for (const w of ['live Supabase project', 'saved-game format', 'secret, key, backup', 'Privacy or legal wording', 'When a Dependabot update fails a check']) expect(md).toContain(w);
    expect(md).not.toMatch(/\d\. An update of \*\*`three`\*\*/);
    expect(md).toMatch(/reverts the merge at once/);
    expect(md).toMatch(/merge on a red, skipped or still-running required check/);
    expect(md).toMatch(/pull\s+request from someone else/);
  });

  it('keeps the safety rules about live data and secrets', () => {
    expect(md).toMatch(/Supabase is live production/);
    expect(md).toMatch(/explicit go-ahead/);
    expect(md).toMatch(/Never commit/);
  });
});
