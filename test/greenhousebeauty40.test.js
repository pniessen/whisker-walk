// Greenhouse beauty pass 40: a rare sparrow dust-bathing on the south lawn; a rare bat asleep under the shed eave. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const DA = [L.DUST_AT, L.DUST_AT + L.DUST_DOTS], RA = [L.ROOST_AT, L.ROOST_AT + L.ROOST_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { dust: 1, roost: 1 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);

describe('pass 40 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(RA[1]).toBe(L.ROOST_END); expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(RA[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the dust-bathing sparrow', () => {
  it('flies in from the west, bathes at the patch with dust rising, flies off east, leaves the patch', () => {
    const inn = S(0.5), bath = S(6), off = S(L.DUST.bathe + 1.5), gone = S(L.DUST.go + 3);
    expect(shown(bath, ...DA)).toBe(12); expect(shown(S(6, { lite: true }), ...DA)).toBe(11);
    expect(shown(gone, ...DA)).toBe(1); // only the bare patch
    const hx = (w) => w.get(DA[0] + 1)[0];
    expect(hx(inn)).toBeLessThan(L.DUST.x - 1); expect(Math.abs(hx(bath) - L.DUST.x)).toBeLessThan(0.4); expect(hx(off)).toBeGreaterThan(L.DUST.x + 0.5);
    expect(bath.get(DA[0] + 1)[1]).toBeLessThan(inn.get(DA[0] + 1)[1]); // low in the dust
    const puffs = [8, 9, 10, 11].map((q) => bath.get(DA[0] + q)); expect(Math.max(...puffs.map((v) => v[1]))).toBeGreaterThan(bath.get(DA[0])[1] + 0.1);
    const wing = (c) => S(c).get(DA[0] + 6)[1]; expect(new Set([6, 6.2, 6.4, 6.6].map(wing)).size).toBeGreaterThan(1); // it flutters
  });
  it('is rare, by day, dry, and goes when she is close; lite drops the eye', () => {
    expect(shown(S(6, { hour: 23 }), ...DA)).toBe(0); expect(shown(S(6, {}, { rain: 1 }), ...DA)).toBe(0); expect(shown(S(6, { force: { dust: 0 } }), ...DA)).toBe(0);
    expect(shown(S(6, {}, { cat: { x: L.DUST.x, z: L.DUST.z } }), ...DA)).toBe(1);
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.dust) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130);
  });
});

describe('the roosting bat', () => {
  it('hangs under the eave with head lowest, twitches an ear and stretches a wing; day only', () => {
    const w = S(2), st = S(10.75);
    expect(shown(w, ...RA)).toBe(L.ROOST_DOTS); expect(shown(S(2, { lite: true }), ...RA)).toBe(L.ROOST_DOTS - 1);
    expect(w.get(RA[0] + 1)[1]).toBeLessThan(w.get(RA[0])[1]); // head below body
    expect(Math.abs(w.get(RA[0])[2] - (L.ROOST.z))).toBeLessThan(1e-6);
    expect(st.get(RA[0] + 6)[0]).toBeGreaterThan(w.get(RA[0] + 6)[0] + 0.2); // the wing opens
    expect(st.get(RA[0] + 8)[0]).toBeGreaterThan(w.get(RA[0] + 8)[0] + 0.3);
    expect(shown(S(2, { hour: 23 }), ...RA)).toBe(0); expect(shown(S(2, { force: { roost: 0 } }), ...RA)).toBe(0);
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.roost) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.DUST_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...DA)).toBeGreaterThanOrEqual(11); expect(shown(w, ...RA)).toBe(L.ROOST_DOTS);
    expect(L.dustAt(1, true)).toEqual(L.dustAt(99, true)); expect(L.roostAt(1, true)).toEqual(L.roostAt(99, true));
  });
});
