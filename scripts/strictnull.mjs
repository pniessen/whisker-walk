// Strict-null guard for the modules that already pass `strictNullChecks`.
//
//   npm run strictnull   fail if any file listed in scripts/strictnull-files.json has an error
//                        when the whole tree is checked with strictNullChecks on
//
// The repo as a whole is not strict-null clean (docs/strictness-plan.md), so this is a
// per-file list, not a baseline: a listed file must stay at zero. Add a file to the list in
// the commit that makes it clean; never remove one to get green.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const LIST = join(root, 'scripts', 'strictnull-files.json');
const TMP = join(root, 'jsconfig.strictnull.tmp.json');

export function errorsByFile(output) {
  const counts = {};
  for (const line of output.split('\n')) {
    const m = /^(.+?)\(\d+,\d+\): error TS\d+:/.exec(line);
    if (m) counts[m[1]] = (counts[m[1]] || 0) + 1;
  }
  return counts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = JSON.parse(readFileSync(LIST, 'utf8'));
  const base = JSON.parse(readFileSync(join(root, 'jsconfig.json'), 'utf8'));
  base.compilerOptions.strictNullChecks = true;
  writeFileSync(TMP, JSON.stringify(base));
  let run;
  try {
    run = spawnSync(process.execPath, [tsc, '-p', TMP, '--pretty', 'false'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  } finally {
    rmSync(TMP, { force: true });
  }
  const out = (run.stdout || '') + (run.stderr || '');
  const now = errorsByFile(out);
  if (!Object.keys(now).length && run.status) { console.error(out); process.exit(run.status); }
  const bad = files.filter((f) => now[f]);
  console.log(`strictnull: ${files.length} file(s) listed, ${bad.length} with errors`);
  if (bad.length) {
    for (const f of bad) console.error(`  ${f}: ${now[f]} error(s)`);
    console.error('strictnull: a file that was null-safe is not any more. Fix it (see `npx tsc -p jsconfig.json --strictNullChecks`); do not remove it from the list.');
    process.exit(1);
  }
}
