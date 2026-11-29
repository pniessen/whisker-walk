// Jungle Lodge beauty pass 15: sound beds that follow her, the lodge's rooms alive, the lantern parade, the sleepy sloth, the bigger leaves and fungus.
// No clock is read by the module: the walk's seconds `t` and the date `now` are arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/junglebeauty15.js');
const V = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const P = await import('../src/world/jungleplan.js');
const { DAY, dayAt } = await import('../src/world/junglereact.js');

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }, { x: 7, y: 0, z: 8, shown: 1 }];
const D = (m, d) => new Date(2026, m - 1, d, 12, 0, 0);
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs, now: D(6, 10), seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0, who = at) => { for (let t = t0; t < t0 + secs; t += 0.1) v.update(0.1, t, who, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const firstDay = (pred, seed = 7) => { for (let k = 1; k < 200; k++) if (pred(k, seed)) return k; return -1; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;

describe('the rooms\' pure motions', () => {
  it('the draught breathes once every thirteen seconds and is still when asked', () => {
    let peak = 0; for (let t = 0; t < 13; t += 0.1) peak = Math.max(peak, R.draughtAt(t)); expect(peak).toBeGreaterThan(0.95);
    expect(R.draughtAt(0)).toBe(0); expect(R.draughtAt(7.5)).toBeCloseTo(0, 9); expect(R.draughtAt(3.8, true)).toBe(0); expect(R.draughtAt(3.8 + 13)).toBeCloseTo(R.draughtAt(3.8), 9);
    expect(R.draughtKey(2.1)).not.toBe(R.draughtKey(1.9)); expect(R.draughtKey(2.1)).toBe(R.draughtKey(14.5));
  });
  it('the lamp sways more in the draught; the pendulum ticks each second; the cushion rocks; all still when still', () => {
    let calm = 0; let gust = 0; for (let t = 0; t < 6.3; t += 0.05) { calm = Math.max(calm, Math.abs(R.lampSway(t + 6, false))); } for (let t = 2; t < 5.5; t += 0.05) gust = Math.max(gust, Math.abs(R.lampSway(t, false)));
    expect(gust).toBeGreaterThan(0.05); expect(calm).toBeLessThan(0.04); expect(R.lampSway(3, true)).toBe(0); expect(R.pendulumAt(0.5, true)).toBe(0); expect(R.rockAt(2, true)).toEqual([0, 0]);
    expect(R.pendulumAt(0.5, false)).toBeCloseTo(0.095, 6); expect(R.pendulumAt(1.5, false)).toBeCloseTo(-0.095, 6); expect(Math.abs(R.rockAt(1, false)[0])).toBeGreaterThan(0.05);
  });
  it('a puff rises, grows and fades; the page turns during the draught and rests otherwise', () => {
    const a = R.puffAt(0, 0.1, false); let top = 0; for (let t = 0; t < 4; t += 0.2) top = Math.max(top, R.puffAt(t, 0.1, false)[1]); expect(top).toBeGreaterThan(0.8); expect(a[3]).toBeGreaterThanOrEqual(0); expect(R.puffAt(0, 0.1, true)).toEqual(R.puffAt(9, 0.1, true));
    expect(R.pageTurn(0.5, false)[3]).toBe(0); expect(R.pageTurn(3.5, false)[3]).toBeGreaterThan(0.5); expect(R.pageTurn(3.5, true)[3]).toBe(0);
    expect(R.pageTurn(2.5, false)[0]).toBeGreaterThan(R.pageTurn(4.4, false)[0]);
  });
});

describe('the surprises\' pure numbers', () => {
  it('a parade on about one dusk in five, a sloth on about one day in three, both from the walk\'s seed', () => {
    let a = 0; let b = 0; for (let k = 0; k < 500; k++) { if (R.paradeDay(k, 7)) a++; if (R.slothDay(k, 7)) b++; } expect(a).toBeGreaterThan(70); expect(a).toBeLessThan(150); expect(b).toBeGreaterThan(130); expect(b).toBeLessThan(210);
    expect(R.paradeDay(5, 7)).toBe(R.paradeDay(5, 7));
  });
  it('the parade is a dusk window; the sloth comes down over a minute and only ever down', () => {
    expect(R.paradeWindow(0.5)).toBe(0); expect(R.paradeWindow(0.84)).toBe(1); expect(R.paradeWindow(0.97)).toBe(0); expect(R.paradeProgress(0.77)).toBe(0); expect(R.paradeProgress(0.95)).toBe(1);
    let prev = -1; for (let p = 0.32; p < 0.33 + R.V15.descent / DAY; p += 0.0005) { const u = R.slothPlan(p).u; expect(u).toBeGreaterThanOrEqual(prev - 1e-9); prev = u; }
    expect(R.slothPlan(0.32).u).toBeCloseTo(0, 2); expect(R.slothPlan(0.32 + R.V15.descent / DAY).u).toBeCloseTo(1, 2); expect(R.slothPlan(0.1).on).toBe(0); expect(R.slothPlan(0.8).on).toBe(0); expect(R.slothPlan(0.4, true).u).toBe(0.5);
  });
  it('the sloth\'s trunk is a tall tree in front of the way in, not the toucan\'s or the other sloth\'s', () => {
    const s = R.slothSite([{ x: 7.7, z: 20.1 }, { x: 8.7, z: 15.8 }]); expect(s.hi).toBeGreaterThan(s.lo + 3); expect(s.z).toBeLessThan(P.JUNGLE_SPAWN.z - 3);
    expect(Math.hypot(s.x - 7.7, s.z - 20.1)).toBeGreaterThan(3); expect(Math.hypot(s.x - 8.7, s.z - 15.8)).toBeGreaterThan(3);
  });
});

describe('the rooms alive on the Points', () => {
  it('the count of slots is the same for the rung on every walk, and the Points grew by it', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.room).toBe(R.slotCount(rung)); expect(R.slotCount(rung)).toBeGreaterThan(8); v.dispose(); }
    expect(R.slotCount('high')).toBeGreaterThan(R.slotCount('low')); expect(R.slotCount('low')).toBeGreaterThan(R.slotCount('lite'));
  });
  it('the lamp, stove, clock, cushion and journal show by day and night; the steam rises', () => {
    for (const p of [0.3, 0.42, 0.84, 0.97]) { const { v } = make(); run(v, timeOf(p), 3); for (const c of [R.CELL15.lamp, R.CELL15.stove, R.CELL15.bundle, R.CELL15.clock, R.CELL15.herbs, R.CELL15.pend, R.CELL15.page]) expect(slots(v, c).length, `cell ${c} at ${p}`).toBeGreaterThan(0); v.dispose(); }
    const { v } = make(); run(v, timeOf(0.42), 2); const y0 = attrs(v).position.array[slots(v, 10).find((i) => attrs(v).position.array[i * 3 + 1] > 0 && Math.abs(attrs(v).position.array[i * 3] - R.ROOM.stove.x) < 1) * 3 + 1]; expect(y0).toBeGreaterThan(R.ROOM.stove.y);
  });
  it('the lamp swings and the pendulum moves while the walk runs; under reduced motion nothing moves at any hour', () => {
    const { v } = make(); const il = slots(v, R.CELL15.lamp); run(v, timeOf(0.42), 1); const i = slots(v, R.CELL15.lamp)[0]; const xs = []; for (let t = 0; t < 3; t += 0.25) { v.update(0.1, timeOf(0.42) + 20 + t, at, 0, cam, false); xs.push(attrs(v).position.array[i * 3]); } expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.01); void il; v.dispose();
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, timeOf(p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, timeOf(p) + 6.2, at, 0, cam, false); const b = [...attrs(m.v).position.array]; vi.useRealTimers(); m.v.dispose(); return { a, b }; };
    const noon = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), 0.42); const nine = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), 0.42); const xmas = snap(new Date(2026, 11, 24, 12, 0), 0.42);
    const room = (r) => { const n = attrs(make({ reducedMotion: true }).v).position.count; return { a: r.a.slice(0, n * 3), b: r.b.slice(0, n * 3) }; };
    expect(room(noon).a).toEqual(room(noon).b); expect(nine.a).toEqual(noon.a); expect(xmas.a).toEqual(noon.a);
  });
  it('a dry parade day shows the lanterns at dusk and not by day; a none-day hides them (rain only dims them, pass 16); reduced motion stands still', () => {
    const k = firstDay((kk, s) => R.paradeDay(kk, s)); const kn = firstDay((kk, s) => !R.paradeDay(kk, s));
    const on = make(); run(on.v, tOfDay(k, 0.8), 6); expect(slots(on.v, 18).length).toBeGreaterThan(2); expect(slots(on.v, 9).length).toBeGreaterThan(2);
    const day = make(); run(day.v, tOfDay(k, 0.42), 6); const dayLan = slots(day.v, 18).filter((i) => attrs(day.v).position.array[i * 3 + 1] > -10).length; expect(dayLan).toBe(0);
    const wet = make(); run(wet.v, tOfDay(k, 0.84), 6, 1); expect(slots(wet.v, 18).length).toBeGreaterThan(2); /* pass 16: a shower only dims the parade */
    const no = make(); run(no.v, tOfDay(kn, 0.84), 6); expect(slots(no.v, 18).length).toBe(0);
    const r = make({ reducedMotion: true }); run(r.v, tOfDay(k, 0.8), 2); const a = [...attrs(r.v).position.array]; run(r.v, tOfDay(k, 0.8) + 2, 5); expect([...attrs(r.v).position.array]).toEqual(a); expect(slots(r.v, 18).length).toBeGreaterThan(2);
    for (const m of [on, day, wet, no, r]) m.v.dispose();
  });
  it('the sloth: on a sloth day it climbs down over a minute, rests low, is gone by evening; none on other days; in rain it shows dimmer', () => {
    const k = firstDay((kk, s) => R.slothDay(kk, s)); const kn = firstDay((kk, s) => !R.slothDay(kk, s));
    const m = make(); const y = (t) => { run(m.v, t, 1.2); const i = slots(m.v, R.CELL15.sloth)[0]; return i === undefined ? null : attrs(m.v).position.array[i * 3 + 1]; };
    const a = y(tOfDay(k, 0.325)); const b = y(tOfDay(k, 0.325) + 30); const c = y(tOfDay(k, 0.325) + 70);
    expect(a).not.toBe(null); expect(b).not.toBe(null); expect(c).not.toBe(null); expect(a).toBeGreaterThan(b); expect(b).toBeGreaterThan(c);
    expect(y(tOfDay(k, 0.8))).toBe(null);
    const n = make(); run(n.v, tOfDay(kn, 0.4), 3); expect(slots(n.v, R.CELL15.sloth).length).toBe(0);
    const w = make(); run(w.v, tOfDay(k, 0.4), 3, 1); expect(slots(w.v, R.CELL15.sloth).length).toBe(1); /* pass 16: a shower only dims the sloth */
    const s = make({ reducedMotion: true }); run(s.v, tOfDay(k, 0.4), 2); expect(slots(s.v, R.CELL15.sloth).length).toBe(1); const p0 = attrs(s.v).position.array[slots(s.v, R.CELL15.sloth)[0] * 3 + 1]; run(s.v, tOfDay(k, 0.4) + 2, 20); expect(attrs(s.v).position.array[slots(s.v, R.CELL15.sloth)[0] * 3 + 1]).toBe(p0);
    for (const q of [m, n, w, s]) q.v.dispose();
  });
  it('the polish: the landing leaves, the fungus glow and the dusk fireflies are bigger than pass 14\'s', () => {
    const src = readFileSync('src/world/junglebeauty13.js', 'utf8'); expect(src).toMatch(/st\.landZ \+ Math\.sin\(a0\)[^;]*, 1\.2,/); expect(src).toMatch(/1\.9 \+ 0\.8 \* g/); expect(src).toMatch(/2\.0 \* far/);
  });
  it('dispose takes the Points away and nothing leaks', () => { const { sc, v } = make(); expect(sc.children.length).toBeGreaterThan(0); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the sound beds', () => {
  it('the ceiling scales levels that add to more than one; below it nothing changes', () => {
    const c = R.capBeds({ a: 0.9, b: 0.9, c: 0.6 }); expect(c.a + c.b + c.c).toBeCloseTo(1, 9); expect(c.a).toBeCloseTo(0.9 / 2.4, 9);
    expect(R.capBeds({ a: 0.2, b: 0.3 })).toEqual({ a: 0.2, b: 0.3 }); expect(R.capBeds({ a: -1, b: 0.5 }).a).toBe(0);
  });
  it('the beds follow where she stands: the river by the river, the rumble toward the river\'s head, the lodge\'s sounds on the veranda, the insects by day', () => {
    const noon = dayAt(timeOf(0.42)); const night = dayAt(timeOf(0.95));
    const riverAt = (x) => ({ x, z: P.RIVER_PATH.find((p) => p[0] >= x)?.[1] ?? -8 });
    const onRiver = R.bedTargets(0, -6.5, noon); const away = R.bedTargets(0, 32, noon); expect(onRiver.river).toBeGreaterThan(away.river + 0.4);
    const head = R.bedTargets(R.FALLS.x + 3, R.FALLS.z, noon); expect(head.falls).toBeGreaterThan(R.bedTargets(30, 30, noon).falls + 0.3); void riverAt;
    const porch = R.bedTargets(R.ROOM.hear.x, R.ROOM.hear.z, noon); expect(porch.room).toBeGreaterThan(0.9); expect(R.bedTargets(20, 30, noon).room).toBe(0); expect(porch.creaks).toBeGreaterThan(R.bedTargets(20, 30, noon).creaks);
    expect(R.bedTargets(0, 30, noon).insects).toBeGreaterThan(R.bedTargets(0, 30, night).insects); expect(R.bedTargets(0, 30, noon).insects).toBeGreaterThan(R.bedTargets(0, 30, noon, 1).insects);
    for (const k of R.BEDS) { expect(onRiver[k]).toBeGreaterThanOrEqual(0); expect(onRiver[k]).toBeLessThanOrEqual(1.3); }
  });
  const fake = (o = {}) => {
    const made = { osc: 0, src: 0, gains: [] }; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; made.last = v; } });
    const node = () => ({ connect: () => {}, disconnect: () => {}, start: () => {}, stop() { made.stopped = (made.stopped ?? 0) + 1; }, frequency: param(), gain: param(), Q: param(), type: '', loop: false, buffer: null });
    const ac = { currentTime: 0, sampleRate: 8000, destination: {}, state: 'running', createOscillator() { made.osc++; return node(); }, createGain() { const g = node(); made.gains.push(g); return g; }, createBufferSource() { made.src++; return node(); }, createBiquadFilter: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
    return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: () => false, ...o } };
  };
  it('they are silent without an audio object, with a stub, or when muted; the context is never asked for when muted', () => {
    const ask = vi.fn(); for (const a of [null, undefined, {}, { getContext: () => null }, { getContext: ask, isMuted: () => true }]) { const b = R.createRoomBeds(a, { dayAt }); expect(() => { for (let t = 0; t < 40; t += 0.5) b.update(0.5, timeOf(0.42) + t, { x: -6, z: 17 }, 0); }).not.toThrow(); b.dispose(); }
    expect(ask).not.toHaveBeenCalled();
    const f = fake({ isMuted: () => true }); const b = R.createRoomBeds(f.audio, { dayAt }); for (let t = 0; t < 40; t += 0.5) b.update(0.5, timeOf(0.42) + t, { x: -6, z: 17 }, 0); expect(f.made.osc).toBe(0); expect(f.made.src).toBe(0);
  });
  it('on the veranda they play the clock, the kettle, the rustle and the creaks, through the walk\'s voice gate when it has one', () => {
    const f = fake(); const gated = []; const voice = { ambient: (fn) => { gated.push(1); fn(); return true; } }; const b = R.createRoomBeds(f.audio, { voice, dayAt });
    for (let t = 0; t < 60; t += 0.25) b.update(0.25, timeOf(0.42) + t, { x: -6, z: 17 }, 0);
    expect(f.made.osc).toBeGreaterThan(30); expect(gated.length).toBeGreaterThan(30); expect(b.on).toBe(true); expect(f.made.src).toBe(1);
    b.dispose(); expect(f.made.stopped).toBeGreaterThan(0); const n = f.made.osc; for (let t = 60; t < 70; t += 0.25) b.update(0.25, timeOf(0.42) + t, { x: -6, z: 17 }, 0); expect(f.made.osc).toBe(n);
  });
  it('the levels cross-fade slowly (not a jump) and stay under the one ceiling', () => {
    const f = fake(); const b = R.createRoomBeds(f.audio, { dayAt }); b.update(0.1, timeOf(0.42), { x: -6, z: 17 }, 0); const l0 = b.levels.room; b.update(0.1, timeOf(0.42) + 0.1, { x: 20, z: 30 }, 0); expect(b.levels.room).toBeGreaterThan(l0 * 0.9);
    for (let t = 0; t < 20; t += 0.1) b.update(0.1, timeOf(0.42) + 1 + t, { x: 20, z: 30 }, 0); expect(b.levels.room).toBeLessThan(0.05);
    const share = R.capBeds(b.levels); expect(Object.values(share).reduce((a, c) => a + c, 0)).toBeLessThanOrEqual(1 + 1e-9);
  });
  it('the sounds are quiet notes: each returns whether it sounded and is silent when muted', () => {
    for (const name of Object.keys(R.SOUNDS)) { const f = fake(); expect(R.SOUNDS[name](f.audio, 3, 0.8), name).toBe(true); expect(f.made.osc).toBeGreaterThan(0); expect(R.SOUNDS[name](null, 3, 0.8)).toBe(false); expect(R.SOUNDS[name]({ getContext: () => ({}), isMuted: () => true }, 1, 1)).toBe(false); }
  });
  it('it behaves the same on any system clock (12:00, 22:00, 24 December) because it reads none', () => {
    const play = (clock) => { vi.useFakeTimers(); vi.setSystemTime(clock); const f = fake(); const b = R.createRoomBeds(f.audio, { dayAt }); for (let t = 0; t < 30; t += 0.25) b.update(0.25, timeOf(0.42) + t, { x: -6, z: 17 }, 0); vi.useRealTimers(); return f.made.osc; };
    const a = play(new Date(Date.UTC(2026, 5, 3, 12, 0))); expect(play(new Date(Date.UTC(2026, 5, 3, 22, 0)))).toBe(a); expect(play(new Date(2026, 11, 24, 12, 0))).toBe(a);
  });
  it('the file reads no clock or random number and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty15.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
