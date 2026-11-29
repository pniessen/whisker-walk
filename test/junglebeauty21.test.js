// Jungle Lodge beauty pass 21: the sunning turtle. No clock is read by the module: the walk's seconds `t` arrive as arguments.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty21.js');
const V = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const { DAY } = await import('../src/world/junglereact.js');

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const far = { x: 0, z: 29 }; const near = { x: R.V21.x, z: R.V21.z + 2 };
const shown = (v) => { const a = attrs(v); let n = 0; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === R.CELL21.turtle && a.aA.array[i] > 0.05) n++; return n; };
const run = (m, t0, secs, at, rain = 0) => { for (let t = t0; t < t0 + secs; t += 0.25) m.v.update(0.25, t, at, rain, cam, false); return shown(m.v); };

describe('pass 21 pure numbers', () => {
  it('the turtle wants to bask in the sun when she is far and to go when she is near, in the dark or has been near', () => {
    expect(R.turtleWant(20, 1, false)).toBe(1); expect(R.turtleWant(2, 1, false)).toBe(0); expect(R.turtleWant(6, 1, true)).toBe(0); expect(R.turtleWant(8, 1, true)).toBe(1); expect(R.turtleWant(20, 0.1, false)).toBe(0);
  });
  it('the slot count is per rung', () => { expect(R.count21('high')).toBe(1); expect(R.count21('low')).toBe(1); expect(R.count21('lite')).toBe(0); });
});

describe('pass 21 on the Points', () => {
  it('the Points grew by the slot count on each rung and stay under the cap', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small21).toBe(R.count21(rung)); v.dispose(); }
    expect(make().v.counts.points).toBeLessThanOrEqual(140);
  });
  it('basks by day when she is far, slides off when she comes near, comes back after she leaves; not in rain or at night', () => {
    const m = make(); const noon = tOfDay(3, 0.35);
    expect(run(m, noon, 4, far)).toBe(1);
    expect(run(m, noon + 4, 3, near)).toBe(0);
    expect(run(m, noon + 7, 2, { x: R.V21.x, z: R.V21.z + 6 })).toBe(0); // not yet: she has to go well away
    expect(run(m, noon + 9, 4, far)).toBe(1);
    const wet = make(); expect(run(wet, noon, 4, far, 1)).toBe(0);
    const night = make(); expect(run(night, tOfDay(3, 0.92), 4, far)).toBe(0);
    const lite = make({ tier: LITE }); expect(run(lite, noon, 4, far)).toBe(0);
    for (const x of [m, wet, night, lite]) x.v.dispose();
  });
  it('it eases off over about a second, but under reduced motion it is simply there or not', () => {
    const noon = tOfDay(3, 0.35); const m = make(); run(m, noon, 4, far); m.v.update(0.25, noon + 4.25, near, 0, cam, false); const mid = attrs(m.v).aA.array.slice().filter((a) => a > 0.05 && a < 0.95).length;
    expect(mid).toBeGreaterThan(0);
    const s = make({ reducedMotion: true }); run(s, noon, 4, far); s.v.update(0.25, noon + 4.25, near, 0, cam, false); expect(shown(s.v)).toBe(0);
    m.v.dispose(); s.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), far, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.3, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file', () => {
  it('pass 21 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty21.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
