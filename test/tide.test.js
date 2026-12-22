// src/tide.js: the real tide, as a leaf module (Tidepool Cove reads it; the Mangrove is meant to).
import { describe, it, expect } from 'vitest';
import { TIDE, tideAt, tideLevelAt, cleanLevel, shoreBetween } from '../src/tide.js';
import { tideAt as lighthouseTideAt, TD } from '../src/world/lighthousetide.js';

describe('the tide', () => {
  it('gives the Lighthouse the same numbers: one tide function, not a second clock', () => {
    expect(TIDE.period).toBe(TD.period);
    expect(TIDE.high).toBe(TD.high);
    for (let h = -30; h < 60; h += 0.37) expect(tideAt(h)).toBeCloseTo(lighthouseTideAt(h), 12);
  });
  it('is 1 at high water, 0 at low, and always inside 0..1', () => {
    expect(tideAt(TIDE.high)).toBeCloseTo(1, 12);
    expect(tideAt(TIDE.high + TIDE.period / 2)).toBeCloseTo(0, 12);
    for (let h = 0; h < 100; h += 0.11) { const v = tideAt(h); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
  it('counts from the epoch, so the same hour of the day differs from day to day (about 50 minutes a day) and has no jump at midnight', () => {
    const day = 24 * 3.6e6, t0 = Date.UTC(2026, 11, 10, 16, 0, 0);
    const levels = Array.from({ length: 8 }, (_, i) => tideLevelAt(t0 + i * day));
    expect(new Set(levels.map((v) => v.toFixed(2))).size).toBeGreaterThan(6); // eight days, eight different seas at one hour
    const eve = Date.UTC(2026, 11, 10, 23, 59, 59), next = eve + 2000;
    expect(Math.abs(tideLevelAt(next) - tideLevelAt(eve))).toBeLessThan(1e-3);
    expect(tideLevelAt(t0 + (TIDE.period * 2) * 3.6e6)).toBeCloseTo(tideLevelAt(t0), 9); // two cycles later, the same sea
  });
  it('is the same instant in every time zone (it reads the epoch, never the local hour)', () => {
    const t = Date.UTC(2026, 11, 22, 9, 30, 0);
    expect(tideLevelAt(new Date('2026-12-22T09:30:00Z').getTime())).toBe(tideLevelAt(t));
    expect(tideLevelAt(new Date('2026-12-22T19:30:00+10:00').getTime())).toBe(tideLevelAt(t));
  });
  it('cleans a handed-in level and puts a shore between low and high', () => {
    expect(cleanLevel(0.4)).toBe(0.4);
    expect(cleanLevel(7)).toBe(1);
    expect(cleanLevel(-2)).toBe(0);
    for (const bad of [NaN, Infinity, '0.5', null, undefined, {}]) expect(cleanLevel(bad)).toBeNull();
    expect(shoreBetween(0, 16, -4)).toBe(16);
    expect(shoreBetween(1, 16, -4)).toBe(-4);
    expect(shoreBetween(0.5, 16, -4)).toBe(6);
  });
});
