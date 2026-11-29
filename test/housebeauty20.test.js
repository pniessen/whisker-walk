// The Old House, beauty pass 20: a pantry egg that hatches a chick, a ball of yarn on the upstairs landing and a letter on the hall mat (rare moments, pooled voice points only).
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, eggDay, yarnDay, letterDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inKitchen = { x: 10, y: 0, z: -2 }, onLanding = { x: -0.5, y: 2.4, z: -8 }, inHall = { x: 0, y: 0, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 20 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung, the three are crisp, and lite has none', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0); for (const k of ['eggBody', 'chickBody', 'chickBeak', 'yarnBall', 'yarnThread', 'letterBody', 'letterSeal']) expect(p.find((s) => s.kind === k)?.hard, k).toBe(1);
    expect(nooksPlan(2).some((s) => /^(egg|chick|yarn|letter)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'chickHead')).toBe(true);
  });

  it('about one day in several has each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    expect(days(eggDay)).toBeGreaterThan(40); expect(days(eggDay)).toBeLessThan(140); expect(days(yarnDay)).toBeGreaterThan(50); expect(days(yarnDay)).toBeLessThan(160); expect(days(letterDay)).toBeGreaterThan(40); expect(days(letterDay)).toBeLessThan(130);
  });

  it('the egg wobbles on the cupboard top, hatches a chick that hops along it, and is gone by the end; nothing when she is far', () => {
    const { n } = mk(); n.force('egg', 0); n.update(0.1, inKitchen); run(n, 0.5, inKitchen);
    const e = one(n, 'eggBody'), c = one(n, 'chickBody'); expect(e.on * e.g).toBeGreaterThan(0); expect(c.g).toBe(0); expect(e.y).toBeGreaterThan(1.9);
    let zl = 9, zh = -9; run(n, 2.5, inKitchen); for (let i = 0; i < 8; i++) { n.update(0.05, inKitchen); zl = Math.min(zl, e.z); zh = Math.max(zh, e.z); } expect(zh - zl).toBeGreaterThan(0.02);
    run(n, 3, inKitchen); expect(c.on * c.g).toBeGreaterThan(0); expect(e.size).toBeLessThan(0.7); expect(one(n, 'chickHead').y).toBeGreaterThan(c.y);
    const z1 = c.z; run(n, 2.5, inKitchen); expect(Math.abs(c.z - z1)).toBeGreaterThan(0.05); expect(c.y).toBeGreaterThan(1.9);
    run(n, 17, inKitchen); expect(live(n, 'chick').length + live(n, 'egg').length).toBe(0);
    const far = mk(); far.n.force('egg', 4); run(far.n, 1, nowhere); expect(live(far.n, 'egg').length).toBe(0);
  });

  it('the yarn rolls down the landing and leaves a thread of dots, then fades', () => {
    const { n } = mk(); n.force('yarn', 0); run(n, 0.5, onLanding); const b = one(n, 'yarnBall'); const z0 = b.z; expect(b.on * b.g).toBeGreaterThan(0);
    run(n, 7, onLanding); expect(z0 - b.z).toBeGreaterThan(1.5); expect(live(n, 'yarnThread').length).toBe(4); expect(b.y).toBeGreaterThan(NOOKS.yarn.z1 * 0 + 2.4);
    run(n, 12, onLanding); expect(live(n, 'yarn').length).toBe(0);
  });

  it('the letter flutters down to the mat only by day, and is a rare day', () => {
    const { n } = mk(); n.force('letter', 0); run(n, 0.3, inHall); const l = one(n, 'letterBody'); expect(l.y).toBeGreaterThan(0.5);
    run(n, 4, inHall); expect(l.y).toBeLessThan(0.1); expect(Math.abs(l.z - NOOKS.letter.z)).toBeLessThan(0.1); expect(live(n, 'letter').length).toBe(3);
    run(n, 15, inHall); expect(live(n, 'letter').length).toBe(0);
    const day = [...Array(300).keys()].find(letterDay); const m = mk({ dayKey: day, now: at(3) }); run(m.n, 30, inHall); expect(m.n.state.letters).toBe(0);
    const m2 = mk({ dayKey: day, now: at(12) }); run(m2.n, 30, inHall); expect(m2.n.state.letters).toBe(1);
  });

  it('reduced motion: none of the three, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inKitchen, onLanding, inHall]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(eggDay) }); m.n.force('egg'); run(m.n, 20, inKitchen); expect(live(m.n, 'egg').length + live(m.n, 'chick').length + live(m.n, 'yarn').length + live(m.n, 'letter').length).toBe(0);
  });

  it('nothing grows and the file stays free of clocks, random numbers, textures, tunes and banned words', () => {
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inKitchen, onLanding, inHall]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); expect(m.n.state.eggs).toBeLessThanOrEqual(1); expect(m.n.state.yarns).toBeLessThanOrEqual(1); expect(m.n.state.letters).toBeLessThanOrEqual(1);
  });
});
