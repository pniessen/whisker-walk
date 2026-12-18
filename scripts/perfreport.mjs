// Reads a copied performance log (the CSV from For grown-ups > Copy log) and prints one table per device model:
// each place's median and p95 frame ms, share of slow frames (over 40 ms), and the share of time on LOW or lower.
//   node scripts/perfreport.mjs path/to/log.csv
//   node scripts/perfreport.mjs --json rows.json   (rows exported from the perf_reports table, daily summaries only)
import { readFileSync } from 'node:fs';

export function parseCsv(text) {
  const [head, ...lines] = text.split(/\r?\n/).filter((l) => l.trim());
  const cols = head.split(',');
  // a cell holding a comma (the model id iPad7,11) is in double quotes
  const split = (l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].slice(0, cols.length).map((m) => (m[2] !== undefined ? m[2] : m[1]));
  return lines.map((l) => Object.fromEntries(split(l).map((v, i) => [cols[i], v])));
}

const median = (xs) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function report(rows) {
  const walks = rows.filter((r) => r.kind === 'walk' && r.place);
  const devices = [...new Set(walks.map((r) => r.device || 'browser'))].sort();
  const out = [];
  for (const dev of devices) {
    const mine = walks.filter((r) => (r.device || 'browser') === dev);
    const mem = mine.find((r) => r.memoryGB)?.memoryGB;
    out.push(`${dev}${mem ? ` (${mem} GB)` : ''}`);
    out.push('place'.padEnd(18) + 'windows  median ms  p95 ms  slow %  on LOW or lower %');
    for (const place of [...new Set(mine.map((r) => r.place))].sort()) {
      const list = mine.filter((r) => r.place === place);
      const w = (r) => Number(r.frames) || 1;
      const total = list.reduce((n, r) => n + w(r), 0);
      const slow = list.reduce((n, r) => n + (Number(r.slowShare) || 0) * w(r), 0) / total;
      const low = list.filter((r) => Number(r.rung) >= 3).reduce((n, r) => n + w(r), 0) / total;
      out.push(place.padEnd(18) + String(list.length).padEnd(9)
        + median(list.map((r) => Number(r.medianMs) || 0)).toFixed(1).padEnd(11)
        + median(list.map((r) => Number(r.p95Ms) || 0)).toFixed(1).padEnd(8)
        + (slow * 100).toFixed(1).padEnd(8) + (low * 100).toFixed(0));
    }
    const starts = rows.filter((r) => r.kind === 'start' && (r.device || 'browser') === dev && r.firstWalkS);
    if (starts.length) out.push(`start-up: first paint ${median(starts.map((r) => Number(r.firstFrameS) || 0)).toFixed(1)} s, first walk ${median(starts.map((r) => Number(r.firstWalkS))).toFixed(1)} s (median of ${starts.length} launches)`);
    out.push('');
  }
  return out.join('\n') || 'No walk rows in that file.';
}

// Rows exported from the perf_reports table (docs/supabase-v13-perf-reports.sql) as a JSON array → the same row shape
// the report reads (snake_case columns renamed; 'rung' change rows are not windows, so they are left out).
export function fromTableRows(list) {
  const rows = Array.isArray(list) ? list : [];
  return rows.filter((r) => r && r.kind === 'summary').map((r) => ({
    kind: 'walk', device: r.device ?? '', memoryGB: r.memory_gb ?? '', place: r.place ?? '', rung: r.rung ?? '',
    medianMs: r.median_ms ?? 0, p95Ms: r.p95_ms ?? 0, slowShare: r.slow_share ?? 0, frames: 1,
  }));
}

// Performance budget suggestion: for each tier, find the largest bucket of walks
// (by draws or pixels) where p95 frame time stays under 33 ms (30 fps).
export function budgetReport(list) {
  const walks = Array.isArray(list) ? list.filter((r) => r && r.kind === 'walk') : [];
  if (!walks.length) return 'No walk rows.';

  const drawsBuckets = [
    { name: '0-50', min: 0, max: 50 },
    { name: '50-100', min: 50, max: 100 },
    { name: '100-200', min: 100, max: 200 },
    { name: '200-500', min: 200, max: 500 },
    { name: '500-1000', min: 500, max: 1000 },
    { name: '1000+', min: 1000, max: Infinity },
  ];

  const pixelsBuckets = [
    { name: '0-50k', min: 0, max: 50000 },
    { name: '50k-100k', min: 50000, max: 100000 },
    { name: '100k-250k', min: 100000, max: 250000 },
    { name: '250k-500k', min: 250000, max: 500000 },
    { name: '500k+', min: 500000, max: Infinity },
  ];

  const tiers = [...new Set(walks.map((r) => r.tier || 'unknown'))].sort();
  const out = [];

  for (const tier of tiers) {
    const tierWalks = walks.filter((r) => (r.tier || 'unknown') === tier);
    out.push(`\n${tier}`);
    out.push('By draws:');

    let largestDrawsBucket = null;
    for (const bucket of drawsBuckets) {
      const matches = tierWalks.filter((r) => {
        const draws = Number(r.draws) || 0;
        return draws >= bucket.min && draws < bucket.max;
      });
      if (matches.length >= 3) {
        const p95s = matches.map((r) => Number(r.p95Ms) || 0).sort((a, b) => a - b);
        const p95 = p95s[Math.floor(p95s.length * 0.95)];
        out.push(`  ${bucket.name.padEnd(10)} n=${matches.length.toString().padEnd(3)} p95=${p95.toFixed(1).padEnd(5)} ms ${p95 <= 33 ? '✓' : '✗'}`);
        if (p95 <= 33) largestDrawsBucket = bucket.name;
      } else {
        out.push(`  ${bucket.name.padEnd(10)} not enough data`);
      }
    }
    if (largestDrawsBucket) out.push(`Ceiling by draws: ${largestDrawsBucket}`);

    out.push('By pixels:');
    let largestPixelsBucket = null;
    for (const bucket of pixelsBuckets) {
      const matches = tierWalks.filter((r) => {
        const px = (Number(r.px_w) || 1) * (Number(r.px_h) || 1) * Math.pow(Number(r.scale) || 1, 2);
        return px >= bucket.min && px < bucket.max;
      });
      if (matches.length >= 3) {
        const p95s = matches.map((r) => Number(r.p95Ms) || 0).sort((a, b) => a - b);
        const p95 = p95s[Math.floor(p95s.length * 0.95)];
        out.push(`  ${bucket.name.padEnd(10)} n=${matches.length.toString().padEnd(3)} p95=${p95.toFixed(1).padEnd(5)} ms ${p95 <= 33 ? '✓' : '✗'}`);
        if (p95 <= 33) largestPixelsBucket = bucket.name;
      } else {
        out.push(`  ${bucket.name.padEnd(10)} not enough data`);
      }
    }
    if (largestPixelsBucket) out.push(`Ceiling by pixels: ${largestPixelsBucket}`);
  }

  return out.join('\n');
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  const budget = process.argv[2] === '--budget';
  const json = process.argv[2] === '--json' || (budget && process.argv[3] === '--json');
  const pathIdx = budget ? (json ? 4 : 3) : (json ? 3 : 2);
  const path = process.argv[pathIdx];
  if (!path) { console.error('usage: node scripts/perfreport.mjs log.csv | --json rows.json | --budget [--json] rows.json'); process.exit(1); }
  const text = readFileSync(path, 'utf8');
  const rows = json ? JSON.parse(text) : parseCsv(text);
  if (budget) {
    console.log(budgetReport(rows));
  } else {
    console.log(report(rows));
  }
}
