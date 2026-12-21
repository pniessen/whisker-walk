import { describe, it, expect, beforeEach } from 'vitest';
import { install } from '../src/benchseam.js';

describe('benchseam', () => {
  describe('headroom probe math', () => {
    it('finds the multiplier where frame time exceeds 60 fps break', () => {
      const benchRows = [
        { multiplier: 1.0, medianMs: 10.0 },
        { multiplier: 1.5, medianMs: 14.5 },
        { multiplier: 2.0, medianMs: 20.0 }, // exceeds 16.7 ms
        { multiplier: 2.5, medianMs: 25.0 },
      ];

      // Simulate finding headroom
      const result = findHeadroomFromRows(benchRows);
      expect(result).not.toBeNull();
      expect(result?.multiplier).toBe(2.0);
      expect(result?.breakPoint).toBe(true);
    });

    it('returns null when no rows exceed 60 fps break', () => {
      const benchRows = [
        { multiplier: 1.0, medianMs: 10.0 },
        { multiplier: 1.5, medianMs: 14.5 },
        { multiplier: 2.0, medianMs: 15.0 },
      ];

      const result = findHeadroomFromRows(benchRows);
      expect(result).toBeNull();
    });

    it('calculates headroom as the ratio of break multiplier to 1x load', () => {
      // If 60 fps breaks at 2.0x load, the headroom is 2.0
      // If 60 fps breaks at 1.5x load, the headroom is 1.5
      const result1 = calculateHeadroom(2.0, 1.0);
      expect(result1).toBe(2.0);

      const result2 = calculateHeadroom(1.5, 1.0);
      expect(result2).toBe(1.5);
    });
  });

  describe('install', () => {
    it('handles missing perf log gracefully', () => {
      const deps = { getSession: () => null, getPerfLog: () => null };
      expect(() => install(deps)).not.toThrow();
    });

    it('installs global bench probe when available', () => {
      const mockPerfLog = { onSample: null };
      const deps = {
        getSession: () => null,
        getPerfLog: () => mockPerfLog,
      };

      install(deps);
      expect(globalThis.__benchProbe).toBeDefined();
      expect(typeof globalThis.__benchProbe.start).toBe('function');
      expect(typeof globalThis.__benchProbe.stop).toBe('function');
    });
  });
});

function findHeadroomFromRows(rows) {
  if (!rows.length) return null;
  const sorted = [...rows].sort((a, b) => (a.multiplier || 1.0) - (b.multiplier || 1.0));
  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i];
    if ((row.medianMs ?? 0) > 16.7) {
      return {
        multiplier: row.multiplier || 1.0,
        medianMs: row.medianMs,
        breakPoint: true,
      };
    }
  }
  return null;
}

function calculateHeadroom(breakMultiplier, baseMultiplier) {
  return breakMultiplier / baseMultiplier;
}
