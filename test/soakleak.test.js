import { describe, it, expect } from 'vitest';
import { analyze, homeSamples, linfit, METRICS } from '../scripts/soak/leak.mjs';

const MB = 1024 * 1024;
// a synthetic home sample for cycle c; fn(c) gives the values
function series(n, f) {
  return Array.from({ length: n }, (_, i) => {
    const c = i + 1; const v = f(c);
    return {
      kind: 'home', atHome: true, gc: true, cycle: c, placesSeen: v.places ?? ['reef', 'moon'],
      heap: { used: (v.heapMB ?? 100) * MB }, seam: { info: { geometries: v.geo ?? 300, textures: v.tex ?? 80, programs: v.prog ?? 25 } },
      glLedger: { liveBytes: (v.glMB ?? 40) * MB }, dom: { nodes: v.nodes ?? 2000, listeners: v.lst ?? 400 }, rss: { total: (v.rssMB ?? 900) * MB, gpu: (v.gpuMB ?? 300) * MB },
    };
  });
}
// deterministic noise in [-a, a]
const noise = (c, a, k = 1) => ((Math.sin(c * 12.9898 * k) * 43758.5453) % 1) * a;
const names = (r) => r.findings.map((f) => f.metric);

describe('linfit', () => {
  it('fits a line exactly', () => {
    const f = linfit([1, 2, 3, 4], [3, 5, 7, 9]);
    expect(f.slope).toBeCloseTo(2); expect(f.intercept).toBeCloseTo(1); expect(f.r2).toBeCloseTo(1);
  });
  it('a flat line has r2 0, not NaN', () => {
    expect(linfit([1, 2, 3], [5, 5, 5]).r2).toBe(0);
    expect(linfit([1], [5]).slope).toBe(0);
  });
});

