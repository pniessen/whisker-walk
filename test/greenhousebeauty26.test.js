// Greenhouse beauty pass 26: bigger fledglings with eyes and a mouth, a tomato cane, a rare wind-up duck, a rare robin pulling a worm. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = 497, FLEDGE = [E - 38, E - 26], CANE = [E - 26, E - 20], DUCK = [E - 20, E - 11], ROBIN = [E - 11, E]; // pass 27 added 42 after these

describe('pass 26 frame', () => {
  it('32 more dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(E);
    const w = []; L.createLiving({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('bigger fledglings', () => {
  it('have two eyes, a beak and a mouth that opens only when they cheep, and are larger than before', () => {
    const F = (c) => collect(L.createLiving({ hour: 12, force: { crow: 1, fledge: 1 } }), c);
    const w = F(8); expect(shown(w, ...FLEDGE)).toBeGreaterThanOrEqual(10);
    expect(w.get(FLEDGE[0])[4]).toBeGreaterThanOrEqual(0.5); // the body was 0.36
    let open = 0, shut = 0; for (let t = 4; t < 8; t += 0.05) { const m = F(t).get(FLEDGE[0] + 5); if (m && m[3] > 0.05) open++; else shut++; } expect(open).toBeGreaterThan(5); expect(shut).toBeGreaterThan(5);
    const still = collect(L.createLiving({ hour: 12, reducedMotion: true, force: { crow: 1, fledge: 1 } }), 3); expect(shown(still, ...FLEDGE)).toBe(12);
  });
});

describe('tomato cane', () => {
  it('stands by the middle seedling with a tie that rides up as it grows', () => {
    const c = (t) => collect(L.createLiving({ hour: 12 }), t);
    expect(shown(c(1), ...CANE)).toBe(6);
    expect(c(200).get(CANE[0] + 5)[1]).toBeGreaterThan(c(1).get(CANE[0] + 5)[1]);
    expect(c(1).get(CANE[0] + 4)[1]).toBeGreaterThan(c(1).get(CANE[0] + 5)[1]);
  });
});

describe('rare wind-up duck', () => {
  it('is rare, by day only, walks east, slows to a stop with its key turning slower, and fades between rounds', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.duck) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(100);
    const D = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { duck: 1 }, ...o }), c);
    expect(shown(D(5), ...DUCK)).toBe(9); expect(shown(D(5, { hour: 23 }), ...DUCK)).toBe(0); expect(shown(D(5, { force: { duck: 0 } }), ...DUCK)).toBe(0);
    expect(D(15).get(DUCK[0])[0]).toBeGreaterThan(D(5).get(DUCK[0])[0]);
    expect(D(31).get(DUCK[0])[0]).toBe(D(33).get(DUCK[0])[0]); // stopped, resting
    expect(L.duckAt(24).v).toBeLessThan(L.duckAt(10).v); expect(L.duckAt(35.5).a).toBeLessThan(0.7);
    const lite = collect(L.createLiving({ hour: 12, lite: true, force: { duck: 1 } }), 5); expect(shown(lite, ...DUCK)).toBe(7);
  });
});

describe('rare robin pulling a worm', () => {
  it('hops in, tugs the worm out so it stretches towards the beak, and swallows it', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.worm) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(100);
    const R = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { worm: 1 }, ...o }), c);
    expect(shown(R(1), ...ROBIN)).toBe(0); expect(shown(R(10), ...ROBIN)).toBe(11); expect(shown(R(5, { hour: 23 }), ...ROBIN)).toBe(0); expect(shown(R(28), ...ROBIN)).toBe(0);
    const gap = (t) => { const w = R(t); return Math.hypot(w.get(ROBIN[0] + 10)[0] - w.get(ROBIN[0] + 2)[0], w.get(ROBIN[0] + 10)[1] - w.get(ROBIN[0] + 2)[1]); }; // worm tip to beak
    expect(gap(12)).toBeLessThan(gap(8.5)); // the tip is drawn up towards the beak
    expect(shown(R(17), ...ROBIN)).toBeLessThan(11); // the worm is gone
    expect(R(13).get(ROBIN[0])[0]).toBeLessThan(R(6).get(ROBIN[0])[0]); // the body leans back
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, hoglets: 1, crow: 1, fledge: 1, duck: 1, worm: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  });
});
