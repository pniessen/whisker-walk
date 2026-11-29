// Greenhouse beauty pass 49: a goldfish circles the fountain basin. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const FA = [L.FISH_AT, L.FISH_END], F = L.FISH;
const mk = (o = {}) => L.createLiving({ hour: 12, force: { fish: 1, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const at = (w, k) => w.get(L.FISH_AT + k);

describe('pass 49 frame', () => {
  it('ends the frame; no clock, random number, playTune or banned word', () => {
    expect(FA[0]).toBe(L.HEN_END); expect(FA[1]).toBe(L.DOVE_AT); expect(L.FISH_DOTS).toBe(7);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the goldfish', () => {
  it('stays in the basin, orange, forked tail behind it, one eye (not on lite)', () => {
    for (let c = 0; c < 60; c += 3.7) {
      const f = L.fishAt(c); expect(Math.hypot(f.x - F.x, f.z - F.z)).toBeCloseTo(F.r, 6);
    }
    const w = S(2), b = at(w, 0);
    expect(shown(w, ...FA)).toBeGreaterThanOrEqual(L.FISH_DOTS - 1); expect(b[5][0]).toBeGreaterThan(0.9); expect(b[5][2]).toBeLessThan(0.3);
    const lobes = [3, 4].map((k) => at(w, k)), tail = at(w, 2);
    expect(Math.hypot(lobes[0][0] - lobes[1][0], lobes[0][2] - lobes[1][2])).toBeGreaterThan(0.15); // the fork
    expect(Math.hypot(lobes[0][0] - b[0], lobes[0][2] - b[2])).toBeGreaterThan(Math.hypot(tail[0] - b[0], tail[2] - b[2]));
    expect(shown(S(2, { lite: true }), ...FA)).toBe(shown(w, ...FA) - 1);
  });
  it('flicks its tail, circles on, and rises to leave a ring', () => {
    const wag = []; for (let c = 0; c < 2; c += 0.05) wag.push(L.fishAt(c).wag);
    expect(Math.max(...wag)).toBeGreaterThan(0.9); expect(Math.min(...wag)).toBeLessThan(-0.9);
    expect(L.fishAt(0).x).not.toBeCloseTo(L.fishAt(6).x, 2);
    expect(L.fishAt(F.rise + 0.7).rise).toBeGreaterThan(0.9); expect(L.fishAt(1).rise).toBe(0);
    expect(L.fishAt(F.rise + F.up / 2 + 2).ring).toBeGreaterThan(0.2); expect(L.fishAt(1).ring).toBe(0);
    expect(shown(S(F.rise + F.up * 0.7), ...FA)).toBe(L.FISH_DOTS - 0); // the ring is the seventh dot
  });
  it('is by day, not in winter or heavy rain, rare by the walk', () => {
    expect(shown(S(2, { hour: 23 }), ...FA)).toBe(0); expect(shown(S(2, { season: 'winter' }), ...FA)).toBe(0);
    expect(shown(S(2, {}, { rain: 1 }), ...FA)).toBe(0); expect(shown(S(2, { force: { fish: 0 } }), ...FA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.fish) r++; expect(r).toBeGreaterThan(120); expect(r).toBeLessThan(200);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.FISH_AT && j < L.FISH_END));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.fishAt(1, true)).toEqual(L.fishAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...FA)).toBe(L.FISH_DOTS - 1); // the still fish has no ring
  });
});
