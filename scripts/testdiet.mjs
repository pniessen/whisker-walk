#!/usr/bin/env node
// The test diet's measuring stick (docs/test-diet.md).
//   node scripts/testdiet.mjs --record   run the whole suite with coverage, write test/fixtures/test-diet-baseline.json
//   node scripts/testdiet.mjs --check    the same run, then compare with the baseline: fails if line or branch
//                                        coverage over src/ fell by more than 0.5 points; prints a before/after table.
// The same check split over machines (.github/workflows/nightly-full.yml), since one runner no longer fits an hour:
//   node scripts/testdiet.mjs --shard=I/N    run part I of N with coverage, keep it in coverage-blobs/
//   node scripts/testdiet.mjs --merge=DIR    put all N parts back together and compare (refuses if a part is missing)
// Honours VITEST_MAX_WORKERS. A full run takes as long as the full suite (10-35 minutes).
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blobName, partsProblem } from './testdiet-parts.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = resolve(root, 'test/fixtures/test-diet-baseline.json');
const OUT = resolve(root, 'coverage');
const MAX_DROP = 0.5;
const BLOBS = 'coverage-blobs';
const flag = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
const part = flag('shard');
const mergeDir = flag('merge');

const mode = process.argv.includes('--record') ? 'record' : process.argv.includes('--check') || mergeDir ? 'check' : part ? 'part' : null;
if (!mode) {
  console.error('usage: node scripts/testdiet.mjs --record | --check | --shard=I/N | --merge=DIR');
  process.exit(2);
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// --from-existing reads the last run's coverage/ instead of running again (for a run that was finished but not kept).
const fromExisting = process.argv.includes('--from-existing');
const wallOverride = Number(flag('wall')) || 0;
const COVERAGE = ['vitest', 'run', '--coverage', '--testTimeout=120000', '--reporter=default'];

// One part: the same run over 1/N of the files. A failing test is only a warning here too (see below), so the one
// thing that fails a part is leaving no report behind.
if (mode === 'part') {
  const blob = resolve(root, BLOBS, blobName(part));
  const r = spawnSync('npx', [...COVERAGE, `--shard=${part}`, '--reporter=blob', `--outputFile.blob=${blob}`], { cwd: root, stdio: 'inherit', env: process.env });
  if (!existsSync(blob)) throw new Error('vitest wrote no blob report');
  if (r.status) console.warn(`testdiet: WARNING the coverage run of part ${part} reported failures (see the log); its report is kept.`);
  process.exit(0);
}

if (mergeDir) {
  const problem = partsProblem(readdirSync(resolve(root, mergeDir)));
  if (problem) throw new Error(`testdiet: ${problem}`);
}

function measure() {
  mkdirSync(OUT, { recursive: true });
  const jsonFile = resolve(OUT, 'test-results.json');
  const started = Date.now();
  const args = mergeDir ? ['vitest', 'run', `--merge-reports=${mergeDir}`, '--coverage', '--reporter=dot'] : COVERAGE;
  if (!fromExisting) spawnSync('npx', [...args, '--reporter=json', `--outputFile.json=${jsonFile}`], { cwd: root, stdio: 'inherit', env: process.env });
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
if (!mergeDir) console.log(row('Full-suite time', base.wallSeconds, summary.wallSeconds, ' s')); // merged parts ran side by side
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
