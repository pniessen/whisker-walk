// Greenhouse beauty pass 47: the peacock's lowered train is a drooping curve of 6 dots ending in 3 teal eyespots; a thick bright-blue neck. Same 26 dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const mk = (o = {}) => L.createLiving({ hour: 12, force: { peacock: 1, woodp: 0, fawn: 0 }, ...o });
const P = L.PEA, at = (w, k) => w.get(L.PEA_AT + k);

describe('pass 47 peacock', () => {
  it('keeps the frame: still 26 dots', () => {
    expect(L.PEA_END).toBeLessThanOrEqual(L.LIVING_COUNT); expect(L.PEA_DOTS).toBe(26);
  });
  it('lowered: a drooping curve of 6 dots then 3 big teal eyespots at the end', () => {
    const w = collect(mk(), P.up - 1), body = at(w, 0)[0];
    const eyes = [7, 8, 9].map((k) => at(w, k)), curve = [10, 11, 12, 13, 14, 15].map((k) => at(w, k));
    for (const e of eyes) { expect(e[5][2]).toBeGreaterThan(0.55); expect(e[4]).toBeGreaterThanOrEqual(0.65); }
    for (let q = 1; q < 6; q++) { expect(curve[q][0]).toBeGreaterThan(curve[q - 1][0]); expect(curve[q][1]).toBeLessThan(curve[q - 1][1] + 0.001); } // east is higher x; each dot lower than the last
    expect(curve[0][1] - curve[5][1]).toBeGreaterThan(0.15); // it droops
    expect(Math.max(...eyes.map((e) => e[0]))).toBeGreaterThan(curve[5][0]); // eyespots are past the curve's end
    expect(curve[5][0] - body).toBeGreaterThan(1.4); // a long train
  });
  it('the fan still stands wide and tall', () => {
    const w = collect(mk(), P.up + 5), v = [...w.entries()].filter(([j, d]) => j >= L.PEA_AT + 7 && d).map(([, d]) => d);
    expect(Math.max(...v.map((d) => d[1]))).toBeGreaterThan(1.3);
  });
  it('the neck is a thick bright blue, in front of the body', () => {
    const w = collect(mk(), P.come - 1), n1 = at(w, 1), n2 = at(w, 2);
    for (const n of [n1, n2]) { expect(n[4]).toBeGreaterThanOrEqual(0.3); expect(n[5][2]).toBeGreaterThan(0.9); expect(n[5][0]).toBeLessThan(0.2); }
    expect(n1[1]).toBeGreaterThan(at(w, 0)[1]); expect(n2[1]).toBeGreaterThan(n1[1]);
  });
  it('is one still picture under reduced motion at any clock', () => {
    const f = (c) => JSON.stringify([...collect(mk({ reducedMotion: true }), c).entries()]);
    expect(f(1)).toBe(f(77));
  });
});
