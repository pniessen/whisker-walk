// Greenhouse beauty pass 31: the skep and the toad redrawn with a clear outline (1.3x), and a grasshopper on the south lawn. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const B0 = 666, HIVE = [B0, B0 + 20], TOAD = [B0 + 20, B0 + 35], HOP = [B0 + 54, B0 + 61], E = L.LIVING_COUNT;
const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

describe('pass 31 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(E).toBeGreaterThanOrEqual(HOP[1]); // slots 666-726 are pass 31's; later passes append
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the redrawn skep', () => {
  it('has a crown, an arched door, darker alternate coils and stands 1.3x taller than before', () => {
    const w = collect(mk(), 3), top = w.get(B0 + 1)[1], sz = (i) => w.get(B0 + i)[4];
    expect(sz(1)).toBeGreaterThan(1.5); expect(sz(1)).toBeGreaterThan(sz(3)); expect(sz(3)).toBeGreaterThan(sz(5)); // coils narrow upward
    const lum = (i) => w.get(B0 + i)[5].reduce((a, b) => a + b, 0); expect(lum(2)).toBeLessThan(lum(1) * 0.9); expect(lum(4)).toBeLessThan(lum(3) * 0.9);
    const door = w.get(B0 + 6), arch = w.get(B0 + 15), knob = w.get(B0 + 16);
    expect(arch[1]).toBeGreaterThan(door[1]); expect(arch[5][0]).toBeLessThan(0.2); expect(knob[1]).toBeGreaterThan(w.get(B0 + 5)[1]); expect(top).toBeLessThan(knob[1]);
    for (const q of [15, 16, 17, 18, 19]) expect(w.get(B0 + q)[3]).toBeGreaterThan(0.85); for (const q of [17, 18, 19]) expect(w.get(B0 + q)[5][0]).toBeLessThan(0.4); // three dark seams
  });
});

describe('the redrawn toad', () => {
  it('is bigger, with three warts, bulging eyes with dark pupils that vanish in a blink and a paler throat', () => {
    const T = (c) => collect(mk({ hour: 19, dusk: true, force: { toad: 1 } }), c), a = T(1);
    expect(a.get(TOAD[0])[4]).toBeGreaterThan(1.5); expect(a.get(TOAD[0] + 3)[4]).toBeGreaterThan(0.9);
    expect(a.get(TOAD[0] + 4)[1]).toBeGreaterThan(0.3); expect(a.get(TOAD[0] + 6)[5][0]).toBeGreaterThan(0.9);
    expect(shown(a, ...TOAD)).toBe(12); expect(a.get(TOAD[0] + 13)[3]).toBeGreaterThan(0.9);
    const blink = T(8.6); expect(blink.get(TOAD[0] + 13)[3]).toBe(0); expect(blink.get(TOAD[0] + 14)[3]).toBe(0);
    expect(shown(collect(mk({ hour: 13, force: { toad: 1 } }), 1), ...TOAD)).toBe(0);
  });
});

describe('the grasshopper', () => {
  it('sits, crouches, leaps along an arc to a second spot and back; not at night, in winter or rain', () => {
    const G = (c, o = {}, x = {}) => collect(mk(o), c, x);
    expect(shown(G(2), ...HOP)).toBe(7); expect(shown(G(2, { hour: 22 }), ...HOP)).toBe(0); expect(shown(G(2, { season: 'winter' }), ...HOP)).toBe(0); expect(shown(G(2, {}, { rain: 1 }), ...HOP)).toBe(0);
    const H = L.HOPPER, half = H.cycle / 2;
    expect(L.hopperAt(1).u).toBe(0); expect(L.hopperAt(half - H.leap / 2).u).toBeGreaterThan(0.2); expect(L.hopperAt(half - H.leap / 2).u).toBeLessThan(0.8); expect(L.hopperAt(half - H.leap / 2).h).toBeGreaterThan(0.9);
    expect(L.hopperAt(half + 1).u).toBe(1); expect(L.hopperAt(half + 1).dir).toBe(-1); expect(L.hopperAt(half - 1).dir).toBe(1);
    expect(L.hopperAt(half - H.leap - 0.1).crouch).toBeGreaterThan(0.5); expect(L.hopperAt(1).crouch).toBe(0);
    const sit = G(1).get(HOP[0] + 1), air = G(half - H.leap / 2).get(HOP[0] + 1), there = G(half + 2).get(HOP[0] + 1);
    expect(air[1]).toBeGreaterThan(sit[1] + 0.5); expect(there[0] - sit[0]).toBeCloseTo(H.dx, 1); expect(there[2] - sit[2]).toBeCloseTo(H.dz, 1);
    for (let i = 0; i < 400; i++) { const v = G(i * 0.1).get(HOP[0] + 1); expect(v[1]).toBeGreaterThan(0.05); expect(v[1]).toBeLessThan(1.2); }
    expect(L.hopperAt(3, true)).toEqual(L.hopperAt(99, true));
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { toad: 1, nest: 1, bats: 1, rabbit: 1, hedgehog: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HOP)).toBe(7);
  });
});
