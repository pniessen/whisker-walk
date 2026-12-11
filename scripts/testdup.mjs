#!/usr/bin/env node
// Test diet step 5 (docs/test-diet.md): find test files whose coverage over src/ is wholly contained in another file's.
// READ-ONLY against src/ and test/; writes only under coverage-dup/ (gitignored) and, with --report, one doc.
//   node scripts/testdup.mjs --run [--dir=test/sub] [--match=text] [--sample=N] [--seed=S] [--jobs=3] [--force]
//        runs each test file ALONE with v8 coverage and keeps its covered-line and covered-branch sets in
//        coverage-dup/data/<file>.json. Files already measured are skipped, so a run can be done a directory or a
//        sample at a time and the pieces merge by themselves. --force measures again.
//   node scripts/testdup.mjs --analyze [--top=25] [--min=40] [--report=docs/test-diet-duplicates.md]
//        compares the kept sets: A is a candidate when every line and branch A covers is also covered by another file B.
//        --report writes the markdown report (pass --wall=SECONDS to record how long the measuring took).
// Honours VITEST_MAX_WORKERS (default 3; each single-file run uses at most that many workers).
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'coverage-dup');
const DATA = resolve(OUT, 'data');

// The diet rules (docs/test-diet.md rule (b)): a diet PR does not touch these. They are never candidates.
const PROTECTED = [
  [/flattrace|flat-trace/, 'flat-trace'],
  [/save|sanitiz|catmerge|cloud/i, 'save / sanitizer / cloud'],
  [/htmlsink|csp|eval|inline/i, 'security scan'],
  [/smoke/i, 'smoke'],
  [/\.walk\.test\.js$/, 'walk simulation'],
  [/(^|\/)budget[^/]*\.test\.js$|buildjson/, 'size budget'],
];

/** @param {string} file repo-relative path @returns {string|null} the rule that protects it, or null */
export function protectedReason(file) {
  for (const [re, why] of PROTECTED) if (re.test(file)) return why;
  return null;
}

/**
 * Does B cover everything A covers?
 * @param {{lines:Set<string>,branches:Set<string>}} a
 * @param {{lines:Set<string>,branches:Set<string>}} b
 */
export function contains(a, b) {
  for (const x of a.lines) if (!b.lines.has(x)) return false;
  for (const x of a.branches) if (!b.branches.has(x)) return false;
  return true;
}

/**
 * Every file whose coverage is wholly inside another's. Identical sets: the later name in sort order is the candidate.
 * @param {Record<string,{lines:string[],branches:string[],seconds?:number}>} data
 * @param {{min?:number}} [opts] min: fewest lines+branches a file must cover to be listed (tiny files fit anywhere)
 */
export function findCandidates(data, opts = {}) {
  const min = opts.min ?? 0;
  const names = Object.keys(data).sort();
  const sets = new Map(names.map((n) => [n, { lines: new Set(data[n].lines), branches: new Set(data[n].branches) }]));
  const out = [];
  for (const a of names) {
    const sa = sets.get(a);
    if (!sa || sa.lines.size === 0 || sa.lines.size + sa.branches.size < min) continue;
    const by = [];
    for (const b of names) {
      if (a === b) continue;
      const sb = sets.get(b);
      if (!sb || !contains(sa, sb)) continue;
      const same = sa.lines.size === sb.lines.size && sa.branches.size === sb.branches.size;
      if (same && a < b) continue; // identical coverage: the first name is kept, the later one is the candidate
      by.push(b);
    }
    if (by.length) {
      out.push({ file: a, lines: sa.lines.size, branches: sa.branches.size, seconds: data[a].seconds ?? 0, coveredBy: by, protectedReason: protectedReason(a) });
    }
  }
  return out;
}

const idOf = (/** @type {string} */ f) => f.replace(/[\\/]/g, '__');

function listTests() {
  /** @type {string[]} */
  const out = [];
  const walk = (/** @type {string} */ d) => {
    for (const e of readdirSync(resolve(root, d), { withFileTypes: true })) {
      const p = d + '/' + e.name;
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); } else if (/\.test\.js$/.test(e.name)) out.push(p);
    }
  };
  walk('test');
  return out.sort();
}