describe('leak analysis on synthetic series', () => {
  it('flat: nothing flagged', () => {
    const r = analyze(series(20, () => ({})));
    expect(r.leak).toBe(false); expect(r.enough).toBe(true); expect(r.findings).toEqual([]);
  });
  it('noisy flat: nothing flagged', () => {
    const r = analyze(series(24, (c) => ({ heapMB: 100 + noise(c, 3), geo: 300 + Math.round(noise(c, 0.4, 2)), glMB: 40 + noise(c, 0.2, 3), rssMB: 900 + noise(c, 4, 4), nodes: 2000 + Math.round(noise(c, 10, 5)) })));
    expect(r.leak).toBe(false);
  });
  it('a slope above the threshold is flagged, below it is not', () => {
    const big = analyze(series(15, (c) => ({ heapMB: 100 + 4 * c, glMB: 40 + 1 * c })));
    expect(names(big)).toEqual(expect.arrayContaining(['js-heap', 'gl-ledger']));
    const small = analyze(series(15, (c) => ({ heapMB: 100 + 0.5 * c, glMB: 40 + 0.2 * c, nodes: 2000 + 20 * c, lst: 400 + 2 * c, rssMB: 900 + 3 * c })));
    expect(small.leak).toBe(false);
  });
  it('each metric has its own threshold', () => {
    expect(names(analyze(series(15, (c) => ({ geo: 300 + 0.5 * c }))))).toEqual(['geometries']);
    expect(names(analyze(series(15, (c) => ({ tex: 80 + 0.5 * c }))))).toEqual(['textures']);
    expect(names(analyze(series(15, (c) => ({ nodes: 2000 + 80 * c }))))).toEqual(['dom-nodes']);
    expect(names(analyze(series(15, (c) => ({ lst: 400 + 8 * c }))))).toEqual(['listeners']);
    expect(names(analyze(series(15, (c) => ({ rssMB: 900 + 8 * c }))))).toEqual(['process-rss']);
    expect(names(analyze(series(15, (c) => ({ gpuMB: 300 + 8 * c }))))).toEqual(['gpu-process-rss']);
  });
  it('a step inside the first 3 cycles, then flat, is not a leak (warm-up)', () => {
    const r = analyze(series(20, (c) => ({ heapMB: c <= 3 ? 40 + 20 * c : 100, tex: c <= 3 ? 20 * c : 80 })));
    expect(r.leak).toBe(false);
  });
  it('a step later, then flat: the fit sees mostly flat data (r2 low) and does not cry leak', () => {
    const r = analyze(series(40, (c) => ({ heapMB: c < 6 ? 100 : 104 })));
    expect(r.leak).toBe(false);
  });
  it('too few cycles: nothing is judged, even a steep slope', () => {
    const r = analyze(series(9, (c) => ({ heapMB: 100 + 20 * c })));
    expect(r.enough).toBe(false); expect(r.leak).toBe(false); expect(r.note).toMatch(/10 needed/);
    expect(analyze(series(10, (c) => ({ heapMB: 100 + 20 * c }))).leak).toBe(true);
  });
  it('a big slope with a low r2 is not flagged', () => {
    // alternating +-30 MB around a tiny trend: slope ~ 1.5 but r2 well under 0.6
    const r = analyze(series(20, (c) => ({ heapMB: 100 + 1.5 * c + (c % 2 ? 40 : -40) })));
    expect(r.fits['js-heap'].r2).toBeLessThan(0.6);
    expect(names(r)).not.toContain('js-heap');
  });
  it('only post-GC at-home samples count', () => {
    const s = series(15, (c) => ({ heapMB: 100 + 4 * c }));
    const light = s.map((x) => ({ ...x, kind: 'light' }));
    expect(analyze(light).enough).toBe(false);
    const notHome = s.map((x) => ({ ...x, atHome: false }));
    expect(homeSamples(notHome)).toEqual([]);
    expect(homeSamples(s.map((x) => ({ ...x, gc: false })))).toEqual([]);
  });
  it('programs: growth that stops when the last place is first seen is warm-up, not a leak', () => {
    const places = ['a', 'b', 'c'];
    const r = analyze(series(16, (c) => ({ prog: 20 + Math.min(c, 9), places: places.slice(0, Math.min(3, Math.ceil(c / 3))) })), { places });
    expect(r.allPlacesSeenAt).toBe(7);
    expect(names(r)).not.toContain('programs');
  });
  it('programs growth after all places were seen is flagged (> 0)', () => {
    const r = analyze(series(20, (c) => ({ prog: 25 + Math.floor(c / 2), places: ['reef', 'moon'] })), { places: ['reef', 'moon'] });
    expect(names(r)).toContain('programs');
  });
  it('programs growth while a place is still unseen is not flagged', () => {
    const r = analyze(series(20, (c) => ({ prog: 25 + c, places: ['reef'] })), { places: ['reef', 'moon'] });
    expect(names(r)).not.toContain('programs');
    expect(r.allPlacesSeenAt).toBeNull();
  });
  it('the marathon rule: end heap must stay under the cycle-3 value + 50 MB', () => {
    const ok = analyze(series(30, (c) => ({ heapMB: 100 + (c === 30 ? 30 : 0) })), { marathon: true });
    expect(ok.marathon.ok).toBe(true);
    const bad = analyze(series(30, (c) => ({ heapMB: 100 + (c === 30 ? 60 : 0) })), { marathon: true });
    expect(bad.marathon.ok).toBe(false);
    expect(names(bad)).toContain('js-heap-end');
    expect(analyze(series(30, (c) => ({ heapMB: 100 + (c === 30 ? 60 : 0) }))).marathon).toBeNull();
  });
  it('a metric the run did not measure (no seam, no ledger) is skipped, not failed', () => {
    const s = series(15, () => ({})).map((x) => ({ ...x, seam: null, glLedger: null }));
    const r = analyze(s);
    expect(r.leak).toBe(false); expect(r.fits.geometries).toBeUndefined(); expect(r.fits['js-heap']).toBeDefined();
  });
  it('the thresholds are the plan 3D table', () => {
    const t = Object.fromEntries(METRICS.map((m) => [m.name, m.threshold]));
    expect(t).toEqual({ 'js-heap': 1, geometries: 0.2, textures: 0.2, programs: 0, 'gl-ledger': 0.5, 'dom-nodes': 50, listeners: 5, 'process-rss': 5, 'gpu-process-rss': 5 });
  });
});

describe('the leak plant (4 MB of heap and a 1024x1024 RGBA texture per cycle)', () => {
  it('is flagged by cycle 10 on heap and on the GL ledger', () => {
    const r = analyze(series(10, (c) => ({ heapMB: 100 + 4 * c, glMB: 40 + 4 * c })));
    expect(names(r)).toEqual(expect.arrayContaining(['js-heap', 'gl-ledger']));
  });
  it('is flagged through noise too', () => {
    const r = analyze(series(12, (c) => ({ heapMB: 100 + 4 * c + noise(c, 2), glMB: 40 + 4 * c + noise(c, 0.3, 2) })));
    expect(names(r)).toEqual(expect.arrayContaining(['js-heap', 'gl-ledger']));
  });
});
