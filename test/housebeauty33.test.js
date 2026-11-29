// The Old House, beauty pass 33: a garden wrener that lets herself down a thread on the cellar's jar shelf. Numbers only; the hour comes in as `now`.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n) => n.slots.filter((s) => s.kind.startsWith('wren') && s.f.on > 0 && s.f.g > 0);
const inParlour = { x: 12.0, y: 0, z: 7.3 }, nowhere = { x: 60, y: 0, z: 30 };


describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 33 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung (read from the constants); the wrener is crisp and has no lite look', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0).filter((s) => s.kind.startsWith('wren'));
    expect(p.length).toBe(6); for (const s of p) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('wren'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('wren')).length).toBe(5);
  });

  it('she is alive in the parlour only, sits on the mantel and hops to the other side', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inParlour); expect(live(n).length).toBe(6);
    const b = n.slots.find((s) => s.kind === 'wrenBody'); let lo = 9, hi = -9, ylo = 9, yhi = -9;
    for (let i = 0; i < 800; i++) { run(n, 0.03, inParlour, 0.03); lo = Math.min(lo, b.f.z); hi = Math.max(hi, b.f.z); ylo = Math.min(ylo, b.f.y); yhi = Math.max(yhi, b.f.y); }
    expect(hi - lo).toBeGreaterThan(NOOKS.wren.gap * 0.9); expect(hi - lo).toBeLessThan(NOOKS.wren.gap * 1.1); expect(ylo).toBeGreaterThan(NOOKS.wren.y); expect(yhi - ylo).toBeGreaterThan(0.05);
    for (const s of n.slots.filter((q) => q.kind.startsWith('wren'))) { expect(Math.abs(s.f.x - NOOKS.wren.x)).toBeLessThan(0.01); expect(Math.abs(s.f.z - NOOKS.wren.z)).toBeLessThan(0.4); expect(s.f.y).toBeGreaterThan(NOOKS.wren.y); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });

  it('reduced motion: still, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inParlour); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); const ys = live(m.n).map((s) => s.f.y); run(m.n, 30, inParlour); expect(live(m.n).map((s) => s.f.y)).toEqual(ys); expect(ys.length).toBe(6);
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
