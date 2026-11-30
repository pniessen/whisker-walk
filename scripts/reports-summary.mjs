// Summarises a JSON export of the crash_reports and/or perf_reports tables (P3-13, the read side).
//
//   node scripts/reports-summary.mjs --crashes crashes.json --perf perf.json [--threshold 20] [--top 10]
//
// Each file is an array of rows, the shape the Supabase SQL editor's "Export JSON" gives for
// `select * from public.crash_reports` / `select * from public.perf_reports` (columns as in
// supabase/migrations/0007 and 0008). Reads files only: it never connects to anything.
//
// PRIVACY RULE (docs/PRIVACY.md, and the project's stance in scripts/privacy-scan.mjs: report where, never the string):
// this script never prints a raw row, a user agent, a device model id, a per-install token, a crumb, or any free text
// beyond the NORMALISED crash signature (numbers, hex, ids, urls and quoted text replaced by placeholders, cut to
// 100 characters). Build, place and tier are printed only after being reduced to a short [a-z0-9._+ -] word.
// Device model ids and tokens are not read at all. Do not add a field to the output without checking that rule.
//
// THRESHOLD: a place is flagged when the p90 (across reports) of the reported p95 frame time exceeds 20 ms.
// 20 ms is ADAPT.slowMs in src/render/adaptive.js ("above the target phone's worst frame"), the point where the game's
// own governor steps the picture quality down (documented in docs/VISUAL-PASS.md, "20 ms, more than half the frames,
// over 4 s"). docs/headroom.md is a size (gzip kB) budget, not a frame-time one, so it was not used. A "slow frame"
// in the perf log is over 40 ms (SLOW_MS in src/perflogcore.js). The perf table has p95_ms and median_ms per row but no
// p90 column, so "p90" here is a percentile over rows.
import { readFileSync } from 'node:fs';

export const DEFAULT_THRESHOLD_MS = 20;
export const MIN_ROWS_FOR_FLAG = 3;
export const SIGNATURE_MAX = 100;

/** Linear-interpolated percentile (p in 0..1) of a list of numbers; null for an empty list. */
export function percentile(values, p) {
  const xs = (Array.isArray(values) ? values : []).filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!xs.length) return null;
  const q = Math.min(1, Math.max(0, Number(p) || 0));
  const pos = (xs.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return xs[lo] + (xs[hi] - xs[lo]) * (pos - lo);
}

/** A crash message reduced so near-duplicates match: urls, quoted text, uuids, hex and numbers become placeholders. */
export function normaliseMessage(text) {
  let s = typeof text === 'string' ? text : '';
  s = s
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S*/gi, '<url>')
    .replace(/(['"`])(?:(?!\1).)*\1/g, "'…'")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<id>')
    .replace(/\b0x[0-9a-f]+\b/gi, '<hex>')
    .replace(/\b(?=[0-9a-f]*[0-9])(?=[0-9a-f]*[a-f])[0-9a-f]{6,}\b/gi, '<hex>')
    .replace(/\d+(?:\.\d+)?/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > SIGNATURE_MAX ? `${s.slice(0, SIGNATURE_MAX - 1)}…` : s;
}

const word = (v) => (typeof v === 'string' ? v.toLowerCase().replace(/[^a-z0-9._+ -]/g, '').slice(0, 24) : '');
const fileWord = (v) => (typeof v === 'string' ? v.replace(/[^A-Za-z0-9._-]/g, '').replace(/-[0-9a-f]{6,}(?=\.)/gi, '-<h>').slice(0, 40) : '');
const when = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? t : null; };
const weight = (r) => (Number.isFinite(Number(r?.count)) && Number(r.count) > 0 ? Math.floor(Number(r.count)) : 1);

/**
 * Crash rows → signatures, most frequent first. A signature is kind + normalised message + file (hash suffix of the
 * file name removed). Each: { kind, message, file, rows, occurrences, firstSeen, lastSeen, builds: [{build,rows}], tiers: [{tier,rows}] }.
 */
export function groupSignatures(rows) {
  const map = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r !== 'object') continue;
    const kind = word(r.kind) || 'error';
    const message = normaliseMessage(r.message);
    const file = fileWord(r.file);
    const key = `${kind}\u0000${message}\u0000${file}`;
    let g = map.get(key);
    if (!g) { g = { kind, message, file, rows: 0, occurrences: 0, firstSeen: null, lastSeen: null, builds: new Map(), tiers: new Map() }; map.set(key, g); }
    g.rows += 1;
    g.occurrences += weight(r);
    const t = when(r.created_at);
    if (t !== null) {
      if (g.firstSeen === null || t < g.firstSeen) g.firstSeen = t;
      if (g.lastSeen === null || t > g.lastSeen) g.lastSeen = t;
    }
    const b = word(r.build) || '?';
    g.builds.set(b, (g.builds.get(b) ?? 0) + 1);
    const tier = word(r.tier);
    if (tier) g.tiers.set(tier, (g.tiers.get(tier) ?? 0) + 1);
  }
  const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return [...map.values()]
    .map((g) => ({
      ...g,
      firstSeen: g.firstSeen === null ? null : new Date(g.firstSeen).toISOString(),
      lastSeen: g.lastSeen === null ? null : new Date(g.lastSeen).toISOString(),
      builds: top(g.builds).map(([build, n]) => ({ build, rows: n })),
      tiers: top(g.tiers).map(([tier, n]) => ({ tier, rows: n })),
    }))
    .sort((a, b) => b.occurrences - a.occurrences || b.rows - a.rows || a.message.localeCompare(b.message));
}

