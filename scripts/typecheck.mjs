// Type-check ratchet for the plain-JS source (jsconfig.json: checkJs, not strict).
//
//   npm run typecheck           fail if any file has MORE errors than its baseline
//                               (a file missing from the baseline counts as 0)
//   npm run typecheck -- --write  record today's counts as the new baseline
//   npm run typecheck:nia       the same ratchet for noImplicitAny (--project jsconfig.noimplicitany.json
//                               --baseline scripts/typecheck-nia-baseline.json); see docs/strictness-plan.md section 9
//
// The baseline (scripts/typecheck-baseline.json) maps file -> error count and
// lists only files that still have errors. Clean files are absent, so they
// cannot get worse. Fix errors, run with --write, and commit the lower numbers.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argOf = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 && process.argv[i + 1] ? join(root, process.argv[i + 1]) : dflt; };
const BASELINE = argOf('--baseline', join(root, 'scripts', 'typecheck-baseline.json'));
const PROJECT = argOf('--project', join(root, 'jsconfig.json'));
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');

export function countErrors(output) {
  const counts = {};
  for (const line of output.split('\n')) {
    const m = /^(.+?)\(\d+,\d+\): error TS\d+:/.exec(line);
    if (m) counts[m[1]] = (counts[m[1]] || 0) + 1;
  }
  return counts;
}

export function compare(now, baseline) {
  const worse = [];
  let better = 0;
  for (const [file, n] of Object.entries(now)) {
    const was = baseline[file] || 0;
    if (n > was) worse.push({ file, was, n });
  }
  for (const [file, was] of Object.entries(baseline)) if ((now[file] || 0) < was) better++;
  return { worse, better };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const run = spawnSync(process.execPath, [tsc, '-p', PROJECT, '--pretty', 'false'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = (run.stdout || '') + (run.stderr || '');
  const now = countErrors(out);
  const total = Object.values(now).reduce((a, b) => a + b, 0);
  if (!total && run.status) { console.error(out); process.exit(run.status); }
  if (process.argv.includes('--write')) {
    const sorted = Object.fromEntries(Object.entries(now).sort(([a], [b]) => (a < b ? -1 : 1)));
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 1) + '\n');
    console.log(`baseline written: ${total} errors in ${Object.keys(now).length} files`);
    process.exit(0);
  }
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
  const { worse, better } = compare(now, baseline);
  console.log(`typecheck: ${total} errors in ${Object.keys(now).length} files (baseline ${Object.values(baseline).reduce((a, b) => a + b, 0)})`);
  if (better) console.log(`${better} file(s) improved: run \`npm run typecheck -- --write\` and commit the lower baseline.`);
  if (worse.length) {
    for (const w of worse) console.error(`  ${w.file}: ${w.was} -> ${w.n}`);
    console.error('typecheck: new type errors. Fix them (see `npx tsc -p jsconfig.json`), do not raise the baseline.');
    process.exit(1);
  }
}
