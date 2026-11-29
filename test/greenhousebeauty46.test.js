// Greenhouse beauty pass 46: a rare peacock fans its train on the south lawn; the fawn's body dots 1.2x and lighter. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const PA = [L.PEA_AT, L.PEA_END];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { peacock: 1, woodp: 0, fawn: 0 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const P = L.PEA;

describe('pass 46 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(PA[0]).toBe(L.WOODP_END); expect(PA[1]).toBe(L.PEA_END); expect(L.PEA_DOTS).toBe(26);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBeGreaterThanOrEqual(L.PEA_END);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the peacock', () => {
  const spread = (w) => { const v = [...w.entries()].filter(([j, d]) => j >= L.PEA_AT + 7 && j < L.PEA_END && d).map(([, d]) => d); return [Math.max(...v.map((d) => d[0])) - Math.min(...v.map((d) => d[0])), Math.max(...v.map((d) => d[1]))]; };
  it('walks in, raises a wide fan of dots, shivers it, lowers it into a train and walks off', () => {
    expect(shown(S(P.up - 1), ...PA)).toBe(L.PEA_DOTS);
    const [wd, hi] = spread(S(P.up + 5)), [wd0, hi0] = spread(S(P.up - 1));
    expect(wd).toBeGreaterThan(1.6); expect(hi).toBeGreaterThan(1.3); // an arc of eyespots, tall and wide
    expect(hi0).toBeLessThan(0.4); expect(wd0).toBeGreaterThan(1.0); // lowered: a long low train
    const tip = (c) => collect(mk(), c).get(L.PEA_AT + 7)[1];
    expect(tip(P.up + 5)).not.toBe(tip(P.up + 5.05)); // the fan shivers
    expect(S(P.up + 5).get(L.PEA_AT + 7)[5][2]).toBeGreaterThan(0.5); // teal tips
    expect(shown(S(P.cycle - 1), ...PA)).toBe(0); expect(shown(S(P.up + 5, { lite: true }), ...PA)).toBe(L.PEA_DOTS - 1);
    const x = (c) => collect(mk(), c).get(L.PEA_AT)[0];
    expect(x(P.come + 1)).toBeCloseTo(P.stop - 0.6, 6); expect(x(P.go + P.walk - 2)).toBeLessThan(P.stop - 2);
  });
  it('is silent, rare, by day, dry and shy', () => {
    expect(shown(S(P.up + 5, { hour: 23 }), ...PA)).toBe(0); expect(shown(S(P.up + 5, {}, { rain: 1 }), ...PA)).toBe(0); expect(shown(S(P.up + 5, { force: { peacock: 0 } }), ...PA)).toBe(0);
    expect(shown(S(P.up + 5, {}, { cat: { x: P.stop, z: P.z } }), ...PA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.peacock) r++; expect(r).toBeGreaterThan(55); expect(r).toBeLessThan(105);
  });
});

describe('the fawn nit', () => {
  const w = collect(L.createLiving({ hour: 12, force: { fawn: 1, woodp: 0, peacock: 0 } }), L.FAWN.graze - 2), at = (k) => w.get(L.FAWN_AT + k);
  it('has bigger, lighter body dots', () => {
    const body = [0, 15, 16, 17, 18].map(at); expect(body[0][4]).toBeGreaterThanOrEqual(1.0); expect(body[1][4]).toBeGreaterThanOrEqual(0.9);
    expect(body.every((v) => v[5][0] > 0.8 && v[5][1] > 0.58 && v[5][2] < 0.4)).toBe(true);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.PEA_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...PA)).toBe(L.PEA_DOTS); expect(L.peaAt(1, true)).toEqual(L.peaAt(99, true));
  });
});
