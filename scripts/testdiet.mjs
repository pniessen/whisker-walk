#!/usr/bin/env node
// The test diet's measuring stick (docs/test-diet.md).
//   node scripts/testdiet.mjs --record   run the whole suite with coverage, write test/fixtures/test-diet-baseline.json
//   node scripts/testdiet.mjs --check    the same run, then compare with the baseline: fails if line or branch
//                                        coverage over src/ fell by more than 0.5 points; prints a before/after table.
// Honours VITEST_MAX_WORKERS. A full run takes as long as the full suite (10-35 minutes).
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = resolve(root, 'test/fixtures/test-diet-baseline.json');
const OUT = resolve(root, 'coverage');
const MAX_DROP = 0.5;

const mode = process.argv.includes('--record') ? 'record' : process.argv.includes('--check') ? 'check' : null;
if (!mode) {
  console.error('usage: node scripts/testdiet.mjs --record | --check');
  process.exit(2);
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// --from-existing reads the last run's coverage/ instead of running again (for a run that was finished but not kept).
const fromExisting = process.argv.includes('--from-existing');
const wallOverride = Number((process.argv.find((a) => a.startsWith('--wall=')) || '').slice(7)) || 0;

function measure() {
  mkdirSync(OUT, { recursive: true });
  const jsonFile = resolve(OUT, 'test-results.json');
  const started = Date.now();
  const r = fromExisting ? { status: 0 } : spawnSync(
    'npx',
    ['vitest', 'run', '--coverage', '--testTimeout=120000', '--reporter=default', '--reporter=json', `--outputFile.json=${jsonFile}`],
    { cwd: root, stdio: 'inherit', env: process.env },
  );
  const wallSeconds = wallOverride || Math.round((Date.now() - started) / 1000);
  if (!existsSync(jsonFile)) throw new Error('vitest wrote no JSON report');
  const res = JSON.parse(readFileSync(jsonFile, 'utf8'));
  const cov = JSON.parse(readFileSync(resolve(OUT, 'coverage-summary.json'), 'utf8')).total;
  const files = res.testResults.map((f) => ({
    file: f.name.startsWith(root) ? f.name.slice(root.length + 1) : f.name,
    seconds: round((f.endTime - f.startTime) / 1000, 1),
  }));
  files.sort((a, b) => b.seconds - a.seconds);
  return {
    failedTests: res.numFailedTests,
    failed: false,
    summary: {
      date: new Date().toISOString().slice(0, 10),
      commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim(),
      files: res.testResults.length,
      tests: res.numTotalTests,
      skipped: res.numPendingTests + (res.numTodoTests || 0),
      lineCoverage: cov.lines.pct,
      branchCoverage: cov.branches.pct,
      fnCoverage: cov.functions.pct,
      wallSeconds,
      slowest: files.slice(0, 40),
    },
  };
}

const { failedTests, summary } = measure();
// A test that times out under coverage on a busy machine must not stop the measuring: pass/fail is the
// plain suite's job (CI), this tool measures size, time and coverage. Say so loudly instead.
if (failedTests) console.warn(`testdiet: WARNING ${failedTests} test(s) failed in the coverage run (see the log); numbers are still recorded.`);

if (mode === 'record') {
  writeFileSync(BASELINE, JSON.stringify(summary, null, 2) + '\n');
  console.log(`testdiet: baseline written (${summary.tests} tests, ${summary.files} files, ${summary.wallSeconds}s, ` +
    `lines ${summary.lineCoverage}%, branches ${summary.branchCoverage}%).`);
  process.exit(0);
}

const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
const row = (name, b, a, unit = '') => `| ${name} | ${b}${unit} | ${a}${unit} | ${a - b >= 0 ? '+' : ''}${round(a - b)}${unit} |`;
console.log('\n| | Before (' + base.commit + ') | After | Change |\n|---|---|---|---|');
console.log(row('Test files', base.files, summary.files));
console.log(row('Tests', base.tests, summary.tests));
console.log(row('Full-suite time', base.wallSeconds, summary.wallSeconds, ' s'));
console.log(row('Line coverage', base.lineCoverage, summary.lineCoverage, ' %'));
console.log(row('Branch coverage', base.branchCoverage, summary.branchCoverage, ' %'));
console.log(row('Function coverage', base.fnCoverage, summary.fnCoverage, ' %'));

const bad = [];
if (base.lineCoverage - summary.lineCoverage > MAX_DROP) bad.push('line');
if (base.branchCoverage - summary.branchCoverage > MAX_DROP) bad.push('branch');
if (bad.length) {
  console.error(`\ntestdiet: ${bad.join(' and ')} coverage fell more than ${MAX_DROP} points below the baseline.`);
  process.exit(1);
}
console.log(`\ntestdiet: coverage is within ${MAX_DROP} points of the baseline.`);
