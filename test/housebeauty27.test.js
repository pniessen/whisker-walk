// The Old House, beauty pass 27: the flying book's resting pose redrawn (spine, page strip with edge lines, gold cross) and a teddy bear on the kids' bed's pillow.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, bookDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const all = (n, kind) => n.slots.filter((s) => s.kind === kind).map((s) => s.f);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inLibrary = { x: -9, y: 0, z: 5 }, inKids = { x: 43.2, y: 2.4, z: 8 }, kidsWest = { x: 38.5, y: 2.4, z: 8 }, kidsEast = { x: 47, y: 2.4, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 27 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; the new kinds have their shapes; lite has neither book nor teddy', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length, h = (k) => p.find((s) => s.kind === k).hard;
    expect([cnt('bookSpine'), cnt('bookMark'), cnt('bookLine'), cnt('bookPage'), cnt('teddyEar'), cnt('teddyEye')]).toEqual([3, 5, 6, 2, 2, 2]);
    expect(h('bookSpine')).toBe(2); for (const k of ['bookMark', 'bookLine', 'teddyBody', 'teddyHead', 'teddyEar', 'teddySnout', 'teddyEye', 'teddyNose', 'teddyBow']) expect(h(k), k).toBe(1);
    expect(nooksPlan(2).some((s) => /^(book|teddy)/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).some((s) => s.kind === 'bookLine')).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'teddyEye')).toBe(true);
  });

  it('the resting book has a spine on one side, a page strip with edge lines on the other and a gold cross on the cover', () => {
    const day = [...Array(300).keys()].find(bookDay), { n } = mk({ dayKey: day }); n.force('book', 0); run(n, 0.2, inLibrary);
    const c = one(n, 'bookCover');
    for (const [kind, num] of [['bookSpine', 3], ['bookMark', 5], ['bookLine', 6], ['bookPage', 2]]) expect(live(n, kind).length, kind).toBe(num);
    for (const f of all(n, 'bookSpine')) expect(f.x - c.x).toBeGreaterThan(0.04);
    for (const f of [...all(n, 'bookPage'), ...all(n, 'bookLine')]) expect(f.x - c.x).toBeLessThan(-0.08);
    for (const f of all(n, 'bookMark')) { expect(Math.abs(f.x - c.x)).toBeLessThan(0.04); expect(Math.abs(f.y - c.y)).toBeLessThan(0.04); }
    const ys = all(n, 'bookLine').map((f) => f.y.toFixed(3)); expect(new Set(ys).size).toBe(3);
    run(n, 3, inLibrary); // in flight the lines are gone, the wings are out, the cross and the spine fly with the cover
    const c2 = one(n, 'bookCover'); expect(live(n, 'bookLine').length).toBe(0); expect(live(n, 'bookMark').length).toBe(5); expect(live(n, 'bookSpine').length).toBe(3);
    const w = all(n, 'bookPage'); expect(Math.hypot(w[0].x - w[1].x, w[0].z - w[1].z)).toBeGreaterThan(0.2);
    expect(Math.hypot(one(n, 'bookMark', 0).x - c2.x, one(n, 'bookMark', 0).z - c2.z)).toBeLessThan(0.02);
    run(n, 12, inLibrary); expect(live(n, 'book').length).toBe(0);
  });

  it('the teddy sits on the pillow, near only; it turns its head toward her and blinks', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'teddy').length).toBe(0);
    run(n, 3, inKids); for (const k of ['teddyBody', 'teddyHead', 'teddySnout', 'teddyNose', 'teddyBow']) expect(live(n, k).length, k).toBe(1); expect(live(n, 'teddyEar').length).toBe(2);
    const head = one(n, 'teddyHead'), body = one(n, 'teddyBody'); expect(head.y).toBeGreaterThan(body.y); expect(Math.abs(head.x - 43.2)).toBeLessThan(0.06);
    let w0 = 0, e0 = 0; for (let i = 0; i < 40; i++) { run(n, 0.2, kidsWest); w0 = head.x; } for (let i = 0; i < 5; i++) run(n, 0.2, kidsEast);
    expect(head.x).toBeGreaterThan(w0 + 0.01); // the head follows her east (+x)
    let blinks = 0, was = true; const eye = one(n, 'teddyEye', 0); for (let i = 0; i < 400; i++) { run(n, 0.05, inKids, 0.05); const open = eye.on > 0 && eye.g > 0; if (was && !open) blinks++; was = open; } expect(blinks).toBeGreaterThanOrEqual(2);
  });

  it('reduced motion: the teddy sits still, eyes open, the same at every hour and date; the book is not drawn', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inLibrary, inKids]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKids); const e = one(m.n, 'teddyEye', 0), h = one(m.n, 'teddyHead'), x0 = h.x; for (let i = 0; i < 100; i++) { run(m.n, 0.2, inKids); expect(e.g).toBe(1); } expect(h.x).toBe(x0);
    const day = [...Array(300).keys()].find(bookDay), b = mk({ reducedMotion: true, dayKey: day }); b.n.force('book'); run(b.n, 20, inLibrary); expect(live(b.n, 'book').length).toBe(0);
  });

  it('lite draws no teddy; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inKids); expect(live(l.n, 'teddy').length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inKids); expect(calls.length).toBe(0); expect(voice.nooks.length).toBe(n0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
