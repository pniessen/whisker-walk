// The Old House, beauty pass 25: a wind-up robot walks across the parlour floor (rare) and a candle burns on the living room's coffee table.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, robotDay, meteorDay, cakeDay, jackDay, trunkDay, dreamDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inParlour = { x: 7.5, y: 0, z: 5.5 }, inLiving = { x: 17, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
const withPips = (o = {}) => { const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); return { pips, n: createHouseNooks({ voice, audio, dayKey: 3, now: at(12), ...o }), voice }; };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 25 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; shapes are chosen; lite has no robot and only the candle glass and flame', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    for (const k of ['robotBody', 'robotHead', 'robotFoot', 'candleJar']) expect(h(k), k).toBe(2);
    for (const k of ['robotEye', 'robotKey', 'robotAnt', 'candleWax', 'candleFlame']) expect(h(k), k).toBe(1);
    for (const k of ['candleGlow', 'candleSmoke']) expect(h(k), k).toBe(0);
    expect(p.filter((s) => s.kind === 'robotKey').length).toBe(2); expect(p.filter((s) => s.kind === 'robotFoot').length).toBe(2);
    expect(nooksPlan(2).some((s) => /^robot/.test(s.kind))).toBe(false); expect(nooksPlan(2).filter((s) => /^candle/.test(s.kind)).map((s) => s.kind)).toEqual(['candleJar', 'candleFlame']);
    expect(nooksPlan(1).filter((s) => /^robot/.test(s.kind)).length).toBe(7);
  });

  it('the robot day is rare (about one in five) and not the same days as the others', () => {
    let c = 0; for (let k = 0; k < 400; k++) if (robotDay(k)) c++; expect(c).toBeGreaterThan(40); expect(c).toBeLessThan(160);
    const l = (f) => [...Array(60).keys()].filter(f).join(); for (const g of [meteorDay, cakeDay, jackDay, trunkDay, dreamDay]) expect(l(robotDay)).not.toBe(l(g));
  });

  it('the robot walks across the parlour floor, slows as it winds down, stops with one pip, and goes', () => {
    const { n, pips } = withPips(); n.force('robot', 0); run(n, 1.2, inParlour);
    for (const k of ['robotBody', 'robotHead', 'robotKey', 'robotFoot']) expect(live(n, k).length, k).toBeGreaterThan(0);
    const b = one(n, 'robotBody'); const xs = [b.x]; for (let i = 0; i < 6; i++) { run(n, 0.8, inParlour); xs.push(b.x); }
    expect(xs[1]).toBeGreaterThan(xs[0]); expect(xs[2] - xs[1]).toBeGreaterThan(xs[6] - xs[5]); // slower and slower
    expect(one(n, 'robotHead').y).toBeGreaterThan(b.y); expect(one(n, 'robotEye').y).toBeGreaterThan(b.y);
    run(n, 2, inParlour); expect(pips.length).toBe(1); const rest = b.x; expect(rest).toBeCloseTo(9.2, 1); run(n, 1, inParlour); expect(b.x).toBe(rest);
    run(n, 10, inParlour); expect(live(n, 'robot').length).toBe(0);
  });

  it('the key turns while it walks, and the feet take turns', () => {
    const { n } = mk(); n.force('robot', 0); run(n, 1.5, inParlour); const k0 = one(n, 'robotKey', 0), a = [k0.y - one(n, 'robotBody').y]; run(n, 0.3, inParlour); a.push(k0.y - one(n, 'robotBody').y);
    expect(a[1]).not.toBeCloseTo(a[0], 3); expect(Math.hypot(k0.x - one(n, 'robotBody').x + 0.3, k0.y - 0.36 - one(n, 'robotBody').y + 0.32)).toBeLessThan(0.3);
    const f0 = one(n, 'robotFoot', 0), f1 = one(n, 'robotFoot', 1), xs = []; for (let i = 0; i < 6; i++) { run(n, 0.1, inParlour); xs.push((f0.x - f1.x).toFixed(3)); } expect(new Set(xs).size).toBeGreaterThan(2);
  });

  it('it starts only on its day, in the parlour, after a moment there, once', () => {
    const day = [...Array(300).keys()].find(robotDay), off = [...Array(300).keys()].find((k) => !robotDay(k));
    const a = mk({ dayKey: day }); run(a.n, 1, inParlour); expect(live(a.n, 'robot').length).toBe(0); run(a.n, 3, inParlour); expect(live(a.n, 'robot').length).toBeGreaterThan(0); expect(a.n.state.robots).toBe(1);
    run(a.n, 30, inParlour); expect(a.n.state.robots).toBe(1);
    const b = mk({ dayKey: off }); run(b.n, 10, inParlour); expect(b.n.state.robots).toBe(0);
    const c = mk({ dayKey: day }); run(c.n, 10, nowhere); expect(c.n.state.robots).toBe(0);
  });

  it('the candle burns on the coffee table: a flame that flickers, a glow, a thread of smoke; near only', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'candle').length).toBe(0);
    run(n, 3, inLiving); for (const k of ['candleJar', 'candleWax', 'candleFlame', 'candleGlow']) expect(live(n, k).length, k).toBe(1);
    const f = one(n, 'candleFlame'); expect(f.y).toBeGreaterThan(one(n, 'candleWax').y); expect(one(n, 'candleWax').y).toBeGreaterThan(one(n, 'candleJar').y);
    const sz = new Set(); for (let i = 0; i < 8; i++) { run(n, 0.13, inLiving); sz.add(f.size.toFixed(3)); } expect(sz.size).toBeGreaterThan(3);
    run(n, 4, inLiving); expect(Math.hypot(f.x - 18.25, f.z - 6.1)).toBeLessThan(0.1);
  });

  it('reduced motion: no robot, a still flame with no smoke, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inParlour, inLiving]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const day = [...Array(300).keys()].find(robotDay), m = mk({ reducedMotion: true, dayKey: day }); m.n.force('robot'); run(m.n, 20, inParlour); expect(live(m.n, 'robot').length).toBe(0);
    const c = mk({ reducedMotion: true }); run(c.n, 3, inLiving); expect(live(c.n, 'candleFlame').length).toBe(1); expect(live(c.n, 'candleSmoke').length).toBe(0); const f = one(c.n, 'candleFlame'), s0 = f.size; run(c.n, 3, inLiving); expect(f.size).toBe(s0);
  });

  it('lite draws no robot and a bare candle; nothing grows or reads a clock; the pip is a peep, never a tune', () => {
    const day = [...Array(300).keys()].find(robotDay), l = mk({ lite: true, dayKey: day }); l.n.force('robot'); run(l.n, 5, inParlour); expect(live(l.n, 'robot').length).toBe(0); run(l.n, 3, inLiving); expect(live(l.n, 'candle').length).toBe(2);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: day }); const n0 = m.voice.nooks.length; for (const c of [inParlour, inLiving]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); expect(m.n.state.robots).toBeLessThanOrEqual(1);
  });
});
