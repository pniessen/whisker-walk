import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';

// .github/workflows/ci.yml runs the checks of deploy.yml before a merge. These tests keep the two in step and keep
// the pull-request workflow safe: no secrets, read-only token, no deploy. (No YAML package in node_modules, so
// regex assertions, as in releaseworkflow.test.js.)
const read = (f) => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), 'utf8');
const ci = read('ci.yml');
const deploy = read('deploy.yml');
const runs = (yml) => [...yml.matchAll(/^\s*(?:- )?run:\s*(.+)$/gm)].map((m) => m[1].trim());

describe('ci.yml (checks on pull requests)', () => {
  it('runs on pull requests, in the merge queue and by hand, never on a push to main', () => {
    const on = ci.match(/^on:\n([\s\S]*?)\n\n/m)[1];
    expect(on).toMatch(/pull_request:/);
    expect(on).toMatch(/merge_group:/);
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

  it('names the same required checks in its header comment as docs/security-settings.md', () => {
    const names = (file, re) => [...(readSource(file).match(re)?.[0] ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const header = names('.github/workflows/ci.yml', /^# Branch protection .* should require:.*$/m);
    const doc = names('docs/security-settings.md', /\*\*Require status checks to pass\*\*[\s\S]*?\(the names/);
    expect(header).toEqual(expect.arrayContaining(['static', 'build', 'CodeQL']));
    expect(header).toEqual(doc);
  });

  it('runs every check deploy.yml runs before it builds for the site', () => {
    const mine = runs(ci);
    // the commands deploy.yml's static, test and build jobs run (its stale-check and pages steps do not apply to a pull request)
    for (const cmd of ['npm ci', 'npm run typecheck', 'npm run lint', 'npm run anycheck', 'npm run filesize', 'node scripts/series.mjs verify', 'npm run build']) {
      expect(deploy, `deploy.yml runs ${cmd}`).toContain(cmd);
      expect(mine, `ci.yml runs ${cmd}`).toContain(cmd);
    }
    expect(mine).toContain('npx vitest run --shard=${{ matrix.shard }}/8');
    expect(deploy).toContain('npx vitest run --shard=${{ matrix.shard }}/8');
    expect(ci).toMatch(/shard: \[1, 2, 3, 4, 5, 6, 7, 8\]/);
    expect(ci).toContain('grep -rl "ww-private-family" dist');
  });

  it('runs the same npm scripts as deploy.yml, both ways, so neither can drift (review 2026-12-05, #8)', () => {
    const scripts = (yml) => [...new Set(runs(yml).filter((r) => /^npm (run|ci)\b/.test(r)))].sort();
    expect(scripts(ci).length).toBeGreaterThanOrEqual(8);
    expect(scripts(deploy)).toEqual(scripts(ci));
  });

  it('gives every job that installs and runs code a time limit, in both files', () => {
    for (const [name, yml] of [['ci.yml', ci], ['deploy.yml', deploy]]) {
      for (const job of ['static', 'test', 'build', ...(name === 'deploy.yml' ? ['proof'] : [])]) {
        const body = yml.split(new RegExp(`^  ${job}:\n`, 'm'))[1]?.split(/^  [a-z][\w-]*:\n/m)[0] ?? '';
        expect(body, `${name} ${job}`).toMatch(/^    timeout-minutes: \d+/m);
      }
    }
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

// The shard lists and the `/N` of the three workflows that split the suite. A list entry dropped, or a smaller N,
// would leave files that no machine runs while every check stays green.
const SHARDED = ['ci.yml', 'deploy.yml', 'nightly-full.yml'];

/** @param {Record<string, string>} files workflow name to text. Returns what is wrong; empty means the whole suite runs.
 * Each job that splits the suite is checked on its own: nightly-full.yml splits it twice (full grid, coverage). */
const shardProblems = (files) => {
  const problems = [];
  const totals = [];
  for (const [name, text] of Object.entries(files)) {
    const yml = text.replace(/^\s*#.*$/gm, ''); // comments may say anything
    const jobs = yml.split(/^(?= {2}[a-z][\w-]*:$)/m).filter((job) => /^\s*shard:|--shard\b/m.test(job));
    if (!jobs.length) problems.push(`${name}: no job splits the suite`);
    for (const job of jobs) {
      const id = job.trim().split(':')[0];
      const lists = [...job.matchAll(/^\s*shard:\s*\[([^\]]*)\]/gm)].map((m) => m[1].split(',').map((s) => Number(s.trim())));
      const commands = job.match(/--shard\b.*$/gm) ?? [];
      const total = Number(commands[0]?.match(/^--shard=\$\{\{ matrix\.shard \}\}\/(\d+)\s*$/)?.[1]);
      if (lists.length !== 1) problems.push(`${name}: expected one inline shard list, found ${lists.length} (job ${id})`);
      else if (commands.length !== 1 || !total) problems.push(`${name}: expected one --shard=\${{ matrix.shard }}/N command (job ${id})`);
      else {
        const want = Array.from({ length: total }, (_, i) => i + 1);
        if (lists[0].join() !== want.join()) problems.push(`${name}: shard list [${lists[0]}] is not 1..${total} (job ${id})`);
        totals.push(total);
      }
    }
  }
  if (new Set(totals).size > 1) problems.push(`the workflows disagree on N: ${totals.join(', ')}`);
  return problems;
};

describe('the test shards in ci.yml, deploy.yml and nightly-full.yml', () => {
  const real = Object.fromEntries(SHARDED.map((f) => [f, read(f)]));
  const total = Number(ci.match(/--shard=\$\{\{ matrix\.shard \}\}\/(\d+)/)?.[1]);
  const numbers = Array.from({ length: total }, (_, i) => i + 1);
  const list = `shard: [${numbers.join(', ')}]`;
  const slash = `}}/${total}`;
  /** The real files with one of them edited; fails if the edit found nothing to change. */
  const edited = (name, from, to, files = real) => {
    const text = files[name].replace(from, to);
    expect(text, `${name} was edited`).not.toBe(files[name]);
    return { ...files, [name]: text };
  };

  it('each list is exactly 1..N and all three agree on N', () => {
    expect(shardProblems(real)).toEqual([]);
  });

  it.each(SHARDED)('notices a dropped list entry, a /4 command and a hand-picked shard in %s', (name) => {
    const dropped = edited(name, list, `shard: [${numbers.slice(0, -1).join(', ')}]`);
    expect(shardProblems(dropped).join()).toContain(`${name}: shard list`);
    expect(shardProblems(edited(name, slash, '}}/4')).join()).toContain(`${name}: shard list`);
    const fixed = edited(name, '--shard=${{ matrix.shard }}', '--shard=1');
    expect(shardProblems(fixed).join()).toContain(`${name}: expected one --shard`);
  });

  it('checks the second split in nightly-full.yml (coverage) as well as the first', () => {
    const name = 'nightly-full.yml';
    const at = real[name].indexOf('  coverage-part:');
    expect(at).toBeGreaterThan(0);
    const broken = real[name].slice(0, at) + real[name].slice(at).replace(list, `shard: [${numbers.slice(1).join(', ')}]`);
    expect(shardProblems({ ...real, [name]: broken })).toEqual([expect.stringContaining('(job coverage-part)')]);
  });

  it.each(SHARDED)('notices %s disagreeing on N when its own list and command match', (name) => {
    const four = edited(name, slash, '}}/4', edited(name, list, 'shard: [1, 2, 3, 4]'));
    expect(shardProblems(four)).toEqual([expect.stringContaining('disagree on N')]);
  });
});

// deploy.yml may skip its tests only with proof (scripts/deploy-proof.mjs, test/deployproof.test.js). These read
// the jobs' `if:` lines and evaluate them for every outcome, so a wrong condition cannot deploy untested code.
describe('deploy.yml skips the tests only with proof', () => {
  const job = (name) => deploy.split(new RegExp(`^  ${name}:\\n`, 'm'))[1]?.split(/^ {2}(?:#|[a-z][\w-]*:$)/m)[0] ?? '';
  const needs = (name) => job(name).match(/^ {4}needs: ([^#\n]+)/m)[1].replace(/[[\]\s]/g, '').split(',');
  // A GitHub `if:` of the plain kind used here, as a JavaScript function of `needs` and `cancelled`.
  const cond = (name) => {
    const src = job(name).match(/^ {4}if: "(.+)"$/m)[1];
    expect(src.startsWith('!cancelled() && '), `${name} must not rely on the default success()`).toBe(true);
    return new Function('needs', 'cancelled', `return ${src};`);
  };
  const on = (cancelled) => () => cancelled;
  const RESULTS = ['success', 'failure', 'cancelled', 'skipped'];
  const OUT = ['true', 'false', ''];

  it('has a proof job that only reads, and runs the script', () => {
    const body = job('proof');
    expect(body.match(/^ {4}permissions:\n((?: {6}.*\n)+)/m)[1]).toBe('      contents: read\n      checks: read\n');
    expect(deploy.match(/checks: \w+/g)).toEqual(['checks: read']);
    expect(body).toContain('run: node scripts/deploy-proof.mjs');
    expect(body).toMatch(/fetch-depth: 0/);
    expect(body).toContain('passed: ${{ steps.proof.outputs.passed }}');
  });

  it('runs the tests unless proof said exactly true (a failed proof job included)', () => {
    expect(needs('test')).toEqual(['gate', 'proof']);
    const run = cond('test');
    for (const current of OUT) {
      for (const passed of OUT) {
        const n = { gate: { outputs: { current } }, proof: { outputs: { passed } } };
        expect(run(n, on(false)), `current=${current} passed=${passed}`).toBe(current === 'true' && passed !== 'true');
        expect(run(n, on(true))).toBe(false);
      }
    }
  });

  it('builds only when static passed and the tests passed, or were skipped with proof', () => {
    expect(needs('build')).toEqual(['static', 'proof', 'test']);
    const run = cond('build');
    for (const st of RESULTS) {
      for (const te of RESULTS) {
        for (const passed of OUT) {
          const n = { static: { result: st }, test: { result: te }, proof: { outputs: { passed } } };
          const want = st === 'success' && (te === 'success' || (te === 'skipped' && passed === 'true'));
          expect(run(n, on(false)), `static=${st} test=${te} passed=${passed}`).toBe(want);
          expect(run(n, on(true))).toBe(false);
        }
      }
    }
  });

  it('still deploys and smoke checks after a skipped test job, and only after a success', () => {
    for (const result of RESULTS) {
      for (const stale of OUT) {
        expect(cond('deploy')({ build: { result, outputs: { stale } } }, on(false))).toBe(result === 'success' && stale !== 'true');
      }
      expect(cond('smoke')({ deploy: { result } }, on(false))).toBe(result === 'success');
    }
  });
});
