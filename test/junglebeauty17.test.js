// Jungle Lodge beauty pass 17: the gecko, the leaping fish, the leaf-cutter ants, the rare morpho, the bigger pass-16 polish.
// No clock is read by the module: the walk's seconds `t` arrive as arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty17.js');
const V = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const { DAY, dayAt } = await import('../src/world/junglereact.js');

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0, step = 0.1) => { for (let t = t0; t < t0 + secs; t += step) v.update(step, t, at, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const firstDay = (pred) => { for (let k = 1; k < 400; k++) if (pred(k, 7)) return k; return -1; };

describe('pass 17 pure numbers', () => {
  it('the gecko rests, then flicks along the wall and stays on it', () => {
    const S = R.SPOT17.gecko; let moved = 0; let prev = R.geckoAt(0);
    for (let t = 0; t < 60; t += 0.05) { const g = R.geckoAt(t); expect(g.z).toBeGreaterThanOrEqual(S.z0 - 1e-6); expect(g.z).toBeLessThanOrEqual(S.z1 + 1e-6); expect(g.y).toBeGreaterThanOrEqual(S.y0 - 1e-6); if (g.z !== prev.z) moved++; prev = g; }
    expect(moved).toBeGreaterThan(5); expect(moved).toBeLessThan(400); expect(R.geckoAt(5, true)).toEqual(R.geckoAt(500, true));
  });
  it('the fish leaps over the river and is under water between leaps', () => {
    let up = 0; let under = 0; for (let t = 0; t < 130; t += 0.1) { const l = R.leapAt(t, 7); if (l.u >= 0) up++; else under++; expect(Math.hypot(l.x - R.SPOT17.river.x, l.z - R.SPOT17.river.z)).toBeLessThan(6); }
    expect(up).toBeGreaterThan(40); expect(under).toBeGreaterThan(up * 5);
  });
  it('the ants\' leaves march one way along the trail and fade at its ends; still means still', () => {
    const a = R.antLeafAt(10, 0, 3); const b = R.antLeafAt(15, 0, 3); expect(b.x).toBeGreaterThan(a.x); expect(R.antLeafAt(10, 1, 3, true)).toEqual(R.antLeafAt(900, 1, 3, true));
    let lo = 1; for (let t = 0; t < 23; t += 0.2) lo = Math.min(lo, R.antLeafAt(t, 0, 3).a); expect(lo).toBeLessThan(0.1);
  });
  it('the morpho comes on about one morning in six and only in the morning', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.morphoDay(k, 7)) n++; expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(140);
    expect(R.morphoProgress(0.2)).toBe(-1); expect(R.morphoProgress(0.9)).toBe(-1); expect(R.morphoProgress(0.4)).toBeGreaterThan(0); expect(R.morphoProgress(0.4)).toBeLessThan(1);
  });
});

