import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide, checksProblem, REQUIRED_CHECKS, SHARDS } from '../scripts/deploy-proof.mjs';

// scripts/deploy-proof.mjs lets deploy.yml skip the tests only with proof that this exact tree passed.
// Every way it can say no is here.
const HEAD = 'a'.repeat(40);
const BASE = 'b'.repeat(40);
const PR = 'c'.repeat(40);
const TREE = 'd'.repeat(40);
const ENV = { GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main', GITHUB_REPOSITORY: 'o/r', GITHUB_SHA: HEAD };

const check = (name, over = {}) => ({ name, status: 'completed', conclusion: 'success', app: { slug: 'github-actions' }, ...over });
const green = () => REQUIRED_CHECKS.map((n) => check(n));
const answer = (runs) => ({ total_count: runs.length, check_runs: runs });

// A fake git and gh: `over` changes one answer; an Error value is thrown.
function fake(over = {}) {
  const calls = [];
  const a = { parents: `${HEAD} ${BASE} ${PR}`, ancestor: '', tree: TREE, prTree: TREE, gh: JSON.stringify(answer(green())), ...over };
  const run = (cmd, args) => {
    calls.push([cmd, ...args].join(' '));
    let v;
    if (cmd === 'gh') v = a.gh;
    else if (args[0] === 'rev-list') v = a.parents;
    else if (args[0] === 'merge-base') v = a.ancestor;
    else if (args[1] === 'HEAD^{tree}') v = a.tree;
    else v = a.prTree;
    if (v instanceof Error) throw v;
    return `${v}\n`;
  };
  return { run, calls };
}
const ask = (over, env = {}) => decide({ ...ENV, ...env }, fake(over).run);
const ghWith = (runs) => ({ gh: JSON.stringify(answer(runs)) });
const refused = (result, why) => {
  expect(result.passed).toBe(false);
  expect(result.why).toMatch(why);
};

describe('deploy proof: yes', () => {
  it('skips only when the tree is the pull request head and every check passed on it', () => {
    const f = fake();
    expect(decide(ENV, f.run).passed).toBe(true);
    expect(f.calls).toContain(`git merge-base --is-ancestor ${BASE} ${PR}`);
    expect(f.calls).toContain(`git rev-parse ${PR}^{tree}`);
    expect(f.calls).toContain(`gh api repos/o/r/commits/${PR}/check-runs?per_page=100`);
  });

  it('requires static, all eight test shards and build, the shards ci.yml runs', () => {
    expect(REQUIRED_CHECKS).toEqual(['static', 'test (1)', 'test (2)', 'test (3)', 'test (4)', 'test (5)', 'test (6)', 'test (7)', 'test (8)', 'build']);
    const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
    expect(ci.match(/shard: \[([^\]]+)\]/)[1].split(',')).toHaveLength(SHARDS);
  });

  it('ignores other checks, such as CodeQL, whatever they say', () => {
    expect(ask(ghWith([...green(), check('analyze', { conclusion: 'failure' })])).passed).toBe(true);
  });
});

describe('deploy proof: every way it says no', () => {
  it('a manual run, another branch, or missing settings', () => {
    refused(ask({}, { GITHUB_EVENT_NAME: 'workflow_dispatch' }), /not a push/);
    refused(ask({}, { GITHUB_REF: 'refs/tags/v1' }), /not main/);
    refused(ask({}, { GITHUB_REPOSITORY: '' }), /no repository/);
    refused(ask({}, { GITHUB_SHA: '' }), /no repository or commit/);
    refused(decide({}, fake().run), /not a push/);
  });

  it('a checkout that is not the pushed commit', () => {
    refused(ask({ parents: `${'e'.repeat(40)} ${BASE} ${PR}` }), /not the pushed commit/);
  });

  it('a direct push or revert (one parent), a root commit, or an octopus merge', () => {
    refused(ask({ parents: `${HEAD} ${BASE}` }), /not a merge commit/);
    refused(ask({ parents: HEAD }), /not a merge commit/);
    refused(ask({ parents: `${HEAD} ${BASE} ${PR} ${TREE}` }), /not a merge commit/);
  });

  it('a pull request head that did not contain main', () => {
    refused(ask({ ancestor: new Error('exit 1') }), /did not contain main/);
  });

  it('a merged tree that differs from the pull request head', () => {
    refused(ask({ prTree: 'e'.repeat(40) }), /tree differs/);
    refused(ask({ tree: '', prTree: '' }), /tree differs/);
  });

  it.each(REQUIRED_CHECKS)('check %s missing, failed, skipped, cancelled, neutral or still running', (name) => {
    const rest = green().filter((r) => r.name !== name);
    refused(ask(ghWith(rest)), /is missing/);
    for (const conclusion of ['failure', 'skipped', 'cancelled', 'neutral', 'timed_out', null]) {
      refused(ask(ghWith([...rest, check(name, { conclusion })])), /check "/);
    }
    for (const status of ['queued', 'in_progress']) {
      refused(ask(ghWith([...rest, check(name, { status, conclusion: null })])), new RegExp(status));
    }
  });

  it('a red run beside a green one of the same name', () => {
    refused(ask(ghWith([...green(), check('build', { conclusion: 'failure' })])), /"build" is failure/);
  });

  it('a check from another app under a required name', () => {
    const rest = green().filter((r) => r.name !== 'build');
    refused(ask(ghWith([...rest, check('build', { app: { slug: 'someone-else' } })])), /"build" is missing/);
  });

  it('a list that is cut short or is not a list', () => {
    refused(ask({ gh: JSON.stringify({ total_count: 101, check_runs: green() }) }), /not every check/);
    for (const gh of ['{}', 'null', '[]', '{"check_runs":[]}']) refused(ask({ gh }), /couldn't read/);
    expect(checksProblem(undefined)).toMatch(/couldn't read/);
  });

  it('an error from git or gh, or an answer that is not JSON', () => {
    refused(ask({ parents: new Error('no git') }), /error: no git/);
    refused(ask({ tree: new Error('bad object') }), /error: bad object/);
    refused(ask({ gh: new Error('HTTP 403') }), /error: HTTP 403/);
    refused(ask({ gh: '<html>' }), /error:/);
  });

  it('run as a script it writes passed=false and exits 0', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ww-proof-'));
    try {
      const out = join(dir, 'out');
      const script = fileURLToPath(new URL('../scripts/deploy-proof.mjs', import.meta.url));
      const env = { ...process.env, GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_OUTPUT: out };
      expect(execFileSync(process.execPath, [script], { env, encoding: 'utf8' })).toMatch(/Running the tests/);
      expect(readFileSync(out, 'utf8')).toBe('passed=false\n');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
