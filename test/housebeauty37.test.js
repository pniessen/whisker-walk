// The Old House, beauty pass 37: a Newton's cradle on the library desk. Numbers only; no clock is read.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n) => n.slots.filter((s) => /^crad[A-Z]/.test(s.kind) && s.f.on > 0 && s.f.g > 0);
const inLib = { x: -9, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
const D = NOOKS.crad;

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 37 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; crisp, none on lite', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const m = nooksPlan(0).filter((s) => /^crad[A-Z]/.test(s.kind));
    expect(m.length).toBe(11); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => /^crad[A-Z]/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^crad[A-Z]/.test(s.kind)).length).toBe(8);
  });

  it('alive in the library only; the end balls swing out in turn, the middle three never move', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 1, inLib); expect(live(n).length).toBe(11);
    const b = n.slots.filter((s) => s.kind === 'cradBall'); expect(b.length).toBe(5);
    const rec = b.map(() => []);
    for (let i = 0; i < 170; i++) { run(n, 0.1, inLib); b.forEach((s, j) => rec[j].push(s.f.x)); }
    const span = (a) => Math.max(...a) - Math.min(...a);
    expect(span(rec[0])).toBeGreaterThan(0.03); expect(span(rec[4])).toBeGreaterThan(0.03);
    for (const j of [1, 2, 3]) expect(span(rec[j])).toBeLessThan(1e-9);
    // not both ends at once
    let both = 0; for (let i = 0; i < rec[0].length; i++) if (rec[0][i] < rec[1][0] - 0.075 * 1.0 - 0.02 && rec[4][i] > rec[3][0] + 0.075 + 0.02) both++; expect(both).toBe(0);
    for (const s of n.slots.filter((q) => /^crad[A-Z]/.test(q.kind))) { expect(Math.abs(s.f.x - D.x)).toBeLessThan(0.35); expect(s.f.y).toBeGreaterThan(D.y); expect(s.f.y).toBeLessThan(D.y + 0.3); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });

  it('reduced motion: still, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inLib); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inLib); const b = m.n.slots.filter((s) => s.kind === 'cradBall'); const x0 = b.map((s) => s.f.x); run(m.n, 30, inLib); b.forEach((s, i) => expect(s.f.x).toBeCloseTo(x0[i], 9));
  });

  it('lite draws none; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inLib); expect(live(l.n).length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inLib); expect(voice.nooks.length).toBe(n0); expect(calls.some((c) => c[0] === 'tune')).toBe(false);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
