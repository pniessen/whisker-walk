// Jungle Lodge beauty pass 18: the dusk bat, the drifting leaf, the rare shooting star, the bigger greener ants' leaves, the shared note.
// No clock is read by the module: the walk's seconds `t` arrive as arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty18.js');
const V = await import('../src/world/junglebeauty13.js');
const F = await import('../src/world/junglebeauty14.js');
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
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0, step = 0.1) => { for (let t = t0; t < t0 + secs; t += step) v.update(step, t, at, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const high = (v) => slots(v, 15).filter((i) => attrs(v).position.array[i * 3 + 1] > 2.9).length; // the star's sparkle rides above the dew and chime glints
const seen = (m, cellNo, t0, secs) => { let n = 0; for (let t = t0; t < t0 + secs; t += 0.25) { m.v.update(0.25, t, at, 0, cam, false); if (cellNo === 15 ? high(m.v) : slots(m.v, cellNo).length) n++; } return n; };
const starDay = () => { for (let k = 1; k < 400; k++) if (R.starNight(k, 7)) return k; return -1; };

describe('pass 18 pure numbers', () => {
  it('the shooting star comes on about one night in five and flies once, deep in the night', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.starNight(k, 7)) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(200);
    let flying = 0; for (let p = 0; p < 1; p += 0.0005) { const u = R.starProgress(p, 5, 7); if (u >= 0) { flying++; expect(u).toBeLessThan(1); expect(p).toBeGreaterThan(0.92); } }
    expect(flying).toBeGreaterThan(1); expect(flying).toBeLessThan(10);
  });
  it('the leaf drifts one way along the river by the log bridge and fades at both ends', () => {
    const a = R.leafAt(10); const b = R.leafAt(20); expect(b.x).toBeGreaterThan(a.x); expect(Math.abs(a.z - b.z)).toBeLessThan(2);
    for (let t = 0; t < 100; t += 0.5) expect(Math.abs(R.leafAt(t).x - 10)).toBeLessThan(9);
  });
  it('the slot count is per rung', () => { expect(R.count18('high')).toBeGreaterThan(R.count18('low')); expect(R.count18('low')).toBeGreaterThan(R.count18('lite')); });
});

describe('pass 18 on the Points', () => {
  it('the Points grew by the slot count on each rung', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small18).toBe(R.count18(rung)); v.dispose(); }
  });
  it('the bat flits at dusk, not at noon, not in rain, not under reduced motion', () => {
    const d = make(); expect(seen(d, R.CELL18.bat, tOfDay(2, 0.79), 14)).toBeGreaterThan(3);
    const n = make(); expect(seen(n, R.CELL18.bat, tOfDay(2, 0.42), 14)).toBe(0);
    const w = make(); let wet = 0; for (let t = tOfDay(2, 0.79); t < tOfDay(2, 0.79) + 14; t += 0.25) { w.v.update(0.25, t, at, 1, cam, false); wet += slots(w.v, R.CELL18.bat).length; } expect(wet).toBe(0);
    const s = make({ reducedMotion: true }); expect(seen(s, R.CELL18.bat, tOfDay(2, 0.79), 14)).toBe(0);
    for (const m of [d, n, w, s]) m.v.dispose();
  });
  it('the leaf is on the river by day and does not drift under reduced motion', () => {
    const m = make(); const t = tOfDay(2, 0.4) + 20; run(m.v, t - 1, 1); const l = R.leafAt(t - 0.1); const a = attrs(m.v); let found = 0;
    for (const i of slots(m.v, 17)) if (Math.abs(a.position.array[i * 3] - l.x) < 0.6) found++; expect(found).toBe(1);
    const s = make({ reducedMotion: true }); run(s.v, t - 1, 1); let still = 0; for (const i of slots(s.v, 17)) if (Math.abs(attrs(s.v).position.array[i * 3] - l.x) < 0.6 && attrs(s.v).position.array[i * 3 + 1] < 0.5) still++; expect(still).toBe(0);
    m.v.dispose(); s.v.dispose();
  });
  it('the shooting star streaks on a star night, dry and deep in the night; not on other nights, in rain or under reduced motion', () => {
    const k = starDay(); const sp = 0.93 + 0.04 * (F.hash(k * 5 + 7 + 1)); const t0 = tOfDay(k, sp) - 0.2;
    const on = make(); expect(seen(on, 15, t0, 1.6)).toBeGreaterThan(0);
    const wet = make(); let w = 0; for (let t = t0; t < t0 + 1.6; t += 0.25) { wet.v.update(0.25, t, at, 1, cam, false); w += high(wet.v); } expect(w).toBe(0);
    const still = make({ reducedMotion: true }); expect(seen(still, 15, t0, 1.6)).toBe(0);
    let other = -1; for (let kk = 1; kk < 50; kk++) if (!R.starNight(kk, 7)) { other = kk; break; }
    const no = make(); expect(seen(no, 15, tOfDay(other, sp) - 0.2, 1.6)).toBe(0);
    for (const m of [on, wet, still, no]) m.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock (the date and the clock are never read)', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, tOfDay(3, p) + 7.3, at, 0, cam, false); const b = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return { a, b }; };
    for (const p of [0.42, 0.79, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); const y = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p); const z = snap(new Date(2026, 11, 24, 12, 0), p); expect(y.a).toEqual(x.a); expect(z.a).toEqual(x.a); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file, the polish and the shared note', () => {
  it('pass 18 reads no clock or random number, makes no sound, plays no tune and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty18.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
  it('the ants\' leaves are drawn bigger and greener', () => {
    const src = readFileSync('src/world/junglebeauty17.js', 'utf8'); expect(src).toMatch(/an\.z, 1\.7, a, cell\.carry/); expect(src).toMatch(/0x4fae2c/);
  });
  it('passes 14-17 share one note and one sound gate', () => {
    expect(readFileSync('src/world/junglebeauty14.js', 'utf8')).toMatch(/export function note\(/);
    for (const f of ['15', '16', '17']) expect(readFileSync(`src/world/junglebeauty${f}.js`, 'utf8')).not.toMatch(/createOscillator/);
  });
});
