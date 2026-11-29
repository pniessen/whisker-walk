// Jungle Lodge beauty pass 23: the egret wading in the river. One last Points slot; no clock is read by the module.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty23.js');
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
const far = { x: 0, z: 29 };
const near = { x: R.V23.x + 3, z: R.V23.z + 3 };
const cellOf = (v) => { const a = attrs(v); for (let i = 0; i < a.aA.count; i++) { const c = Math.abs(a.aCell.array[i]) - 1; if (c >= 41 && c <= 43 && a.aA.array[i] > 0.05) return c; } return -1; };
const at = (m, t, where = far, rain = 0) => { m.v.update(0.25, t, where, rain, cam, false); return cellOf(m.v); };

describe('pass 23 pure numbers', () => {
  it('stabs only near the end of its cycle', () => { expect(R.stabbing(3)).toBe(false); expect(R.stabbing(R.V23.stab + 0.5)).toBe(true); expect(R.stabbing(R.V23.every - 0.2)).toBe(false); });
  it('wants to stay in sun, leaves when she is near, returns only once she is well away', () => {
    expect(R.egretWant(20, 1, false)).toBe(1); expect(R.egretWant(3, 1, false)).toBe(0); expect(R.egretWant(6, 1, true)).toBe(0); expect(R.egretWant(10, 1, true)).toBe(1); expect(R.egretWant(20, 0.1, false)).toBe(0);
  });
  it('takes one slot on the high rung only', () => { expect(R.count23('high')).toBe(1); expect(R.count23('low')).toBe(0); expect(R.count23('lite')).toBe(0); });
});

describe('pass 23 on the Points', () => {
  it('takes the last slot: 140 on high, none on low', () => { const m = make(); expect(m.v.counts.small23).toBe(1); expect(m.v.counts.points).toBeLessThanOrEqual(140); const l = make({ tier: LOW }); expect(l.v.counts.small23).toBe(0); for (const x of [m, l]) x.v.dispose(); });
  it('by day it stands, stabs, flies off when she comes near and returns after she leaves; not in rain or at night', () => {
    const noon = tOfDay(3, 0.35); const m = make(); const base = noon - (noon % R.V23.every);
    expect(at(m, base + 4)).toBe(R.CELL23.stand); expect(at(m, base + R.V23.stab + 0.5)).toBe(R.CELL23.stab); expect(at(m, base + R.V23.every + 4)).toBe(R.CELL23.stand);
    let c = -1; for (let k = 1; k <= 3; k++) c = at(m, base + R.V23.every + 4 + k * 0.25, near); expect(c).toBe(R.CELL23.fly);
    let t = base + 2 * R.V23.every; for (let k = 0; k < 12; k++) at(m, t + k * 0.25, near); expect(at(m, t + 3.2, near)).toBe(-1);
    t += 4; for (let k = 0; k < 30; k++) at(m, t + k * 0.25, far); expect(at(m, t + 8, far)).toBe(R.CELL23.stand);
    expect(at(make(), base + 4, far, 1)).toBe(-1); expect(at(make(), tOfDay(3, 0.92))).toBe(-1);
    const low = make({ tier: LOW }); expect(at(low, base + 4)).toBe(-1);
    for (const x of [m, low]) x.v.dispose();
  });
  it('reduced motion: it stands there all day, no stab and no flight even beside it', () => {
    const noon = tOfDay(3, 0.35); const s = make({ reducedMotion: true }); const base = noon - (noon % R.V23.every);
    for (const c of [4, R.V23.stab + 0.5, 28]) { expect(at(s, base + c)).toBe(R.CELL23.stand); expect(at(s, base + c, near)).toBe(R.CELL23.stand); }
    s.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), far, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.3, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file', () => {
  it('pass 23 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty23.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
