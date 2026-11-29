// Greenhouse beauty pass 53: a rare folded paper plane thrown across the south lawn. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const UA = [L.PLANE_AT, L.PLANE_END], P = L.PLANE;
const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0 };
const mk = (o = {}) => L.createLiving({ hour: 12, force: { plane: 1, ...OFF }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const at = (w, k) => w.get(L.PLANE_AT + k);

describe('pass 53 frame', () => {
  it('ends the frame; no clock, random number, playTune or banned word', () => {
    expect(UA[0]).toBe(L.BUB_END); expect(UA[1]).toBe(L.LIVING_COUNT); expect(L.PLANE_DOTS).toBe(8);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the paper plane', () => {
  it('is thrown, swoops down across the lawn and lands on its belly', () => {
    const a = L.planeAt(2), b = L.planeAt(5), c = L.planeAt(P.land + 1);
    expect(b.x).toBeGreaterThan(a.x); expect(c.x).toBeCloseTo(P.x1, 5); expect(c.y).toBe(0); expect(c.air).toBe(0); expect(a.air).toBe(1);
    expect(a.y).toBeGreaterThan(b.y); expect(b.y).toBeGreaterThan(0);
    for (let t = 1.2; t < P.land; t += 0.4) { const p = L.planeAt(t); expect(p.x).toBeGreaterThanOrEqual(P.x0 - 0.01); expect(p.x).toBeLessThanOrEqual(P.x1 + 0.01); expect(p.y).toBeGreaterThanOrEqual(-0.01); expect(Math.abs(p.z - P.z)).toBeLessThan(0.6); }
    const w = S(4), nose = at(w, 0), tail = at(w, 2), wl = at(w, 3), wr = at(w, 4);
    expect(nose[0]).toBeGreaterThan(tail[0]); expect(wl[2]).toBeGreaterThan(wr[2]); expect(shown(w, ...UA)).toBe(8); expect(at(w, 7)[3]).toBeGreaterThan(0.2);
  });
  it('rests, then fades, and is gone until the next throw', () => {
    expect(shown(S(P.land + 4), ...UA)).toBe(7); expect(at(S(P.land + 4), 7)).toBeNull();
    expect(L.planeAt(P.gone + 1).a).toBe(0); expect(shown(S(P.gone + 1), ...UA)).toBe(0); expect(L.planeAt(P.cycle + 3).air).toBe(1);
  });
  it('is by day, not in rain or with her close, rare by the walk', () => {
    expect(shown(S(4, { hour: 23 }), ...UA)).toBe(0); expect(shown(S(4, {}, { rain: 1 }), ...UA)).toBe(0); expect(shown(S(P.land + 4, {}, { cat: { x: P.x1, z: P.z } }), ...UA)).toBe(0); expect(shown(S(4, { force: { plane: 0 } }), ...UA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.plane) r++; expect(r).toBeGreaterThan(70); expect(r).toBeLessThan(170);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: P.x1, z: P.z } }).entries()].filter(([j]) => j >= L.PLANE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.planeAt(1, true)).toEqual(L.planeAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...UA)).toBe(7);
  });
});
