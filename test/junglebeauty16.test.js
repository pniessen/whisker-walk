// Jungle Lodge beauty pass 16: the web, the snail, the dragonfly, the macaws' rare crossing, the relaxed rain gate, the bigger polish.
// No clock is read by the module: the walk's seconds `t` arrive as arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty16.js');
const R15 = await import('../src/world/junglebeauty15.js');
const V = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const { DAY, dayAt } = await import('../src/world/junglereact.js');

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }];
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs, now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0) => { for (let t = t0; t < t0 + secs; t += 0.1) v.update(0.1, t, at, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const firstDay = (pred) => { for (let k = 1; k < 200; k++) if (pred(k, 7)) return k; return -1; };

describe('pass 16 pure numbers', () => {
  it('the web sways in the draught, is still when asked; the dew is for dawn and a little for rain', () => {
    let m = 0; for (let t = 0; t < 13; t += 0.2) m = Math.max(m, Math.abs(R.webSway(t, false))); expect(m).toBeGreaterThan(0.03); expect(R.webSway(4, true)).toBe(0);
    expect(R.dewAt(dayAt(timeOf(0.08)))).toBeGreaterThan(0.8); expect(R.dewAt(dayAt(timeOf(0.45)))).toBeLessThan(0.1); expect(R.dewAt(dayAt(timeOf(0.45)), 1)).toBeGreaterThan(0.3);
    expect(R.glintAt(3, 0, 1, true)).toBe(R.glintAt(99, 0, 1, true)); expect(R.glintAt(3, 0, 0, false)).toBe(0);
  });
  it('the snail creeps one way, fades at the ends and stands still when asked', () => {
    const a = R.snailAt(10, false, 7); const b = R.snailAt(40, false, 7); expect(b.x).not.toBe(a.x); expect(R.snailAt(10, true, 7)).toEqual(R.snailAt(900, true, 7));
    let lo = 1; for (let t = 0; t < 91; t += 0.5) lo = Math.min(lo, R.snailAt(t, false, 7).a); expect(lo).toBeLessThan(0.1);
  });
  it('the dragonfly hovers then darts, over the river, by day only', () => {
    const d0 = R.dragonAt(0.2, 0); const d1 = R.dragonAt(0.2 + R.V16.dartEvery * 0.3, 0); expect(Math.hypot(d1.x - d0.x, d1.z - d0.z)).toBeLessThan(0.3);
    let far = 0; for (let t = 0; t < 40; t += 0.1) { const d = R.dragonAt(t, 0); far = Math.max(far, Math.hypot(d.x - R.SPOT.river.x, d.z - R.SPOT.river.z)); } expect(far).toBeLessThan(8);
    expect(R.dragonAt(7, 1, true)).toEqual(R.dragonAt(300, 1, true));
    expect(R.dragonSeen(dayAt(timeOf(0.42)))).toBeGreaterThan(0.8); expect(R.dragonSeen(dayAt(timeOf(0.92)))).toBeLessThan(0.1); expect(R.dragonSeen(dayAt(timeOf(0.42)), 1)).toBe(0);
  });
  it('the macaws cross on about one afternoon in five, in a short window', () => {
    let n = 0; for (let k = 0; k < 500; k++) if (R.macawDay(k, 7)) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130);
    expect(R.macawWindow(0.3)).toBe(0); expect(R.macawWindow(0.605)).toBe(1); expect(R.macawProgress(0.585)).toBe(0); expect(R.macawProgress(0.7)).toBe(1);
  });
  it('the relaxed rain gate only dims the parade and the sloth', () => {
    expect(R15.lightRainGate(0)).toBe(1); expect(R15.lightRainGate(1)).toBeGreaterThan(0.5); expect(R15.lightRainGate(1)).toBeLessThan(1);
  });
});

describe('pass 16 on the Points', () => {
  it('the slot count is per rung and the Points grew by it', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small).toBe(R.count16(rung)); v.dispose(); }
    expect(R.count16('high')).toBeGreaterThan(R.count16('low')); expect(R.count16('low')).toBeGreaterThan(R.count16('lite'));
  });
  it('the web, snail and dragonfly show by day; the dragonfly sleeps at night; dew glints at dawn', () => {
    const d = make(); run(d.v, timeOf(0.42), 3); expect(slots(d.v, R.CELL16.web).length).toBe(1); expect(slots(d.v, R.CELL16.dragonfly).length).toBeGreaterThan(0);
    const night = make(); run(night.v, timeOf(0.92), 3); expect(slots(night.v, R.CELL16.dragonfly).length).toBe(0); expect(slots(night.v, R.CELL16.web).length).toBe(1);
    const dawn = make(); run(dawn.v, timeOf(0.08), 3); expect(slots(dawn.v, 15).length).toBeGreaterThan(0);
    for (const m of [d, night, dawn]) m.v.dispose();
  });
  it('the snail is seen on some of its crawl', () => {
    const m = make(); let seen = 0; for (let t = 0; t < 90; t += 6) { run(m.v, timeOf(0.42) + t, 0.2); if (slots(m.v, R.CELL16.snail).length) seen++; } expect(seen).toBeGreaterThan(5); m.v.dispose();
  });
  it('the macaws cross on a macaw day in the afternoon, dry; not other days, not in rain; not under reduced motion', () => {
    const k = firstDay((kk, s) => R.macawDay(kk, s)); const kn = firstDay((kk, s) => !R.macawDay(kk, s));
    const high = (m) => slots(m.v, 7).filter((i) => attrs(m.v).position.array[i * 3 + 1] > 2);
    const on = make(); run(on.v, tOfDay(k, 0.6), 4); expect(high(on).length).toBeGreaterThan(0);
    const no = make(); run(no.v, tOfDay(kn, 0.6), 4); expect(high(no).length).toBe(0);
    const wet = make(); run(wet.v, tOfDay(k, 0.6), 4, 1); expect(high(wet).length).toBe(0);
    const st = make({ reducedMotion: true }); run(st.v, tOfDay(k, 0.6), 4); expect(high(st).length).toBe(0);
    for (const m of [on, no, wet, st]) m.v.dispose();
  });
  it('the parade and the sloth are far more often seen now: a shower only dims them', () => {
    const k = firstDay((kk, s) => R15.paradeDay(kk, s)); const m = make(); run(m.v, tOfDay(k, 0.8), 6, 1);
    const a = attrs(m.v); const i = slots(m.v, 18)[0]; expect(i).toBeDefined(); expect(a.aA.array[i]).toBeLessThan(0.7); m.v.dispose();
    const d = make(); run(d.v, tOfDay(k, 0.8), 6, 0); expect(attrs(d.v).aA.array[slots(d.v, 18)[0]]).toBeGreaterThan(a.aA.array[i]); d.v.dispose();
  });
  it('reduced motion: nothing moves at any hour or on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); const n = m.v.counts.points ?? attrs(m.v).position.count; m.v.update(0.1, timeOf(p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, timeOf(p) + 7.3, at, 0, cam, false); const b = [...attrs(m.v).position.array]; vi.useRealTimers(); m.v.dispose(); void n; return { a, b }; };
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
  it('the macaws call once as they cross and a dragonfly buzzes when she is near; silent without audio or muted', () => {
    const k = firstDay((kk, s) => R.macawDay(kk, s));
    const f = fake(); const s = R.createSmallSounds(f.audio, { seed: 7 }); for (let t = tOfDay(k, 0.58); t < tOfDay(k, 0.64); t += 0.25) s.update(0.25, t, { x: R.SPOT.river.x, z: R.SPOT.river.z }, 0, dayAt(t)); expect(f.made.osc).toBeGreaterThan(2);
    const m = fake({ isMuted: () => true }); const s2 = R.createSmallSounds(m.audio, { seed: 7 }); for (let t = tOfDay(k, 0.58); t < tOfDay(k, 0.64); t += 0.25) s2.update(0.25, t, { x: 10, z: -6 }, 0, dayAt(t)); expect(m.made.osc).toBe(0);
    for (const a of [null, undefined, {}, { getContext: () => null }]) { const q = R.createSmallSounds(a, { seed: 7 }); expect(() => { for (let t = 0; t < 30; t += 0.5) q.update(0.5, t, { x: 10, z: -6 }, 0, dayAt(t)); }).not.toThrow(); q.dispose(); }
    s.dispose(); const n = f.made.osc; s.update(0.25, tOfDay(k, 0.6), at, 0, dayAt(tOfDay(k, 0.6))); expect(f.made.osc).toBe(n);
  });
  it('the accents are quieter when the beds are loud', () => {
    const gains = []; const mk = () => { const param = (g) => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { g.push(v); } }); const node = () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: param([]), gain: param(gains), type: '' }); return { getContext: () => ({ currentTime: 0, destination: {}, createOscillator: node, createGain: node }), getMaster: () => ({}), isMuted: () => false }; };
    const k = firstDay((kk, s) => R.macawDay(kk, s)); const peak = (beds) => { gains.length = 0; const s = R.createSmallSounds(mk(), { seed: 7, beds }); for (let t = tOfDay(k, 0.58); t < tOfDay(k, 0.64); t += 0.25) s.update(0.25, t, { x: 0, z: 0 }, 0, dayAt(t)); return Math.max(...gains); };
    expect(peak({ levels: { a: 1, b: 1 } })).toBeLessThan(peak(null));
  });
});

describe('the file and the polish', () => {
  it('pass 16 reads no clock or random number and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty16.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
  it('pass 15\'s clock, journal, steam, sloth and lanterns are drawn bigger', () => {
    const src = readFileSync('src/world/junglebeauty15.js', 'utf8'); expect(src).toMatch(/C0\.z, 1\.1, base/); expect(src).toMatch(/Pg\.z, 0\.92, base/); expect(src).toMatch(/S\.z, 2\.4, sp\.on/); expect(src).toMatch(/y, z, 1\.6, a \* 0\.95/);
    expect(R15.puffAt(0, 0.5, true)[2]).toBeGreaterThan(0.3);
  });
});
