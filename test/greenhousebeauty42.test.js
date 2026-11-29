// Greenhouse beauty pass 42: a rare grey heron on the fountain's north rim. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const HA = [L.HERON_AT, L.HERON_AT + L.HERON_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { heron: 1 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const H = L.HERON, T = (t, n = 0) => n * H.cycle + H.strike + t;

describe('pass 42 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(HA[1]).toBe(L.HERON_END);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the heron', () => {
  it('stands tall, strikes at the water with its head low, rises, and sometimes holds a fish it swallows', () => {
    const up = S(2), low = S(T(H.down + 0.3)), back = S(T(H.down + H.hold + H.up + 0.2)), fish = S(T(H.down + H.hold + H.up + 0.3)), odd = S(T(H.down + H.hold + H.up + 0.3, 1));
    const hy = (w) => w.get(L.HERON_AT + L.HERON_HEAD)[1], hz = (w) => w.get(L.HERON_AT + L.HERON_HEAD)[2];
    expect(shown(up, ...HA)).toBe(L.HERON_DOTS - 1); expect(shown(S(2, { lite: true }), ...HA)).toBe(L.HERON_DOTS - 2);
    expect(hy(low)).toBeLessThan(hy(up) - 0.9); expect(hz(low)).toBeGreaterThan(hz(up) + 0.5); // the head reaches down and out over the water
    expect(hy(back)).toBeGreaterThan(hy(up) - 0.1);
    expect(shown(fish, ...HA)).toBe(L.HERON_DOTS); expect(shown(odd, ...HA)).toBe(L.HERON_DOTS - 1);
    expect(L.heronAt(T(H.down + H.hold + H.up + H.gulp + 1)).fish).toBe(0);
  });
  it('has a long S-neck of four dots, a thin dark crest line and two stilt legs of two dots each (pass 43 nit)', () => {
    const w = S(2), at = (i) => w.get(L.HERON_AT + i), z = (i) => at(i)[2], y = (i) => at(i)[1];
    expect(L.HERON_DOTS).toBe(18); expect(L.HERON_HEAD).toBe(11);
    for (const i of [3, 4, 5, 6]) expect(at(i)[4]).toBeLessThan(0.13); // thin legs, two a side
    expect(Math.abs(at(3)[0] - at(5)[0])).toBeGreaterThan(0.15); expect(y(4)).toBeGreaterThan(y(3)); expect(y(6)).toBeGreaterThan(y(5));
    for (let i = 7; i < 10; i++) expect(y(i + 1)).toBeGreaterThan(y(i)); // the neck climbs
    expect(z(8)).toBeLessThan(z(7) - 0.05); expect(z(9)).toBeGreaterThan(z(8) + 0.05); // the S: back, then forward
    expect(at(12)[5].every((c) => c < 0.2)).toBe(true); expect(at(12)[4]).toBeLessThan(0.12); expect(z(12)).toBeLessThan(z(11)); // a thin dark crest trailing back from the head
  });
  it('is rare, by day only, dry, and gone when she is close', () => {
    expect(shown(S(2, { hour: 23 }), ...HA)).toBe(0); expect(shown(S(2, {}, { rain: 1 }), ...HA)).toBe(0); expect(shown(S(2, { force: { heron: 0 } }), ...HA)).toBe(0);
    expect(shown(S(2, {}, { cat: { x: L.FLY_AT.x, z: L.FLY_AT.z - 2.5 } }), ...HA)).toBe(0);
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.heron) n++; expect(n).toBeGreaterThan(55); expect(n).toBeLessThan(105);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.HERON_AT && j < L.HERON_END));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HA)).toBe(L.HERON_DOTS - 1); expect(L.heronAt(1, true)).toEqual(L.heronAt(99, true));
  });
});
