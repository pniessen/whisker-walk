import { describe, it, expect } from 'vitest';
import {
  percentile, normaliseMessage, groupSignatures, countsPerBuild, summarisePerf, formatSummary, DEFAULT_THRESHOLD_MS,
} from '../scripts/reports-summary.mjs';

describe('percentile', () => {
  it('interpolates and handles edges', () => {
    expect(percentile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(percentile([10, 20], 0.5)).toBe(15);
    expect(percentile([1, 2, 3, 4, 5], 0)).toBe(1);
    expect(percentile([1, 2, 3, 4, 5], 1)).toBe(5);
    expect(percentile([5, 1, 3], 0.5)).toBe(3);
  });
  it('is null for nothing and ignores non-numbers', () => {
    expect(percentile([], 0.5)).toBeNull();
    expect(percentile(null, 0.5)).toBeNull();
    expect(percentile([NaN, 'x', 7], 0.9)).toBe(7);
  });
});

describe('normaliseMessage', () => {
  it('collapses numbers, hex, urls, ids and quotes', () => {
    expect(normaliseMessage('Cannot read x of 12 at 0xdeadbeef')).toBe('Cannot read x of <n> at <hex>');
    expect(normaliseMessage('fetch https://a.example/b?c=1 failed')).toBe('fetch <url> failed');
    expect(normaliseMessage("no mesh 'Whiskers' found")).toBe("no mesh '…' found");
    expect(normaliseMessage('id 123e4567-e89b-12d3-a456-426614174000 gone')).toBe('id <id> gone');
    expect(normaliseMessage('hash a1b2c3d4e5 ok')).toBe('hash <hex> ok');
  });
  it('is safe on non-strings and long text', () => {
    expect(normaliseMessage(null)).toBe('');
    expect(normaliseMessage('a'.repeat(300)).length).toBe(100);
  });
});

describe('groupSignatures', () => {
  const rows = [
    { kind: 'error', message: 'bad index 4 of 9', file: 'main-abc123.js', build: 'v1', tier: 'high', count: 2, created_at: '2026-11-01T10:00:00Z' },
    { kind: 'error', message: 'bad index 17 of 30', file: 'main-def456.js', build: 'v2', tier: 'low', count: 1, created_at: '2026-11-03T10:00:00Z' },
    { kind: 'error', message: 'bad index 5 of 9', file: 'main-abc123.js', build: 'v2', tier: 'low', created_at: '2026-11-02T10:00:00Z' },
    { kind: 'reject', message: 'timeout', file: '', build: 'v2', tier: '', count: 1, created_at: 'nonsense' },
    null,
  ];
  const g = groupSignatures(rows);
  it('groups near-duplicates and sorts by occurrences', () => {
    expect(g).toHaveLength(2);
    expect(g[0]).toMatchObject({ kind: 'error', message: 'bad index <n> of <n>', rows: 3, occurrences: 4 });
    expect(g[1].message).toBe('timeout');
  });
  it('tracks first/last seen, builds and tiers', () => {
    expect(g[0].firstSeen).toBe('2026-11-01T10:00:00.000Z');
    expect(g[0].lastSeen).toBe('2026-11-03T10:00:00.000Z');
    expect(g[0].builds).toEqual([{ build: 'v2', rows: 2 }, { build: 'v1', rows: 1 }]);
    expect(g[0].tiers[0]).toEqual({ tier: 'low', rows: 2 });
    expect(g[1].firstSeen).toBeNull();
  });
  it('handles junk input', () => {
    expect(groupSignatures(undefined)).toEqual([]);
  });
  it('counts per build', () => {
    expect(countsPerBuild(rows)).toEqual([{ build: 'v2', rows: 3, occurrences: 3 }, { build: 'v1', rows: 1, occurrences: 2 }]);
  });
});

describe('summarisePerf', () => {
  const mk = (place, tier, p95, kind = 'summary') => ({ kind, place, tier, device: 'iPad7,11', token: 'x', median_ms: p95 / 2, p95_ms: p95, slow_share: 0.1 });
  const rows = [
    mk('river', 'low', 30), mk('river', 'low', 28), mk('river', 'low', 34), mk('river', 'low', 99, 'rung'),
    mk('meadow', 'high', 12), mk('meadow', 'high', 14), mk('meadow', 'high', 13),
    mk('gorge', 'high', 40), mk('gorge', 'high', 41),
  ];
  const p = summarisePerf(rows);
  it('ignores rung rows and groups by tier and place', () => {
    expect(p.used).toBe(8);
    expect(p.byPlace.find((x) => x.key === 'river').rows).toBe(3);
    expect(p.byTier.map((x) => x.key).sort()).toEqual(['high', 'low']);
  });
  it('computes percentiles', () => {
    const river = p.byPlace.find((x) => x.key === 'river');
    expect(river.p95MsP50).toBe(30);
    expect(river.p95MsP90).toBeCloseTo(33.2, 5);
    expect(river.medianMsP50).toBe(15);
    expect(river.slowShareMean).toBeCloseTo(0.1, 5);
  });
  it('flags places over the threshold with enough rows', () => {
    expect(DEFAULT_THRESHOLD_MS).toBe(20);
    expect(p.flags.map((f) => f.place)).toEqual(['river']); // gorge is over but has 2 rows; meadow is under
    expect(summarisePerf(rows, { thresholdMs: 50 }).flags).toEqual([]);
    expect(summarisePerf(rows, { minRows: 2 }).flags.map((f) => f.place)).toEqual(['gorge', 'river']);
  });
  it('copes with empty and null fields', () => {
    expect(summarisePerf([]).flags).toEqual([]);
    expect(summarisePerf([{ kind: 'summary', place: 'a', p95_ms: null }]).used).toBe(0);
  });
});

describe('formatSummary privacy', () => {
  it('prints no device ids, tokens or raw messages', () => {
    const text = formatSummary({
      crashes: [{ kind: 'error', message: "name='Mittens' at 12345", file: 'a.js', build: 'b1', tier: 'high', count: 1, created_at: '2026-11-01T00:00:00Z', crumbs: ['secretstep'] }],
      perf: [{ kind: 'summary', place: 'river', tier: 'low', device: 'iPad7,11', token: 'deadbeefdeadbeefdeadbeefdeadbeef', median_ms: 10, p95_ms: 25, slow_share: 0.2 }],
    });
    expect(text).toContain("name='…' at <n>");
    for (const s of ['Mittens', 'iPad7', 'deadbeef', 'secretstep', '12345']) expect(text).not.toContain(s);
  });
});
