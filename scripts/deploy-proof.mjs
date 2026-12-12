#!/usr/bin/env node
// Used by the `proof` job of .github/workflows/deploy.yml (owner 2026-12-10): may the deploy skip the test job?
// Only when this exact tree is already proven to have passed on the pull request:
//   1. a push to main, and the checkout is the pushed commit;
//   2. that commit is a merge commit with two parents;
//   3. HEAD^1 (main before the merge) is an ancestor of HEAD^2 (the pull request head contained main);
//   4. HEAD and HEAD^2 have the same tree;
//   5. static, test (1) to test (8) and build all concluded success on HEAD^2.
// It FAILS CLOSED: anything else, and any error, answers "no" and the tests run as before. It always exits 0 and
// writes `passed=true|false` to $GITHUB_OUTPUT. Built-ins only (no npm ci); reads the checks with `gh api`.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SHARDS = 8;
export const REQUIRED_CHECKS = ['static', ...Array.from({ length: SHARDS }, (_, i) => `test (${i + 1})`), 'build'];

const SHA = /^[0-9a-f]{40}$/;
const no = (why) => ({ passed: false, why });

// Why the answer of the check-runs API is not proof, or null when every required check succeeded. Only GitHub
// Actions' own check runs count. Every run of a required name must be a success, so one green rerun beside a red,
// skipped or unfinished run of the same name is not enough.
export function checksProblem(answer) {
  const runs = answer?.check_runs;
  if (!Array.isArray(runs) || !Number.isInteger(answer.total_count)) return "couldn't read the checks";
  if (answer.total_count !== runs.length) return 'not every check was listed';
  for (const name of REQUIRED_CHECKS) {
    const mine = runs.filter((r) => r?.name === name && r?.app?.slug === 'github-actions');
    if (mine.length === 0) return `check "${name}" is missing`;
    const bad = mine.find((r) => r.status !== 'completed' || r.conclusion !== 'success');
    if (bad) return `check "${name}" is ${bad.status === 'completed' ? bad.conclusion : bad.status}`;
  }
  return null;
}

// `run(cmd, args)` returns stdout and throws on a non-zero exit.
export function decide(env, run) {
  try {
    if (env.GITHUB_EVENT_NAME !== 'push') return no('not a push (a manual run always tests)');
    if (env.GITHUB_REF !== 'refs/heads/main') return no('not main');
    const repo = env.GITHUB_REPOSITORY;
    if (!repo || !SHA.test(env.GITHUB_SHA ?? '')) return no('no repository or commit to check');

    const git = (...args) => run('git', args).trim();
    const [head, ...parents] = git('rev-list', '--parents', '-n', '1', 'HEAD').split(/\s+/);
    if (head !== env.GITHUB_SHA) return no('the checkout is not the pushed commit');
    if (parents.length !== 2 || !parents.every((p) => SHA.test(p))) return no('not a merge commit of two parents');
    const [base, pr] = parents;
    try {
      git('merge-base', '--is-ancestor', base, pr);
    } catch {
      return no('the pull request head did not contain main');
    }
    const tree = git('rev-parse', 'HEAD^{tree}');
    if (!SHA.test(tree) || tree !== git('rev-parse', `${pr}^{tree}`)) return no('the merged tree differs from the pull request head');

    const answer = JSON.parse(run('gh', ['api', `repos/${repo}/commits/${pr}/check-runs?per_page=100`]));
    const problem = checksProblem(answer);
    if (problem) return no(`${problem} on ${pr}`);
    return { passed: true, why: `every check passed on ${pr}, which has this exact tree` };
  } catch (e) {
    return no(`error: ${String(e?.message ?? e).split('\n')[0]}`);
  }
}

function main() {
  const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', timeout: 60_000, maxBuffer: 16 * 1024 * 1024 });
  const { passed, why } = decide(process.env, run);
  console.log(`${passed ? 'Skipping the tests' : 'Running the tests'}: ${why}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `passed=${passed}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
