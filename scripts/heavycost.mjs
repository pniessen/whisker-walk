// The cost table in test/heavy.js, rebuilt.
//
// From CI's own logs (the usual way, docs/ci-timing.md): the median per file
// over the last ten green ci.yml runs, or over the runs or saved logs you name.
//   node scripts/heavycost.mjs --ci [run-id or log file ...] [--write]
// It prints the predicted shard sums, old table against new; --write puts the
// new rows into test/heavy.js. It never moves a file into or out of HEAVY_COST,
// so `npm run test:quick` skips the same files before and after: it says which
// rows look as if they belong in the other table.
//
// From a `vitest --reporter=json` report, rows for every file over 20 s (or
// over the optional second argument), longest first:
//   npx vitest run --reporter=json --outputFile=vt.json
//   node scripts/heavycost.mjs vt.json [minSeconds]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HEAVY_COST, MID_COST, LIGHT_COST, dealShards } from '../test/heavy.js';

export function heavyRows(report, minSeconds = 20) {
  return (report.testResults || [])
    .map((r) => {
      const ms = (r.endTime ?? 0) - (r.startTime ?? 0);
      return [String(r.name).split(/[\\/]/).pop(), Math.round(ms / 1000)];
    })
    .filter(([, s]) => s > minSeconds)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

export const formatRows = (rows) => rows.map(([f, s]) => `  ['${f}', ${s}],`).join('\n');

// The unit of the table: test/heavy.test.js pins this file at this cost.
const UNIT_FILE = 'gorge.test.js';
const UNIT_COST = 31;
// A file under this many units has no row: it counts as LIGHT_COST.
const MID_FLOOR = 4;
// Over this many seconds-units a file is as slow as the HEAVY_COST ones.
const HEAVY_FLOOR = 15;

const base = (path) => path.split('/').pop() ?? path;

// path -> milliseconds, from one run's log. A line vitest prints without a time
// took no time worth counting.
export function parseCiLog(text) {
  const times = new Map();
  // eslint-disable-next-line no-control-regex
  const plain = text.replace(/\u001b\[[0-9;]*m/g, '');
  const line = /[✓❯×↓] +(?:\|[^|]*\| +)?([^\s>]+\.test\.js) \(\d+ tests?[^)]*\)(?: +(\d+)ms)?/g;
  for (const [, path, ms] of plain.matchAll(line)) times.set(path, Number(ms ?? 0));
  return times;
}

const median = (values) => {
  const s = [...values].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

// path -> median seconds over the runs the file appears in.
export function medianSeconds(runs) {
  const all = new Map();
  for (const run of runs) {
    for (const [path, ms] of run) all.set(path, [...(all.get(path) ?? []), ms / 1000]);
  }
  return new Map([...all].map(([path, secs]) => [path, median(secs)]));
}

// The new HEAVY_COST and MID_COST rows. `exists` says whether a listed file is
// still in the repo: a row is dropped only when its file is gone, and keeps its
// old figure when no log mentions it.
export function buildTables(seconds, heavy, mid, exists = () => true) {
  const measured = new Map();
  for (const [path, s] of seconds) measured.set(base(path), Math.max(s, measured.get(base(path)) ?? 0));
  const unit = measured.get(UNIT_FILE);
  if (!unit) throw new Error(`no time for ${UNIT_FILE} in these logs, so there is no unit`);
  const cost = (file) => Math.round((/** @type {number} */ (measured.get(file)) * UNIT_COST) / unit);
  const longestFirst = (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1);
  const redo = ([file, old]) => [file, measured.has(file) ? cost(file) : old];
  const newHeavy = heavy.filter(([f]) => exists(f)).map(redo).sort(longestFirst);
  const kept = new Set(newHeavy.map(([f]) => f));
  const oldMid = new Map(mid);
  const names = new Set([...oldMid.keys(), ...measured.keys()]);
  const newMid = [...names]
    .filter((f) => !kept.has(f) && exists(f))
    .map((f) => redo([f, oldMid.get(f) ?? 0]))
    .filter(([, c]) => c >= MID_FLOOR)
    .sort(longestFirst);
  return { heavy: newHeavy, mid: newMid };
}

// Predicted seconds of test time on each shard, if `rows` deals `seconds`.
export function shardSums(seconds, rows, count = 8) {
  const costs = new Map(rows);
  const paths = [...seconds.keys()];
  return dealShards(paths, count, (p) => costs.get(base(p)) ?? LIGHT_COST).map((shard) =>
    Math.round(shard.reduce((sum, i) => sum + /** @type {number} */ (seconds.get(paths[i])), 0)),
  );
}

export function replaceTable(source, name, rows) {
  const table = new RegExp(`(export const ${name} = \\[\\n)[\\s\\S]*?(\\n\\];)`);
  if (!table.test(source)) throw new Error(`no ${name} table`);
  return source.replace(table, (_, head, tail) => `${head}${formatRows(rows)}${tail}`);
}

const gh = (args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });

const lastGreenRuns = () =>
  JSON.parse(gh(['run', 'list', '--workflow', 'ci.yml', '--status', 'success', '--limit', '10', '--json', 'databaseId'])).map(
    (r) => String(r.databaseId),
  );

function fromCi(args) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const write = args.includes('--write');
  let sources = args.filter((a) => a !== '--write');
  if (!sources.length) sources = lastGreenRuns();
  const runs = sources.map((s) => parseCiLog(existsSync(s) ? readFileSync(s, 'utf8') : gh(['run', 'view', s, '--log'])));
  runs.forEach((run, i) => console.log(`${sources[i]}: ${run.size} files`));

  // Only files that are in this checkout: a log from a branch may name others.
  const seconds = new Map([...medianSeconds(runs)].filter(([path]) => existsSync(`${root}${path}`)));
  const names = new Set([...seconds.keys()].map(base));
  const exists = (file) => names.has(file) || existsSync(`${root}test/${file}`);
  const next = buildTables(seconds, HEAVY_COST, MID_COST, exists);

  console.log('\npredicted seconds of test time per shard');
  for (const [label, rows] of [['old', [...HEAVY_COST, ...MID_COST]], ['new', [...next.heavy, ...next.mid]]]) {
    const sums = shardSums(seconds, rows);
    console.log(`${label}: ${sums.join(' ')}  (max ${Math.max(...sums)}, spread ${Math.max(...sums) - Math.min(...sums)})`);
  }
  const slowMid = next.mid.filter(([, c]) => c > HEAVY_FLOOR);
  const fastHeavy = next.heavy.filter(([, c]) => c <= HEAVY_FLOOR);
  console.log(`\nIn MID_COST but over ${HEAVY_FLOOR} (moving them up would take them out of test:quick):`);
  console.log(formatRows(slowMid) || '  none');
  console.log(`In HEAVY_COST but not over ${HEAVY_FLOOR} (moving them down would put them into test:quick):`);
  console.log(formatRows(fastHeavy) || '  none');

  if (!write) return;
  const target = `${root}test/heavy.js`;
  const source = replaceTable(readFileSync(target, 'utf8'), 'HEAVY_COST', next.heavy);
  writeFileSync(target, replaceTable(source, 'MID_COST', next.mid));
  console.log('\nwrote test/heavy.js');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [first, ...rest] = process.argv.slice(2);
  if (!first) {
    console.error('usage: node scripts/heavycost.mjs --ci [run-id|log ...] [--write]  |  <vitest-json-report> [minSeconds]');
    process.exit(1);
  }
  if (first === '--ci') fromCi(rest);
  else console.log(formatRows(heavyRows(JSON.parse(readFileSync(first, 'utf8')), Number(rest[0] ?? 20))));
}
