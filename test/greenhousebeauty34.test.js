// Greenhouse beauty pass 34: the cricket 1.5x with legs and feelers, the hedgehog with spines and a pale snout, a newt by the fountain. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const SIP = [745, 765], CRK = [765, 781], NEWT = [781, 793];
const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

describe('pass 34 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.HUMMING_AT).toBe(NEWT[1]); expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(NEWT[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the hedgehog and the cricket, redrawn', () => {
  it('the hedgehog has six dark spine tips above its back and a pale snout; the cricket is 1.5x with four legs and four feeler dots', () => {
    const h = collect(mk({ hour: 22, force: { sip: 1 } }), 0.5);
    for (let q = 6; q < 12; q++) { const d = h.get(SIP[0] + q); expect(d[3]).toBeGreaterThan(0.9); expect(Math.max(...d[5])).toBeLessThan(0.15); expect(d[1]).toBeGreaterThan(h.get(SIP[0] + 5)[1]); }
    const sn = h.get(SIP[0] + 16); expect(sn[3]).toBeGreaterThan(0.9); expect(Math.min(...sn[5])).toBeGreaterThan(0.75);
    const c = collect(mk({ hour: 21 }), 0.2), body = c.get(CRK[0] + 4); expect(body[4]).toBeCloseTo(0.26 * 3, 5);
    expect(shown(c, CRK[0] + 6, CRK[0] + 10)).toBe(4); expect(shown(c, CRK[0] + 10, CRK[0] + 14)).toBe(4);
    const near = collect(mk({ hour: 22, force: { sip: 1 } }), 2, { cat: { x: L.SIP.x + 1, z: L.SIP.z } }); expect(shown(near, SIP[0] + 12, SIP[0] + 17)).toBe(0); // the face, nose, eye, foot and snout fold away
  });
});

describe('the newt', () => {
  it('walks, stops with its head up and swishes, by day; gone at night and in winter', () => {
    const N = (c, o = {}) => collect(mk(o), c);
    expect(shown(N(2), ...NEWT)).toBe(12); expect(shown(N(2, { hour: 23 }), ...NEWT)).toBe(0); expect(shown(N(2, { season: 'winter' }), ...NEWT)).toBe(0);
    expect(N(1, {}).get(NEWT[0])[0]).toBeLessThan(N(3.5, {}).get(NEWT[0])[0]); // it walks east
    expect(N(12, {}).get(NEWT[0])[0]).toBeGreaterThan(N(14, {}).get(NEWT[0])[0] + 0.0); // and back
    expect(N(7).get(NEWT[0] + 5)[1]).toBeGreaterThan(N(2).get(NEWT[0] + 5)[1]); // head up at rest
    expect(N(2).get(NEWT[0] + 4)[2]).not.toBeCloseTo(N(2.3).get(NEWT[0] + 4)[2], 3); // the tail swishes
    const g = collect(mk(), 5); for (let q = NEWT[0]; q < NEWT[1]; q++) { const d = g.get(q); expect(d[1]).toBeLessThan(1); expect(d[3]).toBeLessThan(1); }
    expect(L.newtAt(3, true)).toEqual(L.newtAt(99, true));
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...NEWT)).toBe(12);
  });
});