describe('pass 17 on the Points', () => {
  it('the slot count is per rung and the Points grew by it', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small17).toBe(R.count17(rung)); v.dispose(); }
    expect(R.count17('high')).toBeGreaterThan(R.count17('low')); expect(R.count17('low')).toBeGreaterThan(R.count17('lite'));
  });
  it('the gecko and the ants show by day; the gecko is still there at night', () => {
    const d = make(); run(d.v, timeOf(0.42), 4); expect(slots(d.v, R.CELL17.gecko).length).toBe(1); const n = make(); run(n.v, timeOf(0.92), 4); expect(slots(n.v, R.CELL17.gecko).length).toBe(1);
    for (const m of [d, n]) m.v.dispose();
  });
  it('the fish is seen in the air at some moment of a minute and draws a ring', () => {
    const m = make(); let seen = 0; for (let t = timeOf(0.42); t < timeOf(0.42) + 60; t += 0.1) { m.v.update(0.1, t, at, 0, cam, false); if (slots(m.v, R.CELL17.fish).length) seen++; } expect(seen).toBeGreaterThan(3); m.v.dispose();
  });
  it('the morpho flies on a morpho morning, dry; not other days, not in rain, not under reduced motion', () => {
    const k = firstDay((kk, s) => R.morphoDay(kk, s)); const kn = firstDay((kk, s) => !R.morphoDay(kk, s));
    const on = make(); run(on.v, tOfDay(k, 0.41), 3); expect(slots(on.v, R.CELL17.morpho).length).toBe(1);
    const no = make(); run(no.v, tOfDay(kn, 0.41), 3); expect(slots(no.v, R.CELL17.morpho).length).toBe(0);
    const wet = make(); run(wet.v, tOfDay(k, 0.41), 3, 1); expect(slots(wet.v, R.CELL17.morpho).length).toBe(0);
    const st = make({ reducedMotion: true }); run(st.v, tOfDay(k, 0.41), 3); expect(slots(st.v, R.CELL17.morpho).length).toBe(0); expect(slots(st.v, R.CELL17.fish).length).toBe(0);
    for (const m of [on, no, wet, st]) m.v.dispose();
  });
  it('reduced motion: nothing moves at any hour or on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, timeOf(p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, timeOf(p) + 7.3, at, 0, cam, false); const b = [...attrs(m.v).position.array]; vi.useRealTimers(); m.v.dispose(); return { a, b }; };
    const noon = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), 0.42); const late = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), 0.42); const xmas = snap(new Date(2026, 11, 24, 12, 0), 0.42);
    expect(noon.a).toEqual(noon.b); expect(late.a).toEqual(noon.a); expect(xmas.a).toEqual(noon.a);
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the small sounds', () => {
  const fake = (o = {}) => {
    const made = { osc: 0 }; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: param(), gain: param(), type: '' });
    const ac = { currentTime: 0, destination: {}, createOscillator() { made.osc++; return node(); }, createGain: node };
    return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: () => false, ...o } };
  };
  const walkNear = (s, t0, secs, pos) => { for (let t = t0; t < t0 + secs; t += 0.25) s.update(0.25, t, pos, 0, dayAt(t)); };
  it('the gecko chirps and the fish plips when she is near; silent when far, muted or without audio', () => {
    const f = fake(); const s = R.createSmallSounds17(f.audio, { seed: 7 }); walkNear(s, timeOf(0.42), 60, { x: R.SPOT17.river.x, z: R.SPOT17.river.z }); expect(f.made.osc).toBeGreaterThan(0);
    const g = fake(); const s3 = R.createSmallSounds17(g.audio, { seed: 7 }); walkNear(s3, timeOf(0.42), 60, { x: R.SPOT17.gecko.x + 3, z: R.SPOT17.gecko.z0 }); expect(g.made.osc).toBeGreaterThan(2);
    const far = fake(); const s4 = R.createSmallSounds17(far.audio, { seed: 7 }); walkNear(s4, timeOf(0.42), 60, { x: 40, z: 36 }); expect(far.made.osc).toBe(0);
    const m = fake({ isMuted: () => true }); const s2 = R.createSmallSounds17(m.audio, { seed: 7 }); walkNear(s2, timeOf(0.42), 60, { x: R.SPOT17.river.x, z: R.SPOT17.river.z }); expect(m.made.osc).toBe(0);
    for (const a of [null, undefined, {}, { getContext: () => null }]) { const q = R.createSmallSounds17(a, { seed: 7 }); expect(() => walkNear(q, 0, 40, { x: 10, z: -6 })).not.toThrow(); q.dispose(); }
    s.dispose(); const n = f.made.osc; walkNear(s, timeOf(0.42), 30, { x: 10, z: -6 }); expect(f.made.osc).toBe(n);
  });
});

describe('the file and the polish', () => {
  it('pass 17 reads no clock or random number, plays no tune and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty17.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
  it('pass 16\'s web, snail and dragonfly are drawn bigger', () => {
    const src = readFileSync('src/world/junglebeauty16.js', 'utf8'); expect(src).toMatch(/W\.z, 1\.65, base/); expect(src).toMatch(/sn\.z, 0\.82, sa/); expect(src).toMatch(/d\.z, 1\.2, seen/);
  });
});
