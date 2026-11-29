// Greenhouse beauty pass 25: swaying basket blossoms, firefly jars, rare hoglets, rare fledglings. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const P = await import('../src/world/greenhouseplan.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = 465, BASK = [E - 42, E - 26], JAR = [E - 26, E - 14], HOG = [E - 14, E - 6], FLEDGE = [E - 6, E + 6]; // pass 26 widened the fledglings to 12 dots and added 24 after them

describe('pass 25 frame', () => {
  it('42 more dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(E);
    const w = []; L.createLiving({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('basket blossoms', () => {
  it('hang below each court lamp basket, swing more in wind, one strand on lite', () => {
    const B = (c, o = {}, g = {}) => collect(L.createLiving({ hour: 12, ...g }), c, o);
    const w = B(2); expect(shown(w, ...BASK)).toBe(16);
    for (let li = 0; li < 2; li++) { const A = L.basketAnchor(li); for (let k = 0; k < 8; k++) { const v = w.get(BASK[0] + li * 8 + k); expect(Math.abs(v[0] - A.x)).toBeLessThan(0.7); expect(v[1]).toBeLessThanOrEqual(A.y); expect(v[1]).toBeGreaterThan(A.y - 0.7); } }
    const span = (o) => { let lo = 9, hi = -9; for (let t = 0; t < 8; t += 0.05) { const x = B(t, o).get(BASK[0] + 3)[0]; lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi - lo; };
    expect(span({ wind: 1 })).toBeGreaterThan(span({ wind: 0 }) * 1.5);
    expect(shown(B(2, {}, { lite: true }), ...BASK)).toBe(8);
    expect(B(2, {}, { reducedMotion: true }).get(BASK[0] + 3)[0]).toBe(B(50, {}, { reducedMotion: true }).get(BASK[0] + 3)[0]);
  });
});

describe('firefly jars', () => {
  it('sit on the potting bench, glow at dusk and night only, and pulse', () => {
    const J = (hour, c, o = {}) => collect(L.createLiving({ hour, ...o }), c);
    expect(shown(J(22, 3), ...JAR)).toBe(12); expect(shown(J(12, 3), ...JAR)).toBe(0);
    const w = J(22, 3); for (let k = 0; k < 12; k++) { const v = w.get(JAR[0] + k), jar = L.JARS[Math.floor(k / 4)]; expect(Math.abs(v[0] - jar.x)).toBeLessThan(0.1); expect(v[1]).toBeGreaterThan(P.POTTING.h); }
    let lo = 9, hi = 0; for (let t = 0; t < 10; t += 0.1) { const a = J(22, t).get(JAR[0] + 3)[3]; lo = Math.min(lo, a); hi = Math.max(hi, a); } expect(hi - lo).toBeGreaterThan(0.4);
  });
});

describe('rare hoglets', () => {
  it('trail the walking hedgehog and are rare', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.hoglets) n++; expect(n).toBeGreaterThan(40); expect(n).toBeLessThan(160);
    const g = (o) => collect(L.createLiving({ hour: 22, dusk: true, force: o }), 3);
    expect(shown(g({ hedgehog: 1, hoglets: 1 }), ...HOG)).toBe(8);
    expect(shown(g({ hedgehog: 0, hoglets: 1 }), ...HOG)).toBe(0); expect(shown(g({ hedgehog: 1, hoglets: 0 }), ...HOG)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 12, force: { hedgehog: 1, hoglets: 1 } }), 3), ...HOG)).toBe(0);
  });
});

describe('rare fledglings', () => {
  it('sit on the scarecrow far arm while the crow perches, by day only', () => {
    const F = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { crow: 1, fledge: 1 }, ...o }), c);
    expect(shown(F(8), ...FLEDGE)).toBeGreaterThanOrEqual(10); expect(shown(F(1), ...FLEDGE)).toBe(0); // crow still arriving
    const v = F(8).get(FLEDGE[0]); expect(v[2]).toBeLessThan(L.SCARECROW.z - L.SCARECROW.arm + 0.05);
    expect(shown(F(8, { force: { crow: 1, fledge: 0 } }), ...FLEDGE)).toBe(0); expect(shown(F(8, { hour: 23 }), ...FLEDGE)).toBe(0);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, hoglets: 1, crow: 1, fledge: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  });
});
