// The Old House, beauty pass 19 (a trim, plus two small things): a moth round the cellar's firefly jar and a feather that falls from the library owl's perch.
// Numbers and the voice's pooled points only; the hour comes in as `now` (nothing here reads it) and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(20), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const f1 = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inLibrary = { x: -10, y: 0, z: 6 }, inCellar = { x: 28, y: -1.8, z: -3 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 19 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung and holds the moth and the feather (the body and the feather crisp); lite has neither', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0); for (const k of ['mothBody', 'mothWing', 'owlFeather']) expect(p.some((s) => s.kind === k), k).toBe(true);
    expect(p.find((s) => s.kind === 'mothBody').hard).toBe(1); expect(p.find((s) => s.kind === 'owlFeather').hard).toBe(1); expect(p.find((s) => s.kind === 'mothWing').hard).toBe(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('moth') || s.kind === 'owlFeather')).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'mothWing')).toBe(true);
  });

  it('the moth flutters round the jar in the cellar, wings beating; nothing when she is far', () => {
    const { n } = mk(); run(n, 3, inCellar); const b = f1(n, 'mothBody'), w = f1(n, 'mothWing'); expect(live(n, 'moth').length).toBe(2);
    let xl = 99, xh = -99, sl = 9, sh = 0; for (let i = 0; i < 80; i++) { n.update(0.1, inCellar); xl = Math.min(xl, b.x); xh = Math.max(xh, b.x); sl = Math.min(sl, w.size); sh = Math.max(sh, w.size); }
    expect(xh - xl).toBeGreaterThan(0.3); expect(Math.hypot(b.x - NOOKS.jar.x, b.z - NOOKS.jar.z)).toBeLessThan(0.6); expect(sh - sl).toBeGreaterThan(0.1); expect(b.y).toBeGreaterThan(NOOKS.jar.y);
    const far = mk(); run(far.n, 3, nowhere); expect(live(far.n, 'moth').length).toBe(0);
  });

  it('the feather falls from the owl\'s perch to the floor now and then, swaying, and is gone between', () => {
    const { n } = mk(); run(n, 1, inLibrary); const f = f1(n, 'owlFeather'); let seen = 0, ymax = -9, ymin = 9, xl = 99, xh = -99, off = 0;
    for (let i = 0; i < 400; i++) { n.update(0.1, inLibrary); if (f.on > 0 && f.g > 0) { seen++; ymax = Math.max(ymax, f.y); ymin = Math.min(ymin, f.y); xl = Math.min(xl, f.x); xh = Math.max(xh, f.x); } else off++; }
    expect(seen).toBeGreaterThan(30); expect(off).toBeGreaterThan(100); expect(ymax).toBeGreaterThan(NOOKS.owl.y - 0.6); expect(ymin).toBeLessThan(0.6); expect(xh - xl).toBeGreaterThan(0.1);
    const far = mk(); run(far.n, 30, nowhere); expect(live(far.n, 'owlFeather').length).toBe(0);
  });

  it('reduced motion: no feather, the moth still, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inLibrary, inCellar]) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inLibrary); expect(live(m.n, 'owlFeather').length).toBe(0); run(m.n, 3, inCellar); const b = f1(m.n, 'mothBody'), x = b.x; run(m.n, 6, inCellar); expect(b.x).toBe(x); expect(live(m.n, 'moth').length).toBe(2);
  });

  it('the trim keeps the rare moments: once a day, and the file stays free of clocks, random numbers, textures, tunes and banned words', () => {
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: 3 }); const big = { x: 0, y: 0, z: 6 }; run(m.n, 40, big); const s1 = [m.n.state.planes, m.n.state.balls, m.n.state.balloons, m.n.state.bunnies]; run(m.n, 120, big); expect([m.n.state.planes, m.n.state.balls, m.n.state.balloons, m.n.state.bunnies].every((v, i) => v === s1[i] && v <= 1)).toBe(true);
  });
});
