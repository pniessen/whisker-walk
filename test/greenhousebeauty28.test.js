// Greenhouse beauty pass 28: a rare frog on a lily pad (replacing the cane's ladybirds), the packet mouse redrawn, a rare squirrel burying an acorn, a lavender clump with a bumblebee. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = 569, FROG = [497, 503], MOUSE = [512, 522], SQ = [E - 26, E - 16], LAV = [E - 16, E - 4], BEE = [E - 4, E];
const mk = (o = {}) => L.createLiving({ hour: 12, ...o });
const rate = (key) => { let n = 0; for (let v = 0; v < 200; v++) if (mk({ visits: v }).state[key]) n++; return n; };

describe('pass 28 frame', () => {
  it('569 dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(E); // pass 29 appends after these slots
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
    expect(src).not.toMatch(/pass 27: three ladybirds/);
  });
});

describe('rare frog on the fountain lily pad', () => {
  it('is rare, sits on the water, and its throat swells in bursts', () => {
    expect(rate('pad')).toBeGreaterThan(70); expect(rate('pad')).toBeLessThan(130);
    const F = (c, o = {}) => collect(mk({ force: { pad: 1 }, ...o }), c);
    expect(shown(F(3), ...FROG)).toBe(6); expect(shown(collect(mk({ force: { pad: 0 } }), 3), ...FROG)).toBe(0);
    expect(F(3).get(FROG[0])[1]).toBeGreaterThan(0.64); expect(F(3).get(FROG[0])[1]).toBeLessThan(0.9); // just over the basin's water
    const sizes = []; for (let t = 0; t < 6; t += 0.1) sizes.push(F(t).get(FROG[0] + 5)[4]); expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes) + 0.1);
    expect(F(3).get(FROG[0] + 1)[4]).toBeGreaterThan(0.4);
  });
});

describe('redrawn packet mouse', () => {
  it('has ears, a tail and a pale belly and is bigger than before', () => {
    const M = (c) => collect(mk({ hour: 22, force: { nibble: 1 } }), c);
    const w = M(4); expect(shown(w, ...MOUSE)).toBe(10);
    expect(w.get(MOUSE[0])[4]).toBeGreaterThanOrEqual(0.9); // the body was 0.7
    const belly = w.get(MOUSE[0] + 1)[5], body = w.get(MOUSE[0])[5]; expect(belly[0]).toBeGreaterThan(body[0] + 0.3); // pale
    expect(w.get(MOUSE[0] + 5)[1]).toBeGreaterThan(w.get(MOUSE[0] + 2)[1]); // an ear above the head
    expect(w.get(MOUSE[0] + 7)[0]).toBeGreaterThan(w.get(MOUSE[0])[0]); // the tail trails behind
  });
});

describe('rare squirrel burying an acorn', () => {
  it('is rare, by day only, digs, buries the acorn and bounds off', () => {
    expect(rate('squirrel')).toBeGreaterThan(30); expect(rate('squirrel')).toBeLessThan(100);
    expect(L.squirrelAt(100, true).ph).toBe(2);
    const S = (c, o = {}, x = {}) => collect(mk({ force: { squirrel: 1 }, ...o }), c, x);
    const c0 = 6 + 3.5; // start of the dig
    expect(shown(S(1), ...SQ)).toBe(0); expect(shown(S(c0 + 4), ...SQ)).toBeGreaterThanOrEqual(9); expect(shown(S(c0 + 4, { hour: 22 }), ...SQ)).toBe(0);
    expect(shown(S(c0 + 1), ...SQ)).toBeGreaterThanOrEqual(9); // acorn still showing
    expect(S(c0 + 1).get(SQ[0] + 8)).not.toBeNull(); expect(S(c0 + 8).get(SQ[0] + 8)).toBeNull(); // buried
    expect(S(c0 + 8).get(SQ[0] + 9)[4]).toBeGreaterThan(S(c0 + 3).get(SQ[0] + 9)[4]); // the mound grew
    expect(S(c0 + 4).get(SQ[0])[0]).toBeCloseTo(L.SQUIRREL.x, 1);
    expect(S(6.2).get(SQ[0])[0]).toBeGreaterThan(L.SQUIRREL.x + 3); // coming in from the east
    const head = (t) => S(c0 + t).get(SQ[0] + 2)[1]; const hs = []; for (let t = 0.5; t < 8; t += 0.1) hs.push(head(t)); expect(Math.max(...hs)).toBeGreaterThan(Math.min(...hs) + 0.05); // head bobs
    // she comes close: it fades out
    const g = mk({ force: { squirrel: 1 } }); let last; for (let t = c0; t < c0 + 6; t += 0.1) last = collect(g, t, { cat: { x: L.SQUIRREL.x + 1, z: L.SQUIRREL.z } });
    expect(shown(last, ...SQ)).toBe(0);
  });
});

describe('lavender and the bumblebee', () => {
  it('is always there; the bee hops from spike to spike by day, not in rain; winter dries it', () => {
    const V = (c, o = {}, x = {}) => collect(mk(o), c, x);
    expect(shown(V(3), ...LAV)).toBe(12); expect(shown(V(3), ...BEE)).toBeGreaterThanOrEqual(3);
    expect(shown(V(3, { hour: 22 }), ...BEE)).toBe(0); expect(shown(V(3, {}, { rain: 1 }), ...BEE)).toBe(0);
    const bx = new Set(); for (let t = 0; t < 30; t += 3) bx.add(Math.round(V(t).get(BEE[0])[0] * 10)); expect(bx.size).toBeGreaterThan(2);
    const c = (s) => V(3, { season: s }).get(LAV[0] + 2)[5]; expect(c('summer')[2]).toBeGreaterThan(c('summer')[1] + 0.3); // purple
    expect(Math.abs(c('winter')[2] - c('winter')[0])).toBeLessThan(0.15); // grey
    expect(shown(V(3, { season: 'winter' }), ...BEE)).toBe(0);
    expect(L.lavenderBee(1, true).x).toBeCloseTo(L.lavenderSprig(0).x + 0.05, 5);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, nibble: 1, swallow: 1, rainbow: 1, sunflower: 1, pad: 1, squirrel: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  });
});
