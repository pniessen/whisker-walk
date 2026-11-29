// The Old House, beauty pass 36: an hourglass on the hall console's top (and a trim: dead constants, repeated rows). Numbers only; the hour comes in as `now`.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, p = 'hg') => n.slots.filter((s) => new RegExp('^' + p + '[A-Z]').test(s.kind) && s.f.on > 0 && s.f.g > 0);
const inHall = { x: -1, y: 0, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };
const D = NOOKS.hg;

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 36 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; the hourglass is crisp, none on lite', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const m = nooksPlan(0).filter((s) => /^hg[A-Z]/.test(s.kind));
    expect(m.length).toBe(7); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => /^hg[A-Z]/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^hg[A-Z]/.test(s.kind)).length).toBe(6);
  });

  it('it is alive in the hall only; its sand runs down, then it turns over and runs again', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 1, inHall); expect(live(n).length).toBe(7);
    const sand = n.slots.filter((s) => s.kind === 'hgSand'), cap = n.slots.filter((s) => s.kind === 'hgCap');
    const ys = []; for (let i = 0; i < 160; i++) { run(n, 0.1, inHall, 0.1); ys.push([sand[0].f.g, sand[1].f.g, cap[0].f.y - cap[1].f.y, cap[0].f.x]); }
    const first = ys[0], mid = ys[Math.round(60)]; // about 7 s in
    expect(first[0]).toBeGreaterThan(mid[0]); expect(first[1]).toBeLessThan(mid[1]);
    expect(Math.min(...ys.map((v) => v[2]))).toBeLessThan(0.05); // it turned over: the caps pass level
    expect(Math.max(...ys.map((v) => Math.abs(v[3] - D.x)))).toBeGreaterThan(0.05);
    for (const s of n.slots.filter((q) => /^hg[A-Z]/.test(q.kind))) { expect(Math.abs(s.f.x - D.x)).toBeLessThan(0.3); expect(s.f.y).toBeGreaterThan(D.y); expect(s.f.y).toBeLessThan(D.y + 0.4); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });

  it('reduced motion: upright and still, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inHall); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inHall); const c = m.n.slots.filter((s) => s.kind === 'hgCap'); const y0 = c[0].f.y; run(m.n, 30, inHall); expect(c[0].f.y).toBeCloseTo(y0, 6); expect(c[0].f.y).toBeGreaterThan(c[1].f.y);
  });

  it('lite draws none; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inHall); expect(live(l.n).length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inHall); expect(voice.nooks.length).toBe(n0); expect(calls.some((c) => c[0] === 'tune')).toBe(false);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
