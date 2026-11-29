// The Old House, beauty pass 22: square blocks (a crisp square cell and a star cell in the voice's atlas), the kitchen's toast, the hall's boots and mouse, and the kids' room's star mobile.
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, toastDay, bootDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inKitchen = { x: 8, y: 0, z: -4 }, inHall = { x: 0, y: 0, z: 6 }, inKids = { x: 44, y: 2.4, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 22 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; squares, stars and round cells are chosen; lite has none', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    for (const k of ['block', 'toastSlice', 'toasterBody', 'bootLeg', 'bootToe']) expect(h(k), k).toBe(2);
    expect(h('mobStar')).toBe(3); for (const k of ['mouseHead', 'mouseEar', 'mouseNose', 'mouseEye', 'mobHub', 'mobString']) expect(h(k), k).toBe(1); expect(h('toastWisp')).toBe(0);
    expect(p.findIndex((s) => s.kind === 'toastSlice')).toBeLessThan(p.findIndex((s) => s.kind === 'toasterBody')); // the toaster is drawn over the slices
    expect(p.findIndex((s) => s.kind === 'mouseHead')).toBeLessThan(p.findIndex((s) => s.kind === 'bootLeg')); // the boot over the mouse
    expect(nooksPlan(2).some((s) => /^(toast|mouse|boot|mob)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'mobStar')).toBe(true);
  });

  it('the voice stores a shape in the sign and tens of the size (square +10, star +20)', () => {
    const src = readFileSync(new URL('../src/world/housevoice.js', import.meta.url), 'utf8');
    expect(src).toContain('10 * (nooks[i - N - F - W].hard - 1)'); expect(src).toContain('uvH.x * 0.25 + 0.25 * vHard'); expect(src).toContain('c.width = 128');
    for (const k of Object.keys(VX.nooks)) expect(VX.nooks[k]).toBeGreaterThan(0);
    for (const p of nooksPlan(0)) expect(p.size).toBeLessThan(9.9);
  });

  it('a rare day each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [toastDay, bootDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    expect([...Array(60).keys()].filter(toastDay).join()).not.toBe([...Array(60).keys()].filter(bootDay).join());
  });

  it('the toast pops up with a pip, steam curls, and it fades', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('toast', 0); run(n, 1.2, inKitchen); expect(live(n, 'toaster').length).toBe(2); expect(live(n, 'toastSlice').length).toBe(0);
    run(n, 1.5, inKitchen); const y0 = one(n, 'toastSlice', 0).y; expect(live(n, 'toastSlice').length).toBe(2); expect(pips.length).toBe(1);
    run(n, 1, inKitchen); expect(one(n, 'toastSlice', 0).y).toBeGreaterThan(one(n, 'toasterBody', 0).y); expect(y0).toBeGreaterThan(0.9);
    expect(live(n, 'toastWisp').length).toBeGreaterThan(0); run(n, 14, inKitchen); expect(live(n, 'toast').length).toBe(0);
    const far = mk(); far.n.force('toast', 3); run(far.n, 1, nowhere); expect(live(far.n, 'toast').length).toBe(0);
  });

  it('a mouse looks out of a boot, blinks, squeaks once and ducks back', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('boot', 0); run(n, 0.5, inHall); expect(live(n, 'bootLeg').length).toBe(4); expect(live(n, 'bootToe').length).toBe(2); expect(live(n, 'mouse').length).toBe(0);
    run(n, 2.5, inHall); const h = one(n, 'mouseHead'); expect(live(n, 'mouseHead').length).toBe(1); expect(live(n, 'mouseEar').length).toBe(2); expect(pips.length).toBe(1); expect(h.y).toBeGreaterThan(0.5);
    let blinked = false; for (let i = 0; i < 40; i++) { n.update(0.1, inHall); if (!one(n, 'mouseEye', 0).on) blinked = true; } expect(blinked).toBe(true);
    run(n, 3, inHall); expect(live(n, 'mouseHead').length).toBe(0); expect(live(n, 'boot').length).toBe(6); run(n, 12, inHall); expect(live(n, 'boot').length).toBe(0);
  });

  it('the mobile hangs over the bed only when she is in the kids room, and swings', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'mob').length).toBe(0);
    run(n, 3, inKids); expect(live(n, 'mobStar').length).toBe(3); const s = one(n, 'mobStar', 0), x0 = s.x; run(n, 2, inKids); expect(s.x).not.toBe(x0);
    expect(one(n, 'mobStar', 0).y).toBeLessThan(NOOKS.mobile.y); expect(live(n, 'mobString').length).toBe(3);
  });

  it('reduced motion: no toast or boots, a still mobile, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inKitchen, inHall, inKids]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    for (const [k, f, c] of [['toast', toastDay, inKitchen], ['boot', bootDay, inHall]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k === 'boot' ? 'mouse' : 'toast').length, k).toBe(0); expect(live(m.n, k === 'boot' ? 'boot' : 'toast').length, k).toBe(0); }
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKids); expect(live(m.n, 'mobStar').length).toBe(3); const x = one(m.n, 'mobStar', 1).x; run(m.n, 5, inKids); expect(one(m.n, 'mobStar', 1).x).toBe(x);
  });

  it('lite draws none, and nothing grows or reads a clock', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(bootDay) }); l.n.force('boot'); run(l.n, 5, inHall); expect(live(l.n, 'boot').length).toBe(0); run(l.n, 3, inKids); expect(live(l.n, 'mob').length).toBe(0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inKitchen, inHall, inKids]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['toasts', 'boots']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
});
