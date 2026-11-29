// Greenhouse beauty pass 50: a rare white dove on the west court lamp. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const DA = [L.DOVE_AT, L.DOVE_END], D = L.DOVE;
const mk = (o = {}) => L.createLiving({ hour: 12, force: { dove: 1, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const at = (w, k) => w.get(L.DOVE_AT + k);

describe('pass 50 frame', () => {
  it('ends the frame; no clock, random number, playTune or banned word', () => {
    expect(DA[0]).toBe(L.FISH_END); expect(DA[1]).toBe(L.LIVING_COUNT); expect(L.DOVE_DOTS).toBe(11);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the dove', () => {
  it('sits on the lamp globe: white body, grey wing, head above, tail behind, one eye (not on lite)', () => {
    const w = S(8), body = at(w, 0), head = at(w, 4);
    expect(Math.hypot(body[0] - D.x, body[2] - D.z)).toBeLessThan(0.1); expect(body[1]).toBeGreaterThan(D.y);
    expect(body[5][0]).toBeGreaterThan(0.9); expect(at(w, 1)[5][2]).toBeGreaterThan(0.6); expect(head[1]).toBeGreaterThan(body[1] + 0.05);
    expect(at(w, 2)[0]).toBeLessThan(body[0]); expect(shown(w, ...DA)).toBe(L.DOVE_DOTS - 2); // no raised wings while sitting
    expect(shown(S(8, { lite: true }), ...DA)).toBe(L.DOVE_DOTS - 3);
  });
  it('flies in, bobs, fans its tail and flies off', () => {
    expect(L.doveAt(0).dy).toBeGreaterThan(1); expect(L.doveAt(D.land + 1).dy).toBe(0); expect(L.doveAt(D.away).vis).toBe(0);
    const bob = []; for (let c = D.land + 1; c < D.go - 1; c += 0.1) bob.push(L.doveAt(c).bob);
    expect(Math.max(...bob)).toBeGreaterThan(0.9); expect(Math.min(...bob)).toBe(0);
    expect(L.doveAt(D.fluff + 1).fan).toBeGreaterThan(0.9); expect(L.doveAt(2).fan).toBe(0);
    const flap = []; for (let c = 0; c < 1; c += 0.02) flap.push(L.doveAt(c).flap);
    expect(Math.max(...flap)).toBeGreaterThan(0.9); expect(Math.min(...flap)).toBeLessThan(0.1);
    expect(shown(S(1), ...DA)).toBe(L.DOVE_DOTS); // wings up
    expect(shown(S(D.away + 1), ...DA)).toBe(0);
  });
  it('is by day, not in heavy rain, gone when she is close, rare by the walk', () => {
    expect(shown(S(8, { hour: 23 }), ...DA)).toBe(0); expect(shown(S(8, {}, { rain: 1 }), ...DA)).toBe(0);
    expect(shown(S(8, {}, { cat: { x: D.x + 1, z: D.z + 1 } }), ...DA)).toBe(0); expect(shown(S(8, {}, { cat: { x: D.x, z: D.z + 6 } }), ...DA)).toBeGreaterThan(5);
    expect(shown(S(8, { force: { dove: 0 } }), ...DA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.dove) r++; expect(r).toBeGreaterThan(50); expect(r).toBeLessThan(115);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.DOVE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.doveAt(1, true)).toEqual(L.doveAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...DA)).toBe(L.DOVE_DOTS - 2);
  });
});