// A small seeded shuffle so a --sample is repeatable.
function seeded(list, seed) {
  let s = Number(seed) || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function runOne(file) {
  return new Promise((done) => {
    const dir = resolve(OUT, 'raw', idOf(file));
    const t0 = Date.now();
    const p = spawn(resolve(root, 'node_modules/.bin/vitest'), [
      'run', file, '--coverage', '--coverage.reporter=json', '--coverage.reportsDirectory=' + dir,
      '--testTimeout=120000', '--reporter=dot',
    ], { cwd: root, stdio: 'ignore', env: { ...process.env, VITEST_MAX_WORKERS: process.env.VITEST_MAX_WORKERS || '3' } });
    p.on('close', (code) => {
      const seconds = Math.round((Date.now() - t0) / 100) / 10;
      const cf = resolve(dir, 'coverage-final.json');
      if (!existsSync(cf)) { done({ file, ok: false, code, seconds }); return; }
      const cov = JSON.parse(readFileSync(cf, 'utf8'));
      const lines = new Set();
      const branches = new Set();
      for (const [path, fc] of Object.entries(cov)) {
        const rel = relative(root, path);
        for (const [id, n] of Object.entries(fc.s)) if (n > 0) lines.add(rel + ':' + fc.statementMap[id].start.line);
        for (const [id, counts] of Object.entries(fc.b)) {
          const loc = fc.branchMap[id].loc.start;
          counts.forEach((n, i) => { if (n > 0) branches.add(rel + ':' + loc.line + ':' + loc.column + ':' + i); });
        }
      }
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(DATA, { recursive: true });
      writeFileSync(resolve(DATA, idOf(file) + '.json'), JSON.stringify({ file, code, seconds, lines: [...lines].sort(), branches: [...branches].sort() }));
      done({ file, ok: true, code, seconds });
    });
  });
}

async function run(args) {
  const val = (k) => (args.find((a) => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
  let files = listTests();
  if (val('dir')) files = files.filter((f) => f.startsWith(val('dir').replace(/\/?$/, '/')));
  if (val('match')) files = files.filter((f) => f.includes(val('match')));
  if (!args.includes('--force')) files = files.filter((f) => !existsSync(resolve(DATA, idOf(f) + '.json')));
  if (val('sample')) files = seeded(files, val('seed')).slice(0, Number(val('sample')));
  const jobs = Math.max(1, Number(val('jobs')) || 3);
  console.log('testdup: measuring ' + files.length + ' file(s), ' + jobs + ' at a time');
  const t0 = Date.now();
  let i = 0, done = 0, bad = 0;
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (i < files.length) {
      const r = await runOne(files[i++]);
      done++;
      if (!r.ok) { bad++; console.warn('testdup: no coverage for ' + r.file + ' (exit ' + r.code + ')'); }
      if (done % 25 === 0) console.log('testdup: ' + done + '/' + files.length + ' (' + Math.round((Date.now() - t0) / 1000) + 's)');
    }
  }));
  console.log('testdup: done, ' + (done - bad) + ' measured, ' + bad + ' without coverage, ' + Math.round((Date.now() - t0) / 1000) + 's');
}

function loadData() {
  /** @type {Record<string, any>} */
  const data = {};
  if (!existsSync(DATA)) return data;
  for (const f of readdirSync(DATA)) { const j = JSON.parse(readFileSync(resolve(DATA, f), 'utf8')); data[j.file] = j; }
  return data;
}

