// Greenhouse beauty pass 41: a rare fox cub on the south lawn at dusk and dawn; the dust puffs lifted clear of the sparrow; the sleeping bat with tiny ears, wing folds and feet. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const FA = [L.FOX_AT, L.FOX_AT + L.FOX_DOTS], RA = [L.ROOST_AT, L.ROOST_AT + L.ROOST_DOTS], DA = [L.DUST_AT, L.DUST_AT + L.DUST_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 19, force: { fox: 1, dust: 1, roost: 1 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);

describe('pass 41 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(FA[1]).toBe(L.LIVING_COUNT); expect(RA[1]).toBe(FA[0]);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the fox cub', () => {
  it('trots in from the west, sniffs with its nose low, looks up, trots off east and is gone', () => {
    const inn = S(2.5), sniff = S(L.FOX.sniff - 2), up = S(L.FOX.look + 0.5), off = S(L.FOX.look + 2.5), gone = S(L.FOX.go + 3);
    const hx = (w) => w.get(FA[0])[0], hy = (w) => w.get(FA[0] + 1)[1];
    expect(shown(sniff, ...FA)).toBe(L.FOX_DOTS); expect(shown(S(8, { lite: true }), ...FA)).toBe(L.FOX_DOTS - 1); expect(shown(gone, ...FA)).toBe(0);
    expect(hx(inn)).toBeLessThan(L.FOX.stop - 1); expect(Math.abs(hx(sniff) - L.FOX.stop)).toBeLessThan(0.05); expect(hx(off)).toBeGreaterThan(L.FOX.stop + 0.5);
    expect(hy(sniff)).toBeLessThan(hy(up) - 0.1); // the head dips to sniff
    expect(new Set([2.5, 2.6, 2.7, 2.8].map((c) => S(c).get(FA[0] + 9)[0])).size).toBeGreaterThan(1); // the stockings step
    expect(sniff.get(FA[0] + 8)[0]).toBeLessThan(sniff.get(FA[0])[0]); // the brush trails behind
  });
  it('is rare, at dusk and dawn only, dry, and goes when she is close', () => {
    expect(shown(S(8, { hour: 12 }), ...FA)).toBe(0); expect(shown(S(8, { hour: 6 }), ...FA)).toBe(L.FOX_DOTS); expect(shown(S(8, { hour: 12, dusk: true }), ...FA)).toBe(L.FOX_DOTS);
    expect(shown(S(8, {}, { rain: 1 }), ...FA)).toBe(0); expect(shown(S(8, { force: { fox: 0 } }), ...FA)).toBe(0);
    expect(shown(S(8, {}, { cat: { x: 14.6, z: 28.4 } }), ...FA)).toBe(0);
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.fox) n++; expect(n).toBeGreaterThan(55); expect(n).toBeLessThan(105);
  });
});

describe('the nits from pass 40', () => {
  it('the dust puffs rise above and behind the sparrow, not through it', () => {
    const w = S(6, { hour: 12 }), bird = w.get(DA[0] + 1);
    for (const q of [8, 9, 10, 11]) { const p = w.get(DA[0] + q); expect(p[1]).toBeGreaterThan(bird[1] + 0.2); expect(p[2]).toBeGreaterThan(bird[2] + 0.2); }
  });
  it('the sleeping bat has tiny ears, wing folds and feet, and the wing fold follows the stretch', () => {
    const w = S(2, { hour: 12 }), st = S(10.75, { hour: 12 });
    expect(L.ROOST_DOTS).toBe(13); expect(shown(w, ...RA)).toBe(13);
    expect(w.get(RA[0] + 2)[4]).toBeLessThan(0.14 * 3); // tiny ears, smaller than before
    expect(w.get(RA[0] + 12)[1]).toBeGreaterThan(w.get(RA[0])[1]); // the feet are above the body, gripping the eave
    expect(st.get(RA[0] + 11)[0]).toBeGreaterThan(w.get(RA[0] + 11)[0] + 0.1); // a wing fold opens with the stretch
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.ROOST_AT));
    const ref = pic(19, 1, 0, true, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(7, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true, hour: 12 }), 5); expect(shown(w, ...FA)).toBe(L.FOX_DOTS); expect(L.foxAt(1, true)).toEqual(L.foxAt(99, true));
  });
});
