// The Old House, beauty pass 30: the old painted toy train on the kids' rug is gone, the moving train's blocks are smaller and seated, and the range's kettle rattles and steams. Numbers only; the hour comes in as `now`.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const { STORY_FUNCS } = await import('../src/world/housestories.js');
const { HOUSE_LEVELS } = await import('../src/world/houseplan.js');

const UP = HOUSE_LEVELS.find((l) => l.id === 'upstairs').y;
const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, p) => n.slots.filter((s) => s.kind.startsWith(p) && s.f.on > 0 && s.f.g > 0);
const one = (n, kd, k = 0) => n.slots.find((s) => s.kind === kd && s.k === k).f;
const inKitchen = { x: 9.3, y: 0, z: -5 }, inKids = { x: 43, y: UP, z: 9 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 30 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the old painted train on the rug is gone from the shader; the moving one stays', () => {
    for (const k of ['abs(p.y-2.42)', 'vec2(43.,7.)', 'e=d/vec2(1.25,.85)']) expect(STORY_FUNCS.includes(k), k).toBe(false);
    expect(nooksPlan(0).filter((s) => s.kind === 'trainBoiler').length).toBe(1);
  });

  it('the moving train\'s blocks are about a quarter smaller and seated on the rug', () => {
    const p = nooksPlan(0), size = (k) => p.find((s) => s.kind === k).size;
    expect(size('trainBoiler')).toBeCloseTo(0.2, 6); expect(size('trainCar')).toBeCloseTo(0.2, 6); expect(size('trainCab')).toBeCloseTo(0.225, 6);
    const { n } = mk(); run(n, 3, inKids);
    for (const kd of ['trainBoiler', 'trainCab', 'trainCar']) { const s = n.slots.find((q) => q.kind === kd); expect(s.f.y - s.size / 2, kd).toBeGreaterThan(UP + 0.005); expect(s.f.y - s.size / 2, kd).toBeLessThan(UP + 0.04); }
    for (let i = 0; i < 100; i++) { run(n, 0.3, inKids); for (const kd of ['trainBoiler', 'trainCab', 'trainCar']) { const s = n.slots.find((q) => q.kind === kd); expect(s.f.y - s.size / 2).toBeLessThan(UP + 0.04); } }
  });

  it('the plan fits the pool on every rung; lite has no kettle life; the shapes are crisp', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length;
    expect([cnt('kettleLid'), cnt('kettleWisp')]).toEqual([1, 3]);
    for (const s of p.filter((q) => q.kind.startsWith('kettle'))) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('kettle'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('kettle')).length).toBe(3);
  });

  it('the kettle is alive near the range only; its lid cap hops and rattles now and then, then sits on the knob', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'kettle').length).toBe(0);
    run(n, 3, inKitchen); expect(live(n, 'kettle').length).toBe(4);
    const D = NOOKS.kettle, lid = one(n, 'kettleLid'); let hop = 0, seated = 9;
    for (let i = 0; i < 700; i++) { run(n, 0.03, inKitchen, 0.03); hop = Math.max(hop, lid.y - D.y); seated = Math.min(seated, lid.y - D.y); expect(Math.hypot(lid.x - D.x, lid.z - D.z)).toBeLessThan(0.01); }
    expect(hop).toBeGreaterThan(0.01); expect(seated).toBeLessThan(0.002);
    run(n, 4, nowhere); expect(live(n, 'kettle').length).toBe(0);
  });

  it('reduced motion: a still kettle, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inKitchen); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKitchen); const lid = one(m.n, 'kettleLid'), y0 = lid.y; run(m.n, 30, inKitchen); expect(lid.y).toBe(y0); expect(live(m.n, 'kettle').length).toBe(4);
  });

  it('lite draws none; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inKitchen); expect(live(l.n, 'kettle').length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inKitchen); expect(voice.nooks.length).toBe(n0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