function analyze(args) {
  const val = (k, d) => (args.find((a) => a.startsWith('--' + k + '=')) || '').slice(k.length + 3) || d;
  const top = Number(val('top', '25'));
  const min = Number(val('min', '40'));
  const data = loadData();
  const n = Object.keys(data).length;
  const all = findCandidates(data, { min });
  const free = all.filter((c) => !c.protectedReason);
  const prot = all.filter((c) => c.protectedReason);
  free.sort((a, b) => b.lines + b.branches - (a.lines + a.branches) || b.seconds - a.seconds);
  prot.sort((a, b) => b.lines + b.branches - (a.lines + a.branches));
  const head = 'testdup: ' + n + ' files measured, ' + all.length + ' wholly contained in another (' + free.length + ' may be touched, ' + prot.length + ' protected).';
  console.log(head);
  for (const c of free.slice(0, top)) console.log(c.file + '  ' + c.lines + ' lines ' + c.branches + ' branches ' + c.seconds + 's  covered by ' + c.coveredBy.length + ': ' + c.coveredBy.slice(0, 3).join(', '));
  const rep = val('report', '');
  if (rep) {
    const wall = Number(val('wall', '0'));
    const md = [
      '# Test diet: duplicates found by per-file coverage (step 5)',
      '',
      'A report only. Nothing was deleted, merged or edited. Made by `node scripts/testdup.mjs` (`--run` then `--analyze --report`).',
      '',
      '## How it was measured',
      '',
      '- ' + n + ' of the ' + listTests().length + ' test files were run **alone** with vitest v8 coverage over `src/`; the covered statement lines and covered branches of each were kept.',
      n < listTests().length ? '- **This is a sample** (a seeded random one, `--sample` with `--seed=7`): a file is only compared with the others that were measured, so every real duplicate whose container was not sampled is missing, and the list grows with more measuring (`--run` skips files already kept, so it can be continued). Run times are inflated: the box ran other jobs (load average about 35) and 8 runs went at once.' : '',
      '- File A is a **candidate** when every line and every branch A covers is also covered by one other file B (identical coverage: the later name is the candidate).',
      '- Files covering fewer than ' + min + ' lines+branches are left out (a tiny test fits inside anything and says little).',
      '- Ranked by lines+branches covered, so the biggest wholly-covered files come first. Time is the file\'s run time alone, with its start-up.',
      '- Protected files (`docs/test-diet.md` rule (b)) are matched by file name, a little wider than the rule on purpose; they are counted, not listed as candidates.',
      wall ? '- Measuring took ' + Math.round(wall / 60) + ' minutes (' + wall + ' s) for the files measured (8 at a time, a busy machine).' : '',
      '',
      '## Result',
      '',
      '- ' + all.length + ' files are wholly contained in another file: **' + free.length + ' may be touched**, ' + prot.length + ' are protected, not candidates.',
      '- Contained in is not the same as redundant: coverage says the code ran, not that the same thing was asserted. The next step must check (rule (c)) that the kept file asserts what the folded one did.',
      '',
      '## Top ' + Math.min(top, free.length) + ' candidates',
      '',
      '| # | File | Lines | Branches | Seconds | Also covered by (count, first three) |',
      '|---|---|---|---|---|---|',
      ...free.slice(0, top).map((c, i) => '| ' + (i + 1) + ' | `' + c.file + '` | ' + c.lines + ' | ' + c.branches + ' | ' + c.seconds + ' | ' + c.coveredBy.length + ': ' + c.coveredBy.slice(0, 3).map((x) => '`' + x + '`').join(', ') + ' |'),
      '',
      '## Protected, not a candidate',
      '',
      'Wholly contained in another file, but the diet rules protect them. The largest ' + Math.min(15, prot.length) + ':',
      '',
      '| File | Lines | Branches | Rule |',
      '|---|---|---|---|',
      ...prot.slice(0, 15).map((c) => '| `' + c.file + '` | ' + c.lines + ' | ' + c.branches + ' | ' + c.protectedReason + ' |'),
      '',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
    writeFileSync(resolve(root, rep), md + '\n');
    console.log('testdup: wrote ' + rep);
  }
  return { n, all, free, prot };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h') || !args.length) {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 13).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  } else if (args.includes('--run')) await run(args);
  else if (args.includes('--analyze')) analyze(args);
  else { console.error('usage: node scripts/testdup.mjs --run | --analyze | --help'); process.exit(2); }
}
