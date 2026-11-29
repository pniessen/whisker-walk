// Greenhouse beauty pass 44: a rare spotted fawn on the south lawn by day (with pass 43's magpie nit). Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const FA = [L.FAWN_AT, L.FAWN_AT + L.FAWN_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { fawn: 1 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const F = L.FAWN;

describe('pass 44 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(FA[0]).toBe(L.MAGPIE_END); expect(FA[1]).toBe(L.LIVING_COUNT);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the magpie nit', () => {
  const w = S(L.MAGPIE.land + 2, { force: { magpie: 1, fawn: 0 } }), at = (k) => w.get(L.MAGPIE_AT + k);
  it('has a big white belly, a bright beak and a long tail, on the lighter far edge of the roof', () => {
    expect(at(1)[4]).toBeGreaterThan(0.25); expect(at(1)[5].every((v) => v > 0.9)).toBe(true); // the white belly
    expect(at(5)[5][0]).toBeGreaterThan(0.9); expect(at(5)[5][2]).toBeLessThan(0.5); // a bright yellow-orange beak
    expect(at(7)[0] - at(9)[0]).toBeGreaterThan(0.3); expect(at(7)[4]).toBeGreaterThan(0.18); // a three-dot tail reaching back
    expect(L.MAGPIE.z).toBeLessThan(15); // the shed's centre is z 16: it stands by the far edge
  });
});

describe('the fawn', () => {
  const head = (w) => w.get(L.FAWN_AT + 4), body = (w) => w.get(L.FAWN_AT);
  it('steps in from the west, grazes, lifts its head with a flicking ear and flagging tail, and trots on east', () => {
    const come = S(1), graze = S(F.graze - 2), up = S(F.up + 1.5), go = S(F.go - 1), gone = S(F.cycle - 1);
    expect(body(come)[0]).toBeLessThan(F.stop - 2); expect(body(go)[0]).toBeGreaterThan(F.stop + 2);
    expect(head(graze)[1]).toBeLessThan(head(up)[1] - 0.15); // head down to graze, then up
    expect(head(up)[0]).toBeGreaterThan(body(up)[0] + 0.3); // the head is in front of the body
    const ear = (c) => collect(mk(), c).get(L.FAWN_AT + 7)[1]; expect(ear(F.up - 1.9)).not.toBe(ear(F.up - 1.6)); // the ears flick
    const tail = (c) => collect(mk(), c).get(L.FAWN_AT + 10)[1]; expect(tail(F.up - 1.9)).not.toBe(tail(F.up - 1.6)); // the tail flags
    expect(shown(gone, ...FA)).toBe(0);
    expect(shown(graze, ...FA)).toBe(L.FAWN_DOTS); expect(shown(S(F.graze - 2, { lite: true }), ...FA)).toBe(L.FAWN_DOTS - 1);
    const legs = (c) => [11, 12].map((k) => collect(mk(), c).get(L.FAWN_AT + k)[0]); expect(legs(1)[0]).not.toBe(legs(1.1)[0]); // legs swing when it walks
    expect(legs(F.graze - 3)[0]).toBeCloseTo(body(graze)[0] + 0.34 * 0.85, 6); // and stand square when it grazes
  });
  it('is rare, by day only, dry, and gone when she is close', () => {
    expect(shown(S(10, { hour: 23 }), ...FA)).toBe(0); expect(shown(S(10, {}, { rain: 1 }), ...FA)).toBe(0); expect(shown(S(10, { force: { fawn: 0 } }), ...FA)).toBe(0);
    expect(shown(S(F.graze - 2, {}, { cat: { x: F.stop, z: F.z } }), ...FA)).toBe(0);
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.fawn) n++; expect(n).toBeGreaterThan(55); expect(n).toBeLessThan(105);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.MAGPIE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...FA)).toBe(L.FAWN_DOTS); expect(L.fawnAt(1, true)).toEqual(L.fawnAt(99, true));
  });
});
