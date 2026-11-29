// Greenhouse beauty pass 43: a rare magpie on the shed's flat roof (with pass 42's heron nit). Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const MA = [L.MAGPIE_AT, L.MAGPIE_AT + L.MAGPIE_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { magpie: 1 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const M = L.MAGPIE;

describe('pass 43 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(MA[1]).toBe(L.LIVING_COUNT); expect(MA[0]).toBe(L.HERON_END);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the magpie', () => {
  const head = (w) => w.get(L.MAGPIE_AT + 4);
  it('lands from the west, cocks its head, hops to the bead, picks it up and flies off with it', () => {
    const land = S(0.3), stand = S(M.land + 2), down = S(M.pick + 0.8), carry = S(M.up + 0.5), gone = S(M.gone + 3);
    expect(head(land)[0]).toBeLessThan(head(stand)[0] - 1); expect(head(land)[1]).toBeGreaterThan(head(stand)[1] + 0.5); // coming in high and from the west
    expect(head(down)[0]).toBeGreaterThan(head(stand)[0] + 0.8); // hopped east to the bead
    expect(head(down)[1]).toBeLessThan(head(stand)[1] - 0.1); // head down at it
    const bead = (w) => w.get(L.MAGPIE_AT + 11);
    expect(bead(stand)[0]).toBeGreaterThan(head(stand)[0] + 0.8); expect(bead(stand)[1]).toBeLessThan(head(stand)[1] - 0.15); // on the roof ahead
    expect(bead(carry)[0]).toBeGreaterThan(head(carry)[0]); expect(bead(carry)[1]).toBeGreaterThan(head(carry)[1] - 0.1); // in its beak
    expect(shown(gone, ...MA)).toBe(0);
    expect(shown(stand, ...MA)).toBe(L.MAGPIE_DOTS); expect(shown(S(M.land + 2, { lite: true }), ...MA)).toBe(L.MAGPIE_DOTS - 1);
    const t1 = S(M.land + 3.0), t2 = S(M.land + 3.9); expect(head(t1)[1]).not.toBe(head(t2)[1]); // the head cocks
  });
  it('is rare, by day only, dry, and gone when she is close', () => {
    expect(shown(S(2, { hour: 23 }), ...MA)).toBe(0); expect(shown(S(2, {}, { rain: 1 }), ...MA)).toBe(0); expect(shown(S(2, { force: { magpie: 0 } }), ...MA)).toBe(0);
    expect(shown(S(M.land + 2, {}, { cat: { x: M.x, z: M.z } }), ...MA)).toBe(0);
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.magpie) n++; expect(n).toBeGreaterThan(55); expect(n).toBeLessThan(105);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.MAGPIE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...MA)).toBe(L.MAGPIE_DOTS); expect(L.magpieAt(1, true)).toEqual(L.magpieAt(99, true));
  });
});
