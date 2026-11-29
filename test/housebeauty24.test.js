// The Old House, beauty pass 24: a hinged trunk lid, a larger teacup, a shooting star, a birthday cake and a tiny ship round the globe.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, meteorDay, cakeDay, jackDay, trunkDay, dreamDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inAttic = { x: -21.5, y: 4.2, z: -11, }, inKitchen = { x: 8, y: 0, z: -2 }, inLibrary = { x: -6, y: 0, z: 9 }, inTrunk = { x: -19.8, y: 4.2, z: -13.5 }, nowhere = { x: 60, y: 0, z: 30 };
const withPips = (o = {}) => { const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); return { pips, n: createHouseNooks({ voice, audio, dayKey: 3, now: at(12), ...o }), voice }; };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 24 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; shapes are chosen; lite has none of the new', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    expect(h('meteorHead')).toBe(3); for (const k of ['cakeBase', 'cakeTop', 'globeShip', 'trunkFlap']) expect(h(k), k).toBe(2);
    for (const k of ['meteorTail', 'cakePlate', 'cakeFlame', 'globeSail']) expect(h(k), k).toBe(1);
    expect(p.filter((s) => s.kind === 'trunkFlap').length).toBe(4); expect(p.some((s) => s.kind === 'trunkLid')).toBe(false);
    expect(nooksPlan(2).some((s) => /^(meteor|cake|globe|trunk)/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^(meteor|cake|globe)/.test(s.kind)).length).toBeGreaterThan(8);
  });

  it('the trunk lid is hinged: two dots on the back edge stay put while the front edge swings up and back', () => {
    const { n } = withPips(); n.force('trunk', 0); run(n, 0.8, inTrunk);
    const f = (k) => one(n, 'trunkFlap', k); const hy = f(0).y, hz = f(0).z, fz0 = f(2).z, fy0 = f(2).y;
    expect(f(1).y).toBeCloseTo(hy, 5); expect(f(1).z).toBeCloseTo(hz, 5); expect(f(0).x).not.toBe(f(1).x); expect(fz0).toBeGreaterThan(hz + 0.3);
    run(n, 4, inTrunk);
    expect(f(0).y).toBeCloseTo(hy, 5); expect(f(0).z).toBeCloseTo(hz, 5); expect(f(2).y).toBeGreaterThan(fy0 + 0.4); expect(f(2).z).toBeLessThan(fz0 - 0.1);
    expect(f(2).y).toBeCloseTo(f(3).y, 5); expect(Math.hypot(f(2).z - hz, f(2).y - hy)).toBeCloseTo(0.6, 2); // the lid keeps its length as it swings
  });

  it('the teacup is 1.4 times larger', () => {
    const p = nooksPlan(0), sz = (k) => p.find((s) => s.kind === k).size;
    expect(sz('cupSaucer')).toBeCloseTo(0.7, 5); expect(sz('cupBody')).toBeCloseTo(0.5, 5); expect(sz('cupHandle')).toBeCloseTo(0.17, 5); expect(sz('cupWisp')).toBeCloseTo(0.7, 5);
  });

  it('a rare day each, not the same days as the others', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [meteorDay, cakeDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    const l = (f) => [...Array(60).keys()].filter(f).join(); for (const g of [jackDay, trunkDay, dreamDay]) { expect(l(meteorDay)).not.toBe(l(g)); expect(l(cakeDay)).not.toBe(l(g)); } expect(l(meteorDay)).not.toBe(l(cakeDay));
  });

  it('the shooting star falls across the window with a tail and one pip', () => {
    const { n, pips } = withPips(); n.force('meteor', 0); run(n, 0.6, inAttic); expect(live(n, 'meteorHead').length).toBe(0);
    run(n, 1.2, inAttic); const h = one(n, 'meteorHead'), y1 = h.y; expect(h.on).toBeGreaterThan(0); expect(pips.length).toBe(1); expect(live(n, 'meteorTail').length).toBeGreaterThan(0);
    expect(one(n, 'meteorTail', 0).y).toBeGreaterThan(h.y); run(n, 0.5, inAttic); expect(one(n, 'meteorHead').y).toBeLessThan(y1);
    run(n, 6, inAttic); expect(live(n, 'meteor').length).toBe(0);
    const far = mk(); far.n.force('meteor', 3); run(far.n, 1, nowhere); expect(live(far.n, 'meteor').length).toBe(0);
  });

  it('the cake stands with three candles that go out one by one, a curl of smoke, one pip', () => {
    const { n, pips } = withPips(); n.force('cake', 0); run(n, 2, inKitchen);
    expect(live(n, 'cakePlate').length).toBe(1); expect(live(n, 'cakeBase').length).toBe(1); expect(live(n, 'cakeTop').length).toBe(1); expect(live(n, 'cakeFlame').length).toBe(3); expect(live(n, 'cakeSmoke').length).toBe(0);
    expect(one(n, 'cakeTop').y).toBeGreaterThan(one(n, 'cakeBase').y); expect(one(n, 'cakeFlame', 0).y).toBeGreaterThan(one(n, 'cakeTop').y);
    run(n, 2.8, inKitchen); expect(pips.length).toBe(1); expect(live(n, 'cakeFlame').length).toBeLessThan(3);
    run(n, 1.2, inKitchen); expect(live(n, 'cakeFlame').length).toBe(0); expect(live(n, 'cakeSmoke').length).toBe(1);
    run(n, 14, inKitchen); expect(live(n, 'cake').length).toBe(0);
  });

  it('the ship sails round the globe while she is in the library, and is still under reduced motion', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'globe').length).toBe(0);
    run(n, 3, inLibrary); expect(live(n, 'globeShip').length).toBe(1); expect(live(n, 'globeSail').length).toBe(1); const s = one(n, 'globeShip'); const x0 = s.x; run(n, 2, inLibrary); expect(s.x).not.toBe(x0);
    expect(Math.hypot(s.x + 5.2, s.z - 10.9)).toBeCloseTo(0.46, 2); expect(one(n, 'globeSail').y).toBeGreaterThan(s.y);
    const r = mk({ reducedMotion: true }); run(r.n, 3, inLibrary); const rs = one(r.n, 'globeShip'), rx = rs.x; run(r.n, 5, inLibrary); expect(rs.x).toBe(rx); expect(live(r.n, 'globeShip').length).toBe(1);
  });

  it('reduced motion: no star or cake, a still ship, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inAttic, inKitchen, inLibrary, inTrunk]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    for (const [k, f, c] of [['meteor', meteorDay, inAttic], ['cake', cakeDay, inKitchen]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k).length, k).toBe(0); }
  });

  it('lite draws none, nothing grows or reads a clock, and one pip each at most (never a tune)', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(meteorDay) }); l.n.force('meteor'); run(l.n, 5, inAttic); expect(live(l.n, 'meteor').length).toBe(0); run(l.n, 3, inLibrary); expect(live(l.n, 'globe').length).toBe(0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inAttic, inKitchen, inLibrary, inTrunk]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['meteors', 'cakes']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
});