/** Crash rows per build: [{ build, rows, occurrences }], most rows first. */
export function countsPerBuild(rows) {
  const map = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r !== 'object') continue;
    const b = word(r.build) || '?';
    const e = map.get(b) ?? { build: b, rows: 0, occurrences: 0 };
    e.rows += 1;
    e.occurrences += weight(r);
    map.set(b, e);
  }
  return [...map.values()].sort((a, b) => b.rows - a.rows || a.build.localeCompare(b.build));
}

const num = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));

function stats(list) {
  const med = list.map((r) => num(r.median_ms)).filter(Number.isFinite);
  const p95 = list.map((r) => num(r.p95_ms)).filter(Number.isFinite);
  const slow = list.map((r) => num(r.slow_share)).filter(Number.isFinite);
  return {
    rows: list.length,
    medianMsP50: percentile(med, 0.5),
    p95MsP50: percentile(p95, 0.5),
    p95MsP90: percentile(p95, 0.9),
    p95MsP99: percentile(p95, 0.99),
    slowShareMean: slow.length ? slow.reduce((a, b) => a + b, 0) / slow.length : null,
  };
}

/**
 * perf_reports rows → { byTier, byPlace, flags }. Only kind 'summary' rows count (a 'rung' row is a setting change, not a
 * window). byTier/byPlace: [{ key, rows, medianMsP50, p95MsP50, p95MsP90, p95MsP99, slowShareMean }]. flags: places with at
 * least minRows rows whose p95MsP90 is over thresholdMs, worst first.
 */
export function summarisePerf(rows, { thresholdMs = DEFAULT_THRESHOLD_MS, minRows = MIN_ROWS_FOR_FLAG } = {}) {
  const used = (Array.isArray(rows) ? rows : []).filter((r) => r && typeof r === 'object' && r.kind === 'summary' && Number.isFinite(num(r.p95_ms)));
  const group = (keyOf) => {
    const m = new Map();
    for (const r of used) {
      const k = keyOf(r);
      if (!k) continue;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(r);
    }
    return [...m.entries()].map(([key, list]) => ({ key, ...stats(list) })).sort((a, b) => b.p95MsP90 - a.p95MsP90 || a.key.localeCompare(b.key));
  };
  const byTier = group((r) => word(r.tier));
  const byPlace = group((r) => word(r.place));
  const flags = byPlace.filter((p) => p.rows >= minRows && p.p95MsP90 > thresholdMs).map((p) => ({ place: p.key, rows: p.rows, p95MsP90: p.p95MsP90, thresholdMs }));
  return { used: used.length, byTier, byPlace, flags };
}

