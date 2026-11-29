// The Old House, beauty pass 38: a hamster in a wheel on the hall console. Numbers only; no clock is read.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const isH = (q) => /^ham[A-Z]/.test(q.kind);
const live = (n) => n.slots.filter((s) => isH(s) && s.f.on > 0 && s.f.g > 0);
const inHall = { x: -1, y: 0, z: 4 }, nowhere = { x: 60, y: 0, z: 30 };
const D = NOOKS.ham;

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 38 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung; crisp, none on lite', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const m = nooksPlan(0).filter(isH); expect(m.length).toBe(14); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some(isH)).toBe(false); expect(nooksPlan(1).filter(isH).length).toBe(10);
  });

  it('alive in the hall only; the wheel turns while she runs and stops when she rests', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 1, inHall); expect(live(n).length).toBe(14);
    const ring = n.slots.filter((s) => s.kind === 'hamRing'), leg = n.slots.filter((s) => s.kind === 'hamLeg');
    const z0 = ring.map((s) => s.f.z); let moved = 0, legSpan = [1e9, -1e9];
    n.slots.forEach(() => 0); const t0 = n.state.t; expect(t0).toBeGreaterThan(0);
    // sample a whole cycle
    let maxStep = 0, prev = ring[0].f.z, still = 0;
    for (let i = 0; i < Math.round(D.cycle / 0.05); i++) { run(n, 0.05, inHall, 0.05); const z = ring[0].f.z; maxStep = Math.max(maxStep, Math.abs(z - prev)); if (Math.abs(z - prev) < 1e-9) still++; prev = z; legSpan = [Math.min(legSpan[0], leg[0].f.z), Math.max(legSpan[1], leg[0].f.z)]; if (Math.abs(z - z0[0]) > 0.05) moved++; }
    expect(moved).toBeGreaterThan(20); expect(still).toBeGreaterThan(40); expect(legSpan[1] - legSpan[0]).toBeGreaterThan(0.03);
    for (const s of n.slots.filter(isH)) { expect(Math.abs(s.f.x - D.x)).toBeLessThan(1e-9); expect(Math.abs(s.f.z - D.z)).toBeLessThan(0.25); expect(s.f.y).toBeGreaterThan(D.y); expect(s.f.y).toBeLessThan(D.y + 0.4); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });

  it('the wheel is seamless from one cycle to the next', () => {
    const { n } = mk(); const ring = n.slots.filter((s) => s.kind === 'hamRing'); run(n, 1, inHall);
    const rec = []; const t0 = n.state.t;
    run(n, D.cycle - (t0 % D.cycle), inHall); rec.push(ring.map((s) => s.f.z + s.f.y * 7));
    run(n, D.cycle, inHall); rec.push(ring.map((s) => s.f.z + s.f.y * 7));
    rec[0].forEach((v, i) => expect(v).toBeCloseTo(rec[1][i], 6));
  });

  it('reduced motion: still, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 8, inHall); return m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join()); };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    const m = mk({ reducedMotion: true }); run(m.n, 3, inHall); const b = m.n.slots.filter(isH); const z0 = b.map((s) => s.f.z); run(m.n, 30, inHall); b.forEach((s, i) => expect(s.f.z).toBeCloseTo(z0[i], 9));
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
