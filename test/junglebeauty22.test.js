// Jungle Lodge beauty pass 22: the kingfisher on its snag. It shares the shooting star's slot; no clock is read by the module.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty22.js');
const V = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const { DAY } = await import('../src/world/junglereact.js');

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const where = { x: 0, z: 29 };
const shown = (v) => { const a = attrs(v); let n = 0; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === R.CELL22.kingfisher && a.aA.array[i] > 0.05) n++; return n; };
const at = (m, t, rain = 0) => { m.v.update(0.25, t, where, rain, cam, false); return shown(m.v); };

describe('pass 22 pure numbers', () => {
  it('sits on the snag, dives, is gone a few seconds, then comes back up', () => {
    expect(R.kingAt(3)).toEqual({ a: 1, drop: 0 }); expect(R.kingAt(R.V22.dive + 0.5).drop).toBeGreaterThan(0.3); expect(R.kingAt(R.V22.dive + R.V22.dived + 1).a).toBe(0);
    expect(R.kingAt(R.V22.every - 0.01).a).toBe(1); expect(R.kingAt(R.V22.dive + R.V22.dived + R.V22.gone + 0.5).a).toBeGreaterThan(0.2);
  });
  it('takes no new slot: it uses the star slot on the high rung only', () => { expect(R.count22('high')).toBe(1); expect(R.count22('low')).toBe(0); expect(R.count22('lite')).toBe(0); });
});

describe('pass 22 on the Points', () => {
  it('the Points did not grow and stay under the old cap', () => { const m = make(); expect(m.v.counts.small22).toBe(1); expect(m.v.counts.points).toBeLessThanOrEqual(140); m.v.dispose(); });
  it('by day it is out, dives and returns; not in rain, at night or on the lower rungs; the star still has the slot at night', () => {
    const noon = tOfDay(3, 0.35); const m = make(); const base = noon - (noon % R.V22.every);
    expect(at(m, base + 4)).toBe(1); expect(at(m, base + 22.5)).toBe(0); expect(at(m, base + 27.95)).toBe(1);
    expect(at(make(), base + 4, 1)).toBe(0); expect(at(make(), tOfDay(3, 0.92))).toBe(0);
    const low = make({ tier: LOW }); expect(at(low, base + 4)).toBe(0);
    for (const x of [m, low]) x.v.dispose();
  });
  it('reduced motion: it sits there all day, no dive', () => {
    const noon = tOfDay(3, 0.35); const s = make({ reducedMotion: true }); const base = noon - (noon % R.V22.every);
    for (const c of [4, 21, 22.5, 26]) expect(at(s, base + c)).toBe(1);
    s.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), where, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.3, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file', () => {
  it('pass 22 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty22.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
