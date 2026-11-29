// The Old House, beauty pass 26: a flying book round the library (rare) and a snow globe on the bedroom's chest of drawers.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, bookDay, robotDay, meteorDay, cakeDay, jackDay, trunkDay, dreamDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inLibrary = { x: -9, y: 0, z: 5, }, inBedroom = { x: -0.5, y: 2.4, z: -12 }, nowhere = { x: 60, y: 0, z: 30 };
const withPips = (o = {}) => { const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); return { pips, n: createHouseNooks({ voice, audio, dayKey: 3, now: at(12), ...o }), voice }; };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 26 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; shapes are chosen; lite has no book and a bare globe', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    expect(h('bookCover')).toBe(2); expect(h('snowBase')).toBe(2); expect(h('bookSpark')).toBe(3);
    for (const k of ['bookPage', 'snowHouse', 'snowFlake']) expect(h(k), k).toBe(k === 'snowHouse' ? 2 : 1);
    expect(h('snowDome')).toBe(0);
    expect(p.filter((s) => s.kind === 'bookPage').length).toBe(2); expect(p.filter((s) => s.kind === 'snowFlake').length).toBe(3);
    expect(nooksPlan(2).some((s) => /^book/.test(s.kind))).toBe(false); expect(nooksPlan(2).filter((s) => /^snow/.test(s.kind)).map((s) => s.kind)).toEqual(['snowBase', 'snowDome', 'snowHouse']);
  });

  it('the book day is rare (about one in five) and not the same days as the other rare days', () => {
    let c = 0; for (let k = 0; k < 400; k++) if (bookDay(k)) c++; expect(c).toBeGreaterThan(40); expect(c).toBeLessThan(160);
    const l = (f) => [...Array(60).keys()].filter(f).join(); for (const g of [robotDay, meteorDay, cakeDay, jackDay, trunkDay, dreamDay]) expect(l(bookDay)).not.toBe(l(g));
  });

  it('the book lifts off the desk, flies round the room with wings and sparks, comes back to the desk with one pip, and goes', () => {
    const { n, pips } = withPips(); n.force('book', 0); run(n, 0.2, inLibrary);
    const c = one(n, 'bookCover'), y0 = c.y; expect(Math.hypot(c.x + 9, c.z - 11.5)).toBeLessThan(0.05);
    run(n, 3, inLibrary); expect(c.y).toBeGreaterThan(y0 + 0.5); expect(Math.hypot(c.x + 9, c.z - 7.9)).toBeGreaterThan(1);
    for (const k of ['bookCover', 'bookPage', 'bookSpark']) expect(live(n, k).length, k).toBeGreaterThan(0);
    const w = [one(n, 'bookPage', 0), one(n, 'bookPage', 1)]; expect(Math.hypot(w[0].x - w[1].x, w[0].z - w[1].z)).toBeGreaterThan(0.2);
    let lo = 9, hi = -9; for (let i = 0; i < 12; i++) { run(n, 0.05, inLibrary); lo = Math.min(lo, w[0].y - c.y); hi = Math.max(hi, w[0].y - c.y); } expect(hi - lo).toBeGreaterThan(0.03); // the wings flap
    run(n, 6, inLibrary); expect(c.y).toBeCloseTo(y0, 1); expect(Math.hypot(c.x + 9, c.z - 11.5)).toBeLessThan(0.1); expect(pips.length).toBe(1);
    run(n, 8, inLibrary); expect(live(n, 'book').length).toBe(0);
  });

  it('it starts only on its day, in the library, after a moment there, once', () => {
    const day = [...Array(300).keys()].find(bookDay), off = [...Array(300).keys()].find((k) => !bookDay(k));
    const a = mk({ dayKey: day }); run(a.n, 1, inLibrary); expect(live(a.n, 'book').length).toBe(0); run(a.n, 3, inLibrary); expect(live(a.n, 'book').length).toBeGreaterThan(0); expect(a.n.state.books).toBe(1);
    run(a.n, 40, inLibrary); expect(a.n.state.books).toBe(1);
    const b = mk({ dayKey: off }); run(b.n, 10, inLibrary); expect(b.n.state.books).toBe(0);
    const c = mk({ dayKey: day }); run(c.n, 10, nowhere); expect(c.n.state.books).toBe(0);
  });

  it('the snow globe: a dome over a house on the drawers, flakes drifting down; near only', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'snow').length).toBe(0);
    run(n, 3, inBedroom); for (const k of ['snowBase', 'snowDome', 'snowHouse']) expect(live(n, k).length, k).toBe(1); expect(live(n, 'snowFlake').length).toBeGreaterThan(0);
    expect(one(n, 'snowHouse').y).toBeGreaterThan(one(n, 'snowBase').y);
    const f = one(n, 'snowFlake', 0), ys = new Set(); for (let i = 0; i < 8; i++) { run(n, 0.3, inBedroom); ys.add(f.y.toFixed(3)); } expect(ys.size).toBeGreaterThan(4);
    for (let i = 0; i < 20; i++) { run(n, 0.2, inBedroom); expect(f.y).toBeLessThan(one(n, 'snowDome').y + 0.3); expect(f.y).toBeGreaterThan(one(n, 'snowBase').y - 0.01); }
  });

  it('reduced motion: no book, a still snow globe, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inLibrary, inBedroom]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const day = [...Array(300).keys()].find(bookDay), m = mk({ reducedMotion: true, dayKey: day }); m.n.force('book'); run(m.n, 20, inLibrary); expect(live(m.n, 'book').length).toBe(0);
    const c = mk({ reducedMotion: true }); run(c.n, 3, inBedroom); const f = one(c.n, 'snowFlake', 0), y0 = f.y; run(c.n, 3, inBedroom); expect(f.y).toBe(y0); expect(live(c.n, 'snowDome').length).toBe(1);
  });

  it('lite draws no book and a bare globe; nothing grows or reads a clock; the pip is a peep, never a tune', () => {
    const day = [...Array(300).keys()].find(bookDay), l = mk({ lite: true, dayKey: day }); l.n.force('book'); run(l.n, 5, inLibrary); expect(live(l.n, 'book').length).toBe(0); run(l.n, 3, inBedroom); expect(live(l.n, 'snow').length).toBe(3);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: day }); const n0 = m.voice.nooks.length; for (const c of [inLibrary, inBedroom]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); expect(m.n.state.books).toBeLessThanOrEqual(1);
  });
});
