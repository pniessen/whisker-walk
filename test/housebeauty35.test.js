// The Old House, beauty pass 35: a metronome on the parlour piano's lid (and the alarm clock's brighter, rimmed bells). Numbers only; the hour comes in as `now`.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, p = 'met') => n.slots.filter((s) => new RegExp('^' + p + '[A-Z]').test(s.kind) && s.f.on > 0 && s.f.g > 0);
const inParlour = { x: 8.7, y: 0, z: 8.5 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 35 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; the metronome is crisp, none on lite; the clock bells have rims drawn before them', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), m = p.filter((s) => /^met[A-Z]/.test(s.kind));
    expect(m.length).toBe(7); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => /^met[A-Z]/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^met[A-Z]/.test(s.kind)).length).toBe(5);
    for (const rung of [0, 1]) { const q = nooksPlan(rung); const rim = q.findIndex((s) => s.kind === 'clkRim'), bell = q.findIndex((s) => s.kind === 'clkBell'); expect(rim).toBeGreaterThan(-1); expect(rim).toBeLessThan(bell); expect(q.filter((s) => s.kind === 'clkBell').length).toBe(2); }
    const bell = p.find((s) => s.kind === 'clkBell'), rimS = p.find((s) => s.kind === 'clkRim'); expect(rimS.size).toBeGreaterThan(bell.size); expect(rimS.rgb[0] + rimS.rgb[1] + rimS.rgb[2]).toBeLessThan(0.1); expect(bell.rgb[1]).toBeGreaterThan(0.7);
  });

  it('it is alive in the parlour only, sits on the piano and its rod swings to both sides', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inParlour); expect(live(n).length).toBe(7);
    const w = n.slots.find((s) => s.kind === 'metWeight'); let lo = 9, hi = -9;
    for (let i = 0; i < 400; i++) { run(n, 0.03, inParlour, 0.03); lo = Math.min(lo, w.f.x); hi = Math.max(hi, w.f.x); }
    expect(lo).toBeLessThan(NOOKS.met.x - 0.08); expect(hi).toBeGreaterThan(NOOKS.met.x + 0.08);
    for (const s of n.slots.filter((q) => /^met[A-Z]/.test(q.kind))) { expect(Math.abs(s.f.x - NOOKS.met.x)).toBeLessThan(0.3); expect(s.f.y).toBeGreaterThan(NOOKS.met.y); expect(s.f.y).toBeLessThan(NOOKS.met.y + 0.4); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });

  it('reduced motion: upright and still, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inParlour); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); const w = m.n.slots.find((s) => s.kind === 'metWeight'); expect(w.f.x).toBeCloseTo(NOOKS.met.x, 6); run(m.n, 30, inParlour); expect(w.f.x).toBeCloseTo(NOOKS.met.x, 6);
  });

  it('lite draws none; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inParlour); expect(live(l.n).length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inParlour); expect(voice.nooks.length).toBe(n0); expect(calls.some((c) => c[0] === 'tune')).toBe(false);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
