// The Old House, beauty pass 29: a caterpillar on the solarium's side table. Numbers only; the hour comes in as `now`.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n) => n.slots.filter((s) => s.kind.startsWith('larva') && s.f.on > 0 && s.f.g > 0);
const body = (n, k) => n.slots.find((s) => s.kind === 'larvaBody' && s.k === k).f;
const head = (n) => n.slots.find((s) => s.kind === 'larvaHead').f;
const inSolarium = { x: 24.5, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 29 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; lite has none; the shapes are crisp', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length;
    expect([cnt('larvaHead'), cnt('larvaBody'), cnt('larvaFeel')]).toEqual([1, 4, 2]);
    for (const s of p.filter((q) => q.kind.startsWith('larva'))) expect(s.hard, s.kind).toBe(1);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('larva'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('larva')).length).toBe(5);
  });

  it('it is drawn near the table only, stays round the table\'s top, inches along it and humps its back', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inSolarium); expect(live(n).length).toBe(7);
    const D = NOOKS.larva, h = head(n); let lo = 9, hi = -9, up = 0;
    for (let i = 0; i < 520; i++) { run(n, 0.1, inSolarium); lo = Math.min(lo, h.x); hi = Math.max(hi, h.x); for (let k = 0; k < 4; k++) { const b = body(n, k); up = Math.max(up, b.y - (D.y + 0.06)); expect(Math.hypot(b.x - D.x, b.z - D.z)).toBeCloseTo(D.r, 6); } expect(Math.hypot(h.x - D.x, h.z - D.z)).toBeCloseTo(D.r, 6); }
    expect(hi - lo).toBeGreaterThan(0.3); expect(up).toBeGreaterThan(0.02);
    for (let k = 0; k < 3; k++) expect(Math.hypot(body(n, k).x - body(n, k + 1).x, body(n, k).z - body(n, k + 1).z)).toBeLessThan(0.1);
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });

  it('reduced motion: one straight still caterpillar, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inSolarium); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inSolarium); const h = head(m.n), x0 = h.x, y0 = body(m.n, 1).y; run(m.n, 30, inSolarium);
    expect(h.x).toBe(x0); expect(body(m.n, 1).y).toBe(y0); expect(live(m.n).length).toBe(7);
  });

  it('lite draws none; no sound, no tune, no clock read; everything stays the same size', () => {
    const l = mk({ lite: true }); run(l.n, 5, inSolarium); expect(live(l.n).length).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) }; const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; run(n, 60, inSolarium); expect(calls.length).toBe(0); expect(voice.nooks.length).toBe(n0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
