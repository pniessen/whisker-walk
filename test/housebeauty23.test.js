// The Old House, beauty pass 23: a soft grey-blue steam, the kids' jack-in-the-box, the attic trunk's treasure, the bedroom's dream and the parlour's teacup.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, jackDay, trunkDay, dreamDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inKids = { x: 41, y: 2.4, z: 9.5 }, inAttic = { x: -19.8, y: 4.2, z: -13.5 }, inBed = { x: 0.8, y: 2.4, z: -10 }, inParlour = { x: 10, y: 0, z: 5 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 23 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; squares, stars and round cells are chosen; lite has none', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    for (const k of ['jackBox', 'trunkLid']) expect(h(k), k).toBe(2);
    for (const k of ['trunkCoin', 'dreamStar']) expect(h(k), k).toBe(3);
    for (const k of ['jackSpring', 'jackHead', 'jackHat', 'jackNose', 'trunkGlow', 'dreamTrail', 'dreamCloud', 'cupBody', 'cupSaucer', 'cupHandle']) expect(h(k), k).toBe(1);
    expect(h('cupWisp')).toBe(0);
    expect(p.findIndex((s) => s.kind === 'jackHead')).toBeLessThan(p.findIndex((s) => s.kind === 'jackBox')); // the box is drawn over the spring
    expect(p.findIndex((s) => s.kind === 'dreamCloud')).toBeLessThan(p.findIndex((s) => s.kind === 'dreamStar')); // the star over the cloud
    expect(nooksPlan(2).some((s) => /^(jack|trunk|dream|cup)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'cupBody')).toBe(true);
  });

  it('the toast steam and the cup steam are a soft grey-blue, bluer than white', () => {
    const p = nooksPlan(0); for (const k of ['toastWisp', 'cupWisp']) { const c = p.find((s) => s.kind === k).rgb; expect(c[2]).toBeGreaterThan(c[0] + 0.1); expect(c[0]).toBeLessThan(0.6); }
  });

  it('a rare day each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [jackDay, trunkDay, dreamDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    const l = (f) => [...Array(60).keys()].filter(f).join(); expect(l(jackDay)).not.toBe(l(trunkDay)); expect(l(trunkDay)).not.toBe(l(dreamDay));
  });

  it('the jack pops up on its spring with a pip, wobbles and sinks back', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('jack', 0); run(n, 1, inKids); expect(live(n, 'jackBox').length).toBe(1); expect(live(n, 'jackHead').length).toBe(0);
    run(n, 2.5, inKids); expect(pips.length).toBe(1); expect(live(n, 'jackHead').length).toBe(1); expect(live(n, 'jackSpring').length).toBe(3);
    expect(one(n, 'jackHead').y).toBeGreaterThan(one(n, 'jackBox').y + 0.3); expect(one(n, 'jackNose').z).toBeLessThan(one(n, 'jackHead').z);
    run(n, 4, inKids); expect(live(n, 'jackHead').length).toBe(0); run(n, 8, inKids); expect(live(n, 'jack').length).toBe(0);
    const far = mk(); far.n.force('jack', 3); run(far.n, 1, nowhere); expect(live(far.n, 'jack').length).toBe(0);
  });

  it('the trunk opens with a pip, glows and three stars rise and hang', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('trunk', 0); run(n, 0.8, inAttic); expect(live(n, 'trunkLid').length).toBe(1); expect(live(n, 'trunkCoin').length).toBe(0); const y0 = one(n, 'trunkLid').y;
    run(n, 4, inAttic); expect(pips.length).toBe(1); expect(one(n, 'trunkLid').y).toBeGreaterThan(y0 + 0.1); expect(live(n, 'trunkGlow').length).toBe(1); expect(live(n, 'trunkCoin').length).toBe(3);
    expect(one(n, 'trunkCoin', 0).y).toBeGreaterThan(one(n, 'trunkLid').y - 0.1); run(n, 14, inAttic); expect(live(n, 'trunk').length).toBe(0);
  });

  it('the dream climbs bubble by bubble to a cloud with a star, one pip', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('dream', 0); run(n, 1, inBed); expect(live(n, 'dreamTrail').length).toBeGreaterThan(0); expect(live(n, 'dreamCloud').length).toBe(0);
    run(n, 4, inBed); expect(live(n, 'dreamTrail').length).toBe(3); expect(live(n, 'dreamCloud').length).toBe(1); expect(live(n, 'dreamStar').length).toBe(1); expect(pips.length).toBe(1);
    expect(one(n, 'dreamCloud').y).toBeGreaterThan(one(n, 'dreamTrail', 2).y); run(n, 12, inBed); expect(live(n, 'dream').length).toBe(0);
  });

  it('the teacup steams while she is in the parlour and not elsewhere', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'cup').length).toBe(0);
    run(n, 4, inParlour); expect(live(n, 'cupBody').length).toBe(1); expect(live(n, 'cupSaucer').length).toBe(1); const s = one(n, 'cupWisp', 0); const y0 = s.y; run(n, 1.3, inParlour); expect(s.y).not.toBe(y0);
  });

  it('reduced motion: no jack, trunk or dream, a still cup, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inKids, inAttic, inBed, inParlour]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    for (const [k, f, c] of [['jack', jackDay, inKids], ['trunk', trunkDay, inAttic], ['dream', dreamDay, inBed]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k).length, k).toBe(0); }
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); expect(live(m.n, 'cupWisp').length).toBe(2); const y = one(m.n, 'cupWisp', 1).y; run(m.n, 5, inParlour); expect(one(m.n, 'cupWisp', 1).y).toBe(y);
  });

  it('lite draws none, and nothing grows or reads a clock', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(jackDay) }); l.n.force('jack'); run(l.n, 5, inKids); expect(live(l.n, 'jack').length).toBe(0); run(l.n, 3, inParlour); expect(live(l.n, 'cup').length).toBe(0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inKids, inAttic, inBed, inParlour]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['jacks', 'trunks', 'dreams']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
});
