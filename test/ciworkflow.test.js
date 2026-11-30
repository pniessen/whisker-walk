import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// .github/workflows/ci.yml runs the checks of deploy.yml before a merge. These tests keep the two in step and keep
// the pull-request workflow safe: no secrets, read-only token, no deploy. (No YAML package in node_modules, so
// regex assertions, as in releaseworkflow.test.js.)
const read = (f) => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), 'utf8');
const ci = read('ci.yml');
const deploy = read('deploy.yml');
const runs = (yml) => [...yml.matchAll(/^\s*(?:- )?run:\s*(.+)$/gm)].map((m) => m[1].trim());

describe('ci.yml (checks on pull requests)', () => {
  it('runs on pull requests and by hand, never on a push to main', () => {
    const on = ci.match(/^on:\n([\s\S]*?)\n\n/m)[1];
    expect(on).toMatch(/pull_request:/);
    expect(on).not.toMatch(/\bpush:/);
    expect(on).not.toMatch(/pull_request_target/);
  });

  it('has a read-only token, no secrets and nothing that deploys', () => {
    expect(ci).toMatch(/permissions:\n  contents: read\n/);
    expect(ci).not.toMatch(/pages:\s*write|id-token:\s*write|contents:\s*write/);
    expect(ci).not.toMatch(/secrets\./);
    expect(ci).not.toMatch(/deploy-pages|upload-pages-artifact|configure-pages/);
  });

  it('has the three jobs branch protection will require', () => {
    for (const job of ['static', 'test', 'build']) expect(ci).toMatch(new RegExp(`^  ${job}:`, 'm'));
  });

  it('runs every check deploy.yml runs before it builds for the site', () => {
    const mine = runs(ci);
    // the commands deploy.yml's static, test and build jobs run (its stale-check and pages steps do not apply to a pull request)
    for (const cmd of ['npm ci', 'npm run typecheck', 'npm run lint', 'npm run anycheck', 'npm run filesize', 'node scripts/series.mjs verify', 'npm run build']) {
      expect(deploy, `deploy.yml runs ${cmd}`).toContain(cmd);
      expect(mine, `ci.yml runs ${cmd}`).toContain(cmd);
    }
    expect(mine).toContain('npx vitest run --shard=${{ matrix.shard }}/4');
    expect(deploy).toContain('npx vitest run --shard=${{ matrix.shard }}/4');
    expect(ci).toMatch(/shard: \[1, 2, 3, 4\]/);
    expect(ci).toContain('grep -rl "ww-private-family" dist');
  });

  it('uses the same Node and action versions as deploy.yml', () => {
    expect(ci).toMatch(/node-version: 26/);
    expect(deploy).toMatch(/node-version: 26/);
    for (const name of ['actions/checkout', 'actions/setup-node']) {
      const re = new RegExp(`uses: ${name}@(v\\d+)`);
      expect(ci.match(re)?.[1]).toBeTruthy();
      expect(ci.match(re)?.[1]).toBe(deploy.match(re)?.[1]);
    }
  });
});
