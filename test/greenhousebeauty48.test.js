// Greenhouse beauty pass 48: a rare hen leads three chicks across the south lawn. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const HA = [L.HEN_AT, L.HEN_END];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { hen: 1, peacock: 0, woodp: 0, fawn: 0 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const H = L.HEN, at = (w, k) => w.get(L.HEN_AT + k);

describe('pass 48 frame', () => {
  it('ends the frame; no clock, random number, playTune or banned word', () => {
    expect(HA[0]).toBe(L.PEA_END); expect(HA[1]).toBe(L.LIVING_COUNT); expect(L.HEN_DOTS).toBe(16);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the hen', () => {
  it('walks in with three chicks behind her, pecks, and walks off west', () => {
    expect(shown(S(H.peck + 3), ...HA)).toBe(L.HEN_DOTS);
    const w = S(H.come + 0.5), body = at(w, 0);
    for (const k of [10, 12, 14]) expect(at(w, k)[0]).toBeGreaterThan(body[0] + 0.6); // chicks trail east of her
    for (const k of [10, 12, 14]) expect(at(w, k)[5][2]).toBeLessThan(0.5); // yellow
    expect(at(w, 6)[5][0]).toBeGreaterThan(0.8); expect(at(w, 6)[5][1]).toBeLessThan(0.35); // a red comb, on the head
    expect(at(w, 7)[0]).toBeLessThan(at(w, 5)[0] + 0.6);
    const x = (c) => at(collect(mk(), c), 0)[0];
    expect(x(H.come + 1)).toBeCloseTo(H.stop, 6); expect(x(H.go + H.walk - 1.5)).toBeLessThan(H.stop - 4);
    expect(shown(S(H.cycle - 1), ...HA)).toBe(0); expect(shown(S(H.peck + 3, { lite: true }), ...HA)).toBe(L.HEN_DOTS - 1);
  });
  it('pecks: the head dips and rises; the chicks peck at their own beat', () => {
    const hy = (c) => at(collect(mk(), c), 5)[1], ys = []; for (let c = H.peck + 1; c < H.peck + 4; c += 0.1) ys.push(hy(c));
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.2);
    const cy = (c) => at(collect(mk(), c), 11)[1], ch = []; for (let c = H.peck + 1; c < H.peck + 4; c += 0.1) ch.push(cy(c));
    expect(Math.max(...ch) - Math.min(...ch)).toBeGreaterThan(0.05);
  });
  it('is silent, rare, by day, dry and shy', () => {
    expect(shown(S(H.peck + 3, { hour: 23 }), ...HA)).toBe(0); expect(shown(S(H.peck + 3, {}, { rain: 1 }), ...HA)).toBe(0); expect(shown(S(H.peck + 3, { force: { hen: 0 } }), ...HA)).toBe(0);
    expect(shown(S(H.peck + 3, {}, { cat: { x: H.stop, z: H.z } }), ...HA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.hen) r++; expect(r).toBeGreaterThan(55); expect(r).toBeLessThan(105);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.HEN_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HA)).toBe(L.HEN_DOTS); expect(L.henAt(1, true)).toEqual(L.henAt(99, true));
  });
});
