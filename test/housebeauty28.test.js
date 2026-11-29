// The Old House, beauty pass 28: a toy train round the kids' rug and a knitting basket in the living room.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inKids = { x: 43.2, y: 2.4, z: 8 }, inLiving = { x: 17, y: 0, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 28 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; lite has neither; the shapes are crisp', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length, h = (k) => p.find((s) => s.kind === k).hard;
    expect([cnt('trainBoiler'), cnt('trainCab'), cnt('trainCar'), cnt('trainChimney'), cnt('trainPuff'), cnt('knitBall'), cnt('knitBand'), cnt('knitStrand')]).toEqual([1, 1, 2, 2, 2, 2, 1, 6]);
    for (const k of ['trainBoiler', 'trainCab', 'trainCar']) expect(h(k), k).toBe(2);
    for (const k of ['trainChimney', 'trainPuff', 'knitBall', 'knitBand', 'knitStrand']) expect(h(k), k).toBe(1);
    expect(nooksPlan(2).some((s) => /^(train|knit)/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).some((s) => s.kind === 'trainCar')).toBe(true);
  });

  it('the train is drawn near the kids\' rug only, runs the oval with wagons behind the engine and steams', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'train').length).toBe(0); expect(live(n, 'knit').length).toBe(0);
    run(n, 3, inKids); expect(live(n, 'trainBoiler').length).toBe(1); expect(live(n, 'trainCar').length).toBe(2);
    const D = NOOKS.train, b = one(n, 'trainBoiler'), c = one(n, 'trainCar', 1);
    const inOval = (f) => Math.abs((f.x - D.x) / D.rx) ** 2 + Math.abs((f.z - D.z) / D.rz) ** 2;
    for (let i = 0; i < 240; i++) { run(n, 0.1, inKids); expect(inOval(b)).toBeCloseTo(1, 5); expect(inOval(c)).toBeCloseTo(1, 5); }
    const x0 = b.x, z0 = b.z; run(n, 4, inKids); expect(Math.hypot(b.x - x0, b.z - z0)).toBeGreaterThan(0.5); // it moves
    expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeGreaterThan(0.2); expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeLessThan(1.2);
    const puffs = n.slots.filter((s) => s.kind === 'trainPuff'); let seen = 0; for (let i = 0; i < 100; i++) { run(n, 0.1, inKids); seen = Math.max(seen, puffs.filter((s) => s.f.g > 0.2).length); } expect(seen).toBe(2);
    const ch = one(n, 'trainChimney', 0); expect(ch.y).toBeGreaterThan(b.y);
  });

  it('the wool by the basket: two balls, a rocking big one with a band and a strand curving up to the rim, near only', () => {
    const { n } = mk(); run(n, 3, inLiving);
    for (const [k, num] of [['knitBall', 2], ['knitBand', 1], ['knitStrand', 6]]) expect(live(n, k).length, k).toBe(num);
    const ball = one(n, 'knitBall', 0), end = one(n, 'knitStrand', 5), start = one(n, 'knitStrand', 0); let lo = 9, hi = -9;
    for (let i = 0; i < 80; i++) { run(n, 0.1, inLiving); lo = Math.min(lo, ball.x); hi = Math.max(hi, ball.x); }
    expect(hi - lo).toBeGreaterThan(0.03); expect(end.y).toBeGreaterThan(start.y); expect(Math.abs(end.x - NOOKS.knit.rim)).toBeLessThan(0.12); expect(Math.abs(start.x - ball.x)).toBeLessThan(0.2);
    run(n, 4, nowhere); expect(live(n, 'knit').length).toBe(0);
  });

  it('reduced motion: both stand still, no steam, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inKids, inLiving]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKids); const b = one(m.n, 'trainBoiler'), x0 = b.x; run(m.n, 20, inKids); expect(b.x).toBe(x0); expect(live(m.n, 'trainPuff').length).toBe(0); expect(live(m.n, 'trainCar').length).toBe(2);
  });

  it('lite draws neither; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inKids); run(l.n, 5, inLiving); expect(live(l.n, 'train').length + live(l.n, 'knit').length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inKids); run(n, 60, inLiving); expect(calls.length).toBe(0); expect(voice.nooks.length).toBe(n0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
