// Greenhouse beauty pass 32: a rare kingfisher that dives at the fountain, and fireflies rising from the south lawn at dusk. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = L.LIVING_COUNT, B0 = 727, KING = [B0, B0 + 10], FIRE = [B0 + 10, B0 + 18];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { king: 1 }, ...o });

describe('pass 32 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(E).toBeGreaterThanOrEqual(FIRE[1]);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the kingfisher', () => {
  it('perches by day, dives, splashes and returns with a fish; rare; gone at night, in rain or when she is close', () => {
    const G = (c, o = {}, x = {}) => collect(mk(o), c, x), K = L.KING;
    expect(shown(G(2), ...KING)).toBe(8); // perched: breast, back, tail, head, cheek, two beak dots, eye
    expect(shown(G(2, { hour: 22 }), ...KING)).toBe(0); expect(shown(G(2, {}, { rain: 1 }), ...KING)).toBe(0);
    expect(shown(G(2, {}, { cat: { x: L.FLY_AT.x + 2.5, z: L.FLY_AT.z } }), ...KING)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 12, force: { king: 0 } }), 2), ...KING)).toBe(0);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.king) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(90);
    const perch = G(2).get(KING[0]), dive = G(K.dive + 0.7 * 0.5 + 0.35 * 0).get(KING[0]), under = G(K.dive + 1).get(KING[0]);
    expect(perch[1]).toBeCloseTo(K.y + 0.3, 2); expect(dive[0]).toBeLessThan(perch[0]); expect(under[0]).toBeLessThan(perch[0] - 1); expect(under[1]).toBeLessThan(perch[1] - 0.2);
    expect(shown(G(K.dive + 1.3), ...KING)).toBe(10); // splash ring and fish both show
    expect(shown(G(K.dive + 1.8), ...KING)).toBe(9); // back with the fish
    expect(G(K.dive + 4).get(KING[0])[1]).toBeCloseTo(perch[1], 2); expect(shown(G(K.dive + 4), ...KING)).toBe(8); // fish gulped
    expect(L.kingAt(1.234, true)).toEqual(L.kingAt(77, true));
  });
});

describe('the fireflies', () => {
  it('rise and blink at dusk and after dark; not by day, in winter or heavy rain; lite keeps two', () => {
    const F = (c, o = {}, x = {}) => collect(mk({ hour: 20, ...o }), c, x);
    let best = 0; for (let c = 0; c < 30; c += 0.7) best = Math.max(best, shown(F(c), ...FIRE)); expect(best).toBeGreaterThanOrEqual(4); expect(best).toBeLessThanOrEqual(8);
    expect(shown(F(3, { hour: 12 }), ...FIRE)).toBe(0); expect(shown(F(3, { season: 'winter' }), ...FIRE)).toBe(0); expect(shown(F(3, {}, { rain: 1 }), ...FIRE)).toBe(0);
    let lite = 0; for (let c = 0; c < 30; c += 0.7) lite = Math.max(lite, shown(F(c, { lite: true }), ...FIRE)); expect(lite).toBeLessThanOrEqual(4);
    for (let i = 0; i < 4; i++) { const T = 6 + 1.1 * i, at = (u) => L.fireflyAt(i, (((u - i * 0.29) % 1) + 1) % 1 * T), lo = at(0.05), hi = at(0.5); expect(hi.y).toBeGreaterThan(lo.y); expect(hi.y).toBeLessThan(2); expect(hi.z).toBeGreaterThan(24); expect(hi.z).toBeLessThan(29); }
    expect(L.fireflyAt(2, 5, true)).toEqual(L.fireflyAt(2, 99, true));
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...KING)).toBe(8); expect(shown(collect(mk({ reducedMotion: true }), 5), ...FIRE)).toBe(8);
  });
});
