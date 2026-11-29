// Greenhouse beauty pass 45: a rare woodpecker on the birdhouse pole; the fawn redrawn with a body ellipse, long legs and three white spots. Dots in the existing Points: no new mesh, triangle, caster; one tiny optional tick.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const WA = [L.WOODP_AT, L.WOODP_AT + L.WOODP_DOTS], FA = [L.FAWN_AT, L.FAWN_END];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { woodp: 1, fawn: 0 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const W = L.WOODP;

describe('pass 45 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(WA[0]).toBe(L.FAWN_END); expect(WA[1]).toBe(L.LIVING_COUNT);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the woodpecker', () => {
  const cl = W.from + 2;
  it('clings to the pole with a red cap, drums its head in bursts and climbs in hops', () => {
    const w = S(cl); expect(shown(w, ...WA)).toBe(L.WOODP_DOTS);
    expect(w.get(L.WOODP_AT + 6)[5][0]).toBeGreaterThan(0.85); expect(w.get(L.WOODP_AT + 6)[5][1]).toBeLessThan(0.2); // the red cap
    const head = (c) => collect(mk(), c).get(L.WOODP_AT + 5)[0];
    expect(head(W.from + 3.5)).not.toBe(head(W.from + 3.6)); // it drums
    expect(head(W.from + 5)).toBeCloseTo(head(W.from + 5.5), 9); // and rests between bursts
    expect(collect(mk(), W.from + 21).get(L.WOODP_AT)[1]).toBeGreaterThan(collect(mk(), W.from + 3.5).get(L.WOODP_AT)[1] + 0.3); // it has climbed
    expect(shown(S(W.cycle - 2), ...WA)).toBe(0); expect(shown(S(cl, { lite: true }), ...WA)).toBe(L.WOODP_DOTS - 1);
  });
  it('ticks once per burst, only on unmuted audio, never errors, and is rare, by day, dry and shy', () => {
    let n = 0; const audio = { isMuted: () => false, tick: () => { n++; }, voiceLoad: 0 };
    const g = mk({ audio }); for (let c = W.from; c < W.from + 8; c += 0.05) collect(g, c); expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(3);
    const m = mk({ audio: { isMuted: () => true, tick: () => { throw new Error('no'); } } }); expect(() => { for (let c = W.from; c < W.from + 8; c += 0.05) collect(m, c); }).not.toThrow();
    expect(() => collect(mk({ audio: { isMuted: () => false, tick: () => { throw new Error('x'); } } }), W.from + 0.1)).not.toThrow();
    expect(shown(S(cl, { hour: 23 }), ...WA)).toBe(0); expect(shown(S(cl, {}, { rain: 1 }), ...WA)).toBe(0); expect(shown(S(cl, { force: { woodp: 0 } }), ...WA)).toBe(0);
    expect(shown(S(cl, {}, { cat: { x: 34, z: 21.6 } }), ...WA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.woodp) r++; expect(r).toBeGreaterThan(55); expect(r).toBeLessThan(105);
  });
});

describe('the fawn nit', () => {
  const w = collect(L.createLiving({ hour: 12, force: { fawn: 1, woodp: 0 } }), L.FAWN.graze - 2), at = (k) => w.get(L.FAWN_AT + k);
  it('has a five-dot body ellipse, three white spots and long legs of two dots each', () => {
    expect(L.FAWN_DOTS).toBe(24); expect(shown(w, ...FA)).toBe(24);
    const body = [0, 15, 16, 17, 18].map(at); const xs = body.map((v) => v[0]); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.8);
    expect(body.every((v) => v[5][0] > 0.7 && v[5][2] < 0.4)).toBe(true); // all tawny
    const spots = [1, 2, 19].map(at); expect(spots.every((v) => v[5].every((q) => q > 0.9))).toBe(true);
    for (let k = 0; k < 4; k++) expect(at(11 + k)[1] - at(20 + k)[1]).toBeGreaterThan(0.15); // upper leg above the hoof
    expect(at(20)[1]).toBeLessThan(0.2);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.WOODP_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...WA)).toBe(L.WOODP_DOTS); expect(L.woodpAt(1, true)).toEqual(L.woodpAt(99, true));
  });
});
