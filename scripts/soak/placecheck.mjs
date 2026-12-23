// Proof that the seeded save really opens every place: one short soak run per place in headless Chrome, a few at
// once, then a check of what the run saw. Prints a table; exit 1 if any place failed.
//   node scripts/soak/placecheck.mjs [--places a,b] [--jobs 4] [--minutes 1] [--seed 11] [--chrome path] [--out dir]
// Needs dist/ (npm run build). Software GL boots in about 35 s, so a run is a minute, not 20 s, to leave time to walk.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_PLACES } from './places.mjs';

// beats: the run's heartbeat lines (scripts/soak/bot/beacon.js); run: its run.json. Pure.
export function judgePlace(place, beats, run) {
  const why = [];
  const walk = beats.filter((b) => b.phase === 'walk');
  if (!run) why.push('no run.json');
  else if (run.status === 'crash' || run.status === 'harness') why.push(`${run.status}: ${run.verdict ?? ''}`.trim());
  if (!beats.length) why.push('no heartbeat');
  if (!walk.length) why.push('never reached a walk');
  const wrong = beats.filter((b) => (b.place && b.place !== place) || (b.at?.area && b.at.area !== place));
  if (wrong.length) why.push(`wrong place: ${wrong[0].at?.area ?? wrong[0].place}`);
  const pts = walk.map((b) => b.at).filter((a) => a && Number.isFinite(a.x) && Number.isFinite(a.z));
  const moved = pts.length > 1 ? Math.max(...pts.map((a) => Math.hypot(a.x - pts[0].x, a.z - pts[0].z))) : 0;
  if (walk.length && moved < 0.5) why.push(`did not move (${moved.toFixed(2)})`);
  const errors = Math.max(0, ...beats.map((b) => b.errors || 0));
  if (errors) why.push(`${errors} console errors`);
  const bad = (run?.warnings ?? []).filter((w) => w.kind !== 'external-request');
  if (bad.length) why.push(`${bad.length} warnings: ${[...new Set(bad.map((w) => w.kind))].join(',')}`);
  return { place, ok: why.length === 0, why, steps: run?.steps ?? 0, moved: Math.round(moved * 10) / 10, area: beats.at(-1)?.at?.area ?? beats.at(-1)?.place ?? '?', status: run?.status ?? '?' };
}

export function formatTable(rows) {
  const w = Math.max(5, ...rows.map((r) => r.place.length));
  const head = `${'place'.padEnd(w)}  result  status  steps  moved  area`;
  const lines = rows.map((r) => `${r.place.padEnd(w)}  ${(r.ok ? 'ok' : 'FAIL').padEnd(6)}  ${String(r.status).padEnd(6)}  ${String(r.steps).padStart(5)}  ${String(r.moved).padStart(5)}  ${r.area}${r.ok ? '' : `  ${r.why.join('; ')}`}`);
  return [head, ...lines].join('\n');
}

const readRun = (dir) => {
  const sub = existsSync(dir) ? readdirSync(dir)[0] : null;
  if (!sub) return { beats: [], run: null };
  const base = join(dir, sub);
  const rd = (f) => (existsSync(join(base, f)) ? readFileSync(join(base, f), 'utf8') : '');
  const beats = rd('beats.ndjson').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const j = rd('run.json');
  return { beats, run: j ? JSON.parse(j) : null };
};

function runOne(place, o, children) {
  const dir = join(o.out, place);
  mkdirSync(dir, { recursive: true });
  const args = ['scripts/soak.mjs', '--seed', String(o.seed), '--place', place, '--cat', 'tabby', '--minutes', String(o.minutes), '--out', dir];
  if (o.chrome) args.push('--chrome', o.chrome);
  return new Promise((resolve) => {
    const c = spawn(process.execPath, args, { stdio: 'ignore' });
    children.add(c);
    c.on('close', () => { children.delete(c); const { beats, run } = readRun(dir); resolve(judgePlace(place, beats, run)); });
    c.on('error', () => { children.delete(c); resolve(judgePlace(place, [], null)); });
  });
}

export async function main(argv) {
  const o = { places: ALL_PLACES, jobs: 4, minutes: 1, seed: 11, chrome: null, out: '.measure-tmp/placecheck' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--places') o.places = argv[++i].split(',').filter(Boolean);
    else if (a === '--jobs') o.jobs = Number(argv[++i]);
    else if (a === '--minutes') o.minutes = Number(argv[++i]);
    else if (a === '--seed') o.seed = Number(argv[++i]);
    else if (a === '--chrome') o.chrome = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else throw new Error(`unknown argument ${a}`);
  }
  for (const p of o.places) if (!ALL_PLACES.includes(p)) throw new Error(`unknown place "${p}"`);
  const children = new Set();
  const stop = () => { for (const c of children) c.kill('SIGTERM'); process.exit(130); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  const rows = [];
  const queue = [...o.places];
  await Promise.all(Array.from({ length: Math.min(o.jobs, queue.length) }, async () => {
    while (queue.length) {
      const p = queue.shift();
      const r = await runOne(p, o, children);
      rows.push(r);
      console.error(`${r.ok ? 'ok  ' : 'FAIL'} ${p}${r.ok ? '' : `  ${r.why.join('; ')}`}`);
    }
  }));
  rows.sort((a, b) => o.places.indexOf(a.place) - o.places.indexOf(b.place));
  console.log(formatTable(rows));
  console.log(`${rows.filter((r) => r.ok).length}/${rows.length} places opened, seed ${o.seed}`);
  return rows.every((r) => r.ok) ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => { console.error(e.message); process.exit(2); });
