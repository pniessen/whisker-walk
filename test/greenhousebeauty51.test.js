// Greenhouse beauty pass 51: a rare red paper boat on the fountain basin; the pass 50 dove gets an orange beak, an eye ring and grey wing tips. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const BA = [L.BOAT_AT, L.BOAT_END], B = L.BOAT;
const mk = (o = {}) => L.createLiving({ hour: 12, force: { boat: 1, dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const at = (w, k) => w.get(L.BOAT_AT + k);

describe('pass 51 frame', () => {
  it('ends the frame; no clock, random number, playTune or banned word', () => {
    expect(BA[0]).toBe(L.DOVE_END); expect(BA[1]).toBe(L.LIVING_COUNT); expect(L.BOAT_DOTS).toBe(8);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the paper boat', () => {
  it('floats on the basin: red hull low, yellow sail above it, a wake behind', () => {
    const w = S(8), hull = at(w, 0), sail = at(w, 3), top = at(w, 5);
    expect(Math.hypot(hull[0] - B.x, hull[2] - B.z)).toBeGreaterThan(2); expect(Math.hypot(hull[0] - B.x, hull[2] - B.z)).toBeLessThan(3);
    expect(hull[5][0]).toBeGreaterThan(0.8); expect(hull[5][1]).toBeLessThan(0.3); expect(sail[5][1]).toBeGreaterThan(0.8);
    expect(sail[1]).toBeGreaterThan(hull[1] + 0.2); expect(top[1]).toBeGreaterThan(sail[1]); expect(at(w, 6)[0]).toBeLessThan(hull[0]);
    expect(shown(w, ...BA)).toBeGreaterThanOrEqual(L.BOAT_DOTS - 2);
  });
  it('drifts round the basin and rocks', () => {
    const a = L.boatAt(0), b = L.boatAt(20); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.5);
    for (const c of [0, 20, 60]) expect(Math.hypot(L.boatAt(c).x - B.x, L.boatAt(c).z - B.z)).toBeCloseTo(B.r, 5);
    const lean = []; for (let c = 0; c < 8; c += 0.1) lean.push(L.boatAt(c).lean); expect(Math.max(...lean)).toBeGreaterThan(0.9); expect(Math.min(...lean)).toBeLessThan(-0.9);
  });
  it('is by day, not in heavy rain, rare by the walk', () => {
    expect(shown(S(8, { hour: 23 }), ...BA)).toBe(0); expect(shown(S(8, {}, { rain: 1 }), ...BA)).toBe(0); expect(shown(S(8, { force: { boat: 0 } }), ...BA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.boat) r++; expect(r).toBeGreaterThan(70); expect(r).toBeLessThan(170);
  });
});

describe('the dove touch-ups', () => {
  const D = L.DOVE_AT, dv = (o = {}, x = {}) => collect(L.createLiving({ hour: 12, force: { dove: 1, boat: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o }), 8, x);
  it('orange beak, dark eye ring, two grey wing tips; no ring or eye on lite', () => {
    const w = dv(); expect(w.get(D + 5)[5][0]).toBeGreaterThan(0.9); expect(w.get(D + 5)[5][2]).toBeLessThan(0.3);
    const ring = w.get(D + 11), tip = w.get(D + 12), tip2 = w.get(D + 13);
    expect(ring[5][0]).toBeLessThan(0.3); expect(tip[5][2]).toBeGreaterThan(0.4); expect(tip[5][2]).toBeLessThan(0.6); expect(tip2[0]).toBeLessThan(tip[0]);
    expect(dv({ lite: true }).get(D + 11)).toBeNull();
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.BOAT_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.boatAt(1, true)).toEqual(L.boatAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...BA)).toBe(L.BOAT_DOTS);
  });
});
