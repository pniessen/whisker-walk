import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// The files that turn on GitHub's security tools (docs/security-settings.md says what only the owner can switch on).
const dir = new URL('../.github/workflows/', import.meta.url);
const wf = (f) => readFileSync(new URL(f, dir), 'utf8');
const all = readdirSync(dir).filter((f) => f.endsWith('.yml'));

describe('workflows', () => {
  it('none uses pull_request_target (it would run fork code with secrets)', () => {
    for (const f of all) expect(wf(f), f).not.toMatch(/pull_request_target/);
  });
  it('none passes a secret to a pull request run', () => {
    expect(wf('ci.yml')).not.toMatch(/secrets\./);
    expect(wf('codeql.yml')).not.toMatch(/secrets\./);
  });
});

describe('codeql.yml', () => {
  const c = wf('codeql.yml');
  it('scans JavaScript on pushes to main, pull requests and a weekly schedule', () => {
    expect(c).toMatch(/languages: javascript-typescript/);
    expect(c).toMatch(/push:\n    branches: \[main\]/);
    expect(c).toMatch(/pull_request:/);
    expect(c).toMatch(/merge_group:/);
    expect(c).toMatch(/schedule:\n\s+- cron:/);
  });
  it('asks only for what code scanning needs, and builds or deploys nothing', () => {
    expect(c).toMatch(/security-events: write/);
    expect(c).not.toMatch(/pages:\s*write|id-token:\s*write|contents:\s*write/);
    expect(c).toMatch(/build-mode: none/);
  });
});

describe('SECURITY.md and the settings checklist', () => {
  const s = readFileSync(new URL('../.github/SECURITY.md', import.meta.url), 'utf8');
  const settings = readFileSync(new URL('../docs/security-settings.md', import.meta.url), 'utf8');
  it('tells people to report privately, and that the anon key is public by design', () => {
    expect(s).toMatch(/Report a vulnerability/);
    expect(s).toMatch(/do not open a public\s+issue/);
    expect(s).toMatch(/anon.*key.*public by design/s);
  });
  it('names the three CI jobs branch protection should require, as ci.yml defines them', () => {
    for (const job of ['static', 'test', 'build']) {
      expect(settings).toContain(job);
      expect(wf('ci.yml')).toMatch(new RegExp(`^  ${job}:`, 'm'));
    }
  });
  it('lists secret scanning, push protection and Dependabot alerts as owner switches', () => {
    for (const w of ['Secret scanning', 'Push protection', 'Dependabot alerts', 'Private vulnerability reporting']) expect(settings).toContain(w);
  });
});
