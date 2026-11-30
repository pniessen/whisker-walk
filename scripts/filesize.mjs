// File-size ratchet for src/**/*.js and src/**/*.css.
//
//   npm run filesize              fail if a baselined file grew (even by 1 line), or a file
//                                 that is not in the baseline is over 800 lines
//   npm run filesize -- --write   rewrite the baseline from the current tree
//
// Rule: lines = number of "\n" characters in the file. The baseline
// (scripts/filesize-baseline.json) maps file -> lines for every file over MAX_LINES (800).
// A file in the baseline may only shrink; any other file (new or previously small) may not
// pass MAX_LINES. When a baselined file shrinks, run --write and commit the lower number.
// Files that drop to 800 or fewer leave the baseline on --write and are then held at 800.
// See docs/file-splitting.md for how to split the big ones.
//
// File list: `git ls-files` (tracked files only, so untracked scratch and node_modules are never
// counted). If git is unavailable or the root is not a repo (the unit tests use a temp dir),
// it falls back to a directory walk of src/.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const MAX_LINES = 800;
const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT = /\.(js|css)$/;

export function countLines(text) {
  let n = 0;
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) n++;
  return n;
}

/** Failure messages (empty array = pass). `baseline` and `current` map file -> lines. */
export function compare(baseline, current, max = MAX_LINES) {
  const errors = [];
  for (const [file, n] of Object.entries(current)) {
    if (file in baseline) {
      if (n > baseline[file]) errors.push(`${file}: grew ${baseline[file]} -> ${n} lines (baselined files may only shrink)`);
    } else if (n > max) {
      errors.push(`${file}: ${n} lines, over the ${max}-line cap for files not in the baseline`);
    }
  }
  return errors;
}

/** Baselined files that are now smaller (or gone), so the baseline can be lowered. */
export function shrunk(baseline, current) {
  return Object.keys(baseline).filter((f) => !(f in current) || current[f] < baseline[f]);
}

/** The baseline for a tree: only files over `max`, sorted by path. */
export function toBaseline(current, max = MAX_LINES) {
  return Object.fromEntries(Object.entries(current).filter(([, n]) => n > max).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function largest(current, k = 10) {
  return Object.entries(current).sort(([fa, a], [fb, b]) => b - a || (fa < fb ? -1 : 1)).slice(0, k);
}

function walk(dir, rel, out) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(dir, e.name), `${rel}/${e.name}`, out);
    else if (EXT.test(e.name)) out.push(`${rel}/${e.name}`);
  }
  return out;
}

/** Repo-relative paths (forward slashes) of the source files to count. */
export function listFiles(root = defaultRoot) {
  const run = spawnSync('git', ['ls-files', '-z', '--', 'src'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (!run.error && run.status === 0 && run.stdout) {
    return run.stdout.split('\0').filter((f) => f && EXT.test(f) && existsSync(join(root, f))).sort();
  }
  return walk(join(root, 'src'), 'src', []).sort();
}

/** file -> line count for every counted file under root. */
export function scan(root = defaultRoot) {
  const out = {};
  for (const f of listFiles(root)) out[f] = countLines(readFileSync(join(root, f), 'utf8'));
  return out;
}

export function report(current) {
  return largest(current).map(([f, n], i) => `  ${String(i + 1).padStart(2)}. ${String(n).padStart(5)}  ${f}`).join('\n');
}

export function baselinePath(root = defaultRoot) {
  return join(root, 'scripts', 'filesize-baseline.json');
}

/** CLI body, with the root and argv injectable. Returns the exit code. */
export function main(argv = process.argv.slice(2), root = defaultRoot, log = console.log, err = console.error) {
  const current = scan(root);
  const file = baselinePath(root);
  if (argv.includes('--write')) {
    const base = toBaseline(current);
    writeFileSync(file, JSON.stringify(base, null, 1) + '\n');
    log(`filesize baseline written: ${Object.keys(base).length} files over ${MAX_LINES} lines (of ${Object.keys(current).length} counted)`);
    return 0;
  }
  if (!existsSync(file)) { err('no scripts/filesize-baseline.json; run with --write'); return 1; }
  const baseline = JSON.parse(readFileSync(file, 'utf8'));
  log(`filesize: ${Object.keys(current).length} files, ${Object.keys(baseline).length} baselined (cap ${MAX_LINES} for the rest). Largest:\n${report(current)}`);
  const errors = compare(baseline, current);
  if (errors.length) {
    err('filesize ratchet failed:\n  ' + errors.join('\n  ') + '\nSplit the file (docs/file-splitting.md) or move code out of it; do not raise the baseline.');
    return 1;
  }
  const lower = shrunk(baseline, current);
  if (lower.length) log(`${lower.length} baselined file(s) shrank: run with --write to lower the baseline`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rootArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
  process.exit(main(process.argv.slice(2), rootArg || defaultRoot));
}
