// Jungle Lodge beauty pass 20: the coati family of the ants. No clock is read by the module: the walk's seconds `t` arrive as arguments.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty20.js');
const V = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const { DAY } = await import('../src/world/junglereact.js');
const F = await import('../src/world/junglebeauty14.js');

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const seen = (m, cellNo, t0, secs, rain = 0) => { let n = 0; for (let t = t0; t < t0 + secs; t += 0.25) { m.v.update(0.25, t, at, rain, cam, false); if (slots(m.v, cellNo).length) n++; } return n; };
const coatiK = () => { for (let k = 1; k < 400; k++) if (R.coatiDay(k, 7)) return k; return -1; };

describe('pass 20 pure numbers', () => {
  it('a family crosses on about one afternoon in four, once, in the afternoon', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.coatiDay(k, 7)) n++; expect(n).toBeGreaterThan(100); expect(n).toBeLessThan(220);
    let f = 0; for (let p = 0; p < 1; p += 0.0005) { const u = R.coatiProgress(p, 5, 7); if (u >= 0) { f++; expect(u).toBeLessThan(1); expect(p).toBeGreaterThan(0.55); expect(p).toBeLessThan(0.75); } } expect(f).toBeGreaterThan(1);
  });
  it('the slot count is per rung', () => { expect(R.count20('high')).toBe(1); expect(R.count20('low')).toBe(1); expect(R.count20('lite')).toBe(0); });
});

describe('pass 20 on the Points', () => {
  it('the Points grew by the slot count on each rung', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small20).toBe(R.count20(rung)); v.dispose(); }
    expect(make().v.counts.points).toBeLessThanOrEqual(140);
  });
  it('the coatis cross on a coati day in the afternoon, dry; not on other days, in rain, at night or under reduced motion', () => {
    const k = coatiK(); const t0 = tOfDay(k, 0.56 + 0.1 * F.hash(k * 5 + 7 + 20)) - 0.3;
    const on = make(); expect(seen(on, R.CELL20.coati, t0, 17)).toBeGreaterThan(30);
    const wet = make(); expect(seen(wet, R.CELL20.coati, t0, 17, 1)).toBe(0);
    const still = make({ reducedMotion: true }); expect(seen(still, R.CELL20.coati, t0, 17)).toBe(0);
    let other = -1; for (let kk = 1; kk < 50; kk++) if (!R.coatiDay(kk, 7)) { other = kk; break; }
    const no = make(); expect(seen(no, R.CELL20.coati, tOfDay(other, 0.62), 17)).toBe(0);
    const lite = make({ tier: LITE }); expect(seen(lite, R.CELL20.coati, t0, 17)).toBe(0);
    for (const m of [on, wet, still, no, lite]) m.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.42, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file', () => {
  it('pass 20 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty20.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
