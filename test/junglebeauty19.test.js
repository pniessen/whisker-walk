// Jungle Lodge beauty pass 19: the shed skin, the rare swinging monkey, the carried leaf of the ants. No clock is read by the module: the walk's seconds `t` arrive as arguments.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty19.js');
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
const swingK = () => { for (let k = 1; k < 400; k++) if (R.swingDay(k, 7)) return k; return -1; };

describe('pass 19 pure numbers', () => {
  it('a swing comes on about one midday in four and crosses once', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.swingDay(k, 7)) n++; expect(n).toBeGreaterThan(100); expect(n).toBeLessThan(220);
    let f = 0; for (let p = 0; p < 1; p += 0.0005) { const u = R.swingProgress(p, 5, 7); if (u >= 0) { f++; expect(u).toBeLessThan(1); expect(p).toBeGreaterThan(0.39); expect(p).toBeLessThan(0.6); } } expect(f).toBeGreaterThan(1);
  });
  it('the slot count is per rung', () => { expect(R.count19('high')).toBeGreaterThan(R.count19('lite')); expect(R.count19('low')).toBeGreaterThanOrEqual(R.count19('lite')); expect(R.count19('lite')).toBe(1); });
});

describe('pass 19 on the Points', () => {
  it('the Points grew by the slot count on each rung', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small19).toBe(R.count19(rung)); v.dispose(); }
  });
  it('the shed skin lies on the grass by day, dimmer in rain, gone at night, and does not glint under reduced motion', () => {
    const m = make(); expect(seen(m, R.CELL19.shed, tOfDay(2, 0.42), 2)).toBeGreaterThan(5);
    const n = make(); expect(seen(n, R.CELL19.shed, tOfDay(2, 0.92), 2)).toBe(0);
    const a = make(); a.v.update(0.1, tOfDay(2, 0.42), at, 0, cam, false); const s0 = slots(a.v, R.CELL19.shed)[0]; const dry = attrs(a.v).aA.array[s0]; a.v.update(0.1, tOfDay(2, 0.42) + 0.1, at, 1, cam, false); expect(attrs(a.v).aA.array[s0]).toBeLessThan(dry);
    const s = make({ reducedMotion: true }); const vals = new Set(); for (let t = 0; t < 30; t += 0.7) { s.v.update(0.7, tOfDay(2, 0.42) + t, at, 0, cam, false); vals.add(attrs(s.v).aA.array[s0]); } expect(vals.size).toBe(1);
    for (const x of [m, n, a, s]) x.v.dispose();
  });
  it('the monkey swings on a swing day at midday, dry; not on other days, in rain or under reduced motion', () => {
    const k = swingK(); const t0 = tOfDay(k, 0.4 + 0.12 * F.hash(k * 7 + 7 + 2)) - 0.3;
    const on = make(); expect(seen(on, R.CELL19.swing, t0, 6)).toBeGreaterThan(8);
    const wet = make(); expect(seen(wet, R.CELL19.swing, t0, 6, 1)).toBe(0);
    const still = make({ reducedMotion: true }); expect(seen(still, R.CELL19.swing, t0, 6)).toBe(0);
    let other = -1; for (let kk = 1; kk < 50; kk++) if (!R.swingDay(kk, 7)) { other = kk; break; }
    const no = make(); expect(seen(no, R.CELL19.swing, tOfDay(other, 0.46), 8)).toBe(0);
    for (const m of [on, wet, still, no]) m.v.dispose();
  });
  it('the ants carry the new leaf sprite', () => { const m = make(); m.v.update(0.1, tOfDay(2, 0.42), at, 0, cam, false); expect(slots(m.v, 37).length).toBeGreaterThanOrEqual(3); m.v.dispose(); });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.42, 0.79, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file', () => {
  it('pass 19 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty19.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
