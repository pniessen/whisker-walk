// Leak detection (soak plan 3D): least squares over the samples taken at home after a garbage collection.
//   node scripts/soak/leak.mjs <samples.ndjson> [--marathon] [--places a,b,c]
// Pure functions; test/soakleak.test.js pins them with synthetic series.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MB = 1024 * 1024;
export const DROP_CYCLES = 3; // chunks, shaders and the texture cache are still warming up
export const MIN_CYCLES = 10; // home samples needed before anything is judged
export const MIN_R2 = 0.6;
export const MARATHON_MB = 50;

// metric -> where it lives in a sample, the unit it is judged in, and the slope that counts
export const METRICS = Object.freeze([
  { name: 'js-heap', unit: 'MB/cycle', threshold: 1, get: (s) => bytes(s.heap?.used, MB) },
  { name: 'geometries', unit: '/cycle', threshold: 0.2, get: (s) => info(s, 'geometries') },
  { name: 'textures', unit: '/cycle', threshold: 0.2, get: (s) => info(s, 'textures') },
  { name: 'programs', unit: '/cycle', threshold: 0, get: (s) => info(s, 'programs'), needsAllPlaces: true },
  { name: 'gl-ledger', unit: 'MB/cycle', threshold: 0.5, get: (s) => bytes(s.glLedger?.liveBytes, MB) },
  { name: 'dom-nodes', unit: '/cycle', threshold: 50, get: (s) => num(s.dom?.nodes) },
  { name: 'listeners', unit: '/cycle', threshold: 5, get: (s) => num(s.dom?.listeners) },
  { name: 'process-rss', unit: 'MB/cycle', threshold: 5, get: (s) => bytes(s.rss?.total, MB) },
  { name: 'gpu-process-rss', unit: 'MB/cycle', threshold: 5, get: (s) => bytes(s.rss?.gpu, MB) },
]);

// the seam's info() may be flat or shaped like renderer.info; programs may be a count or a list
function info(s, k) {
  const i = s.seam?.info;
  if (!i) return null;
  const v = i[k] ?? i.memory?.[k];
  return Array.isArray(v) ? v.length : num(v);
}
function num(v) { return typeof v === 'number' && Number.isFinite(v) ? v : null; }
function bytes(v, unit) { return num(v) === null ? null : v / unit; }

// Ordinary least squares y = a + b x. r2 is 0 for a flat line (no variation to explain).
export function linfit(xs, ys) {
  const n = xs.length;
  if (n < 2) return { n, slope: 0, intercept: ys[0] ?? 0, r2: 0 };
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxx = 0; let sxy = 0; let syy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); syy += (ys[i] - my) ** 2; }
  if (sxx === 0) return { n, slope: 0, intercept: my, r2: 0 };
  const slope = sxy / sxx;
  const r2 = syy === 0 ? 0 : (sxy * sxy) / (sxx * syy);
  return { n, slope, intercept: my - slope * mx, r2 };
}

// The samples that count: a full sample taken at home after a collection, one per cycle (the last wins).
export function homeSamples(samples) {
  const byCycle = new Map();
  for (const s of samples) if (s && s.kind === 'home' && s.atHome && s.gc && Number.isFinite(s.cycle)) byCycle.set(s.cycle, s);
  return [...byCycle.values()].sort((a, b) => a.cycle - b.cycle);
}

// opts: { marathon, places (the set the run should visit), drop, minCycles }
export function analyze(samples, opts = {}) {
  const drop = opts.drop ?? DROP_CYCLES;
  const minCycles = opts.minCycles ?? MIN_CYCLES;
  const home = homeSamples(samples);
  const out = { cycles: home.length, used: 0, enough: home.length >= minCycles, findings: [], fits: {}, marathon: null, leak: false };
  if (!out.enough) { out.note = `${home.length} home cycles with a collection, ${minCycles} needed`; return out; }
  const kept = home.filter((s) => s.cycle > drop);
  out.used = kept.length;
  // programs only count once every place of the set was seen
  const want = opts.places?.length ? new Set(opts.places) : null;
  let seen = new Set();
  let allSeenAt = null;
  const everSeen = new Set(home.flatMap((s) => s.placesSeen ?? []));
  const target = want ?? everSeen;
  for (const s of home) {
    for (const p of s.placesSeen ?? []) seen.add(p);
    if (allSeenAt === null && target.size && [...target].every((p) => seen.has(p))) allSeenAt = s.cycle;
  }
  out.allPlacesSeenAt = allSeenAt;
  for (const m of METRICS) {
    let pts = kept.map((s) => ({ x: s.cycle, y: m.get(s) })).filter((p) => p.y !== null);
    if (m.needsAllPlaces) pts = allSeenAt === null ? [] : pts.filter((p) => p.x >= allSeenAt);
    if (pts.length < 3) continue; // not measured (no seam, no GL ledger, not enough after the place set)
    const fit = linfit(pts.map((p) => p.x), pts.map((p) => p.y));
    out.fits[m.name] = { slope: round(fit.slope), r2: round(fit.r2), n: fit.n, threshold: m.threshold, unit: m.unit };
    if (fit.r2 > MIN_R2 && fit.slope > m.threshold) {
      out.findings.push({ metric: m.name, slope: round(fit.slope), r2: round(fit.r2), threshold: m.threshold, unit: m.unit, message: `${m.name} grows ${round(fit.slope)} ${m.unit} (r2 ${round(fit.r2)}, limit ${m.threshold})` });
    }
  }
  if (opts.marathon) {
    const base = home.find((s) => s.cycle === 3) ?? home[Math.min(2, home.length - 1)];
    const end = home[home.length - 1];
    const a = bytes(base.heap?.used, MB); const b = bytes(end.heap?.used, MB);
    if (a !== null && b !== null) {
      out.marathon = { cycle3MB: round(a), endMB: round(b), limitMB: round(a + MARATHON_MB), ok: b < a + MARATHON_MB };
      if (!out.marathon.ok) out.findings.push({ metric: 'js-heap-end', slope: null, r2: null, message: `heap at home after GC is ${round(b)} MB, above the cycle-3 value ${round(a)} MB + ${MARATHON_MB} MB` });
    }
  }
  out.leak = out.findings.length > 0;
  return out;
}

const round = (v) => Math.round(v * 1000) / 1000;

export function readSamples(file) {
  const out = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { out.push(JSON.parse(line)); } catch { /* a torn last line */ }
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--') && a !== args[args.indexOf('--places') + 1]);
  if (!file) { console.error('usage: leak.mjs <samples.ndjson> [--marathon] [--places a,b,c]'); process.exit(1); }
  const pi = args.indexOf('--places');
  const res = analyze(readSamples(file), { marathon: args.includes('--marathon'), places: pi >= 0 ? args[pi + 1].split(',') : undefined });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.leak ? 3 : 0);
}
