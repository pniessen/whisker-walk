// Prettier gate for changed files only: the repo is not reformatted wholesale, so this checks (or with --write fixes)
// just the files a change touches. Usage: node scripts/format-changed.mjs [--write] [--base <ref>]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const FORMATTABLE = /\.(js|mjs|json|css|md|yml)$/;

// Pure: keep only formattable extensions that `isIgnored` does not exclude; de-duplicated, order preserved.
export function filterFormattable(files, isIgnored = () => false) {
  const seen = new Set();
  const out = [];
  for (const raw of files) {
    const f = String(raw).trim().replace(/\\/g, '/');
    if (!f || seen.has(f) || !FORMATTABLE.test(f) || isIgnored(f)) continue;
    seen.add(f);
    out.push(f);
  }
  return out;
}

export function parseArgs(argv) {
  const opts = { write: false, base: 'origin/main' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--write') opts.write = true;
    else if (argv[i] === '--base') opts.base = argv[++i];
    else if (argv[i].startsWith('--base=')) opts.base = argv[i].slice(7);
  }
  return opts;
}

const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const lines = (s) => s.split('\n').filter(Boolean);

function refExists(ref) {
  try {
    git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

function changedFiles(base) {
  let ref = base;
  if (!ref || !refExists(ref)) {
    console.error(`format-changed: base ref '${base}' not found, falling back to HEAD~1`);
    ref = 'HEAD~1';
  }
  let from = ref;
  try {
    from = git(['merge-base', ref, 'HEAD']).trim() || ref;
  } catch {
    /* shallow or unrelated history: diff against the ref itself */
  }
  const tracked = lines(git(['diff', '--name-only', '--diff-filter=ACMR', from]));
  const untracked = lines(git(['ls-files', '--others', '--exclude-standard']));
  return [...tracked, ...untracked];
}

async function main() {
  const { write, base } = parseArgs(process.argv.slice(2));
  const root = git(['rev-parse', '--show-toplevel']).trim();
  process.chdir(root);
  const prettierNs = await import(createRequire(path.join(root, 'package.json')).resolve('prettier'));
  const prettier = prettierNs.default ?? prettierNs;
  const ignorePath = path.join(root, '.prettierignore');
  const ignored = new Set();
  const candidates = filterFormattable(changedFiles(base)).filter((f) => existsSync(f));
  for (const f of candidates) {
    const info = await prettier.getFileInfo(f, { ignorePath, resolveConfig: false });
    if (info.ignored) ignored.add(f);
  }
  const files = filterFormattable(candidates, (f) => ignored.has(f));
  if (!files.length) {
    console.log('format-changed: no changed files to check');
    return 0;
  }
  const bin = path.join(path.dirname(createRequire(path.join(root, 'package.json')).resolve('prettier/package.json')), 'bin', 'prettier.cjs');
  const r = spawnSync(process.execPath, [bin, write ? '--write' : '--list-different', '--ignore-unknown', ...files], { encoding: 'utf8' });
  if (r.error) throw r.error;
  if (write) {
    process.stdout.write(r.stdout);
    return r.status ?? 1;
  }
  const bad = lines(r.stdout);
  if (r.status === 0 && !bad.length) {
    console.log(`format-changed: ${files.length} changed file(s) formatted`);
    return 0;
  }
  console.error('format-changed: these files are not Prettier-formatted (run `npm run format`):');
  for (const f of bad) console.error(`  ${f}`);
  if (r.stderr) console.error(r.stderr);
  return 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().then(
    (code) => process.exit(code),
    (e) => {
      console.error(e);
      process.exit(2);
    },
  );
}