const f1 = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '-' : v.toFixed(1));
const day = (iso) => (iso ? iso.slice(0, 10) : '?');

/** The text the command prints. */
export function formatSummary({ crashes = null, perf = null, thresholdMs = DEFAULT_THRESHOLD_MS, top = 10 } = {}) {
  const out = [];
  if (crashes) {
    const sigs = groupSignatures(crashes);
    const total = sigs.reduce((n, s) => n + s.occurrences, 0);
    out.push(`CRASHES: ${crashes.length} report rows, ${sigs.length} signatures, ${total} occurrences`);
    for (const s of sigs.slice(0, top)) {
      out.push(`  ${String(s.occurrences).padStart(5)}x  ${s.kind}  ${s.message || '(no message)'}  [${s.file || '?'}]`);
      out.push(`         ${s.rows} rows, ${day(s.firstSeen)}..${day(s.lastSeen)}, builds ${s.builds.slice(0, 3).map((b) => `${b.build}(${b.rows})`).join(' ')}${s.tiers.length ? `, tiers ${s.tiers.slice(0, 3).map((t) => `${t.tier}(${t.rows})`).join(' ')}` : ''}`);
    }
    out.push('  per build:');
    for (const b of countsPerBuild(crashes).slice(0, top)) out.push(`    ${b.build.padEnd(26)} ${String(b.rows).padStart(5)} rows ${String(b.occurrences).padStart(6)} occurrences`);
    out.push('');
  }
  if (perf) {
    const p = summarisePerf(perf, { thresholdMs });
    out.push(`PERF: ${perf.length} rows, ${p.used} summary rows used (frame ms: median of medians / p95 p50 / p90 / p99 across reports)`);
    const table = (title, list) => {
      out.push(`  by ${title}:`);
      out.push(`    ${title.padEnd(18)} rows  med   p95p50  p95p90  p95p99  slow%`);
      for (const e of list.slice(0, top)) out.push(`    ${e.key.padEnd(18)} ${String(e.rows).padStart(4)} ${f1(e.medianMsP50).padStart(5)} ${f1(e.p95MsP50).padStart(7)} ${f1(e.p95MsP90).padStart(7)} ${f1(e.p95MsP99).padStart(7)} ${f1(e.slowShareMean === null ? null : e.slowShareMean * 100).padStart(6)}`);
    };
    table('tier', p.byTier);
    table('place', p.byPlace);
    out.push(`  FLAGS (place p90 of p95 frame time over ${thresholdMs} ms, at least ${MIN_ROWS_FOR_FLAG} rows; 20 ms = ADAPT.slowMs in src/render/adaptive.js, see docs/VISUAL-PASS.md):`);
    out.push(p.flags.length ? p.flags.map((x) => `    ${x.place}: ${f1(x.p95MsP90)} ms over ${x.rows} rows`).join('\n') : '    none');
    out.push('');
  }
  return out.join('\n') || 'Nothing to summarise: give --crashes and/or --perf.';
}

function readRows(path) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(data)) throw new Error(`${path}: expected a JSON array of rows`);
  return data;
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  const args = process.argv.slice(2);
  const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const crashPath = flag('--crashes');
  const perfPath = flag('--perf');
  if (!crashPath && !perfPath) {
    console.error('usage: node scripts/reports-summary.mjs --crashes crashes.json --perf perf.json [--threshold 20] [--top 10]');
    process.exit(1);
  }
  try {
    const thresholdMs = Number(flag('--threshold')) > 0 ? Number(flag('--threshold')) : DEFAULT_THRESHOLD_MS;
    const top = Math.max(1, Math.min(100, Number(flag('--top')) || 10));
    console.log(formatSummary({
      crashes: crashPath ? readRows(crashPath) : null,
      perf: perfPath ? readRows(perfPath) : null,
      thresholdMs, top,
    }));
  } catch (e) {
    console.error(`Could not read the export: ${e instanceof SyntaxError ? 'not valid JSON' : e.message}`);
    process.exit(1);
  }
}
