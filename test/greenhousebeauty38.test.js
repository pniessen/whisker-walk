// Greenhouse beauty pass 38: the dragonfly redrawn (blue head, four-dot body, four wings in an X); gloves in half the walks; a rare praying mantis on the tomato cane. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const PE = [L.PERCH_AT, L.PERCH_AT + L.PERCH_DOTS], MA = [L.MANTIS_AT, L.MANTIS_AT + L.MANTIS_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { perch: 1, mantis: 1 }, ...o });

describe('pass 38 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(L.SNAKE_AT); expect(MA[1]).toBe(L.SNAKE_AT);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(5 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the dragonfly', () => {
  it('has a bright blue head, a thin four-dot body in a line, and four wings out to the sides in an X', () => {
    const w = collect(mk(), 2), at = (q) => w.get(PE[0] + q);
    expect(at(0)[5][2]).toBeGreaterThan(0.9); expect(at(0)[5][0]).toBeLessThan(0.2); // blue head
    for (let q = 1; q <= 4; q++) { expect(at(q)[0]).toBeCloseTo(at(1)[0], 5); expect(at(q)[4]).toBeLessThan(at(0)[4] + 0.001); if (q > 1) expect(at(q)[2]).toBeLessThan(at(q - 1)[2]); } // a line, head to tail
    const wings = [5, 6, 7, 8].map(at); expect(new Set(wings.map((v) => Math.sign(v[0] - at(1)[0]))).size).toBe(2); // both sides
    expect(wings[0][2]).toBeGreaterThan(wings[2][2]); expect(wings[1][2]).toBeGreaterThan(wings[3][2]); // fore above (north of) hind
    expect(shown(w, ...PE)).toBe(9); expect(shown(collect(mk({ lite: true }), 2), ...PE)).toBe(7);
  });
});

describe('the gloves', () => {
  it('show in about half the walks', () => {
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.gloves) n++;
    expect(n).toBeGreaterThan(160); expect(n).toBeLessThan(240); expect(L.ROLL_GLOVES).toBe(0.5);
  });
});

describe('the praying mantis', () => {
  const M = (c, o = {}, x = {}) => collect(mk(o), c, x);
  it('stands on the cane, turns its head, strikes, rears if she is close; rare; by day; not winter or heavy rain', () => {
    expect(shown(M(2), ...MA)).toBe(10); expect(shown(M(2, { lite: true }), ...MA)).toBe(9);
    const head = (c, o) => M(c, o).get(MA[0]);
    expect(Math.abs(head(2)[0] - head(5)[0])).toBeGreaterThan(0.005); // sways and turns
    const claw = (c, x = {}) => M(c, {}, x).get(MA[0] + 6);
    expect(claw(9.12)[0]).toBeLessThan(claw(2)[0] - 0.1); // the strike snaps the claw out west
    expect(claw(2, { cat: { x: L.MANTIS.x, z: L.MANTIS.z } })[1]).toBeGreaterThan(claw(2)[1] + 0.05); // she is close: it rears
    expect(shown(M(2, { hour: 23 }), ...MA)).toBe(0); expect(shown(M(2, { season: 'winter' }), ...MA)).toBe(0); expect(shown(M(2, {}, { rain: 1 }), ...MA)).toBe(0);
    expect(shown(M(2, { force: { mantis: 0 } }), ...MA)).toBe(0);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.mantis) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(90);
    expect(L.mantisAt(1, true)).toEqual(L.mantisAt(77, true));
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: L.MANTIS.x, z: L.MANTIS.z } }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...MA)).toBe(10); expect(shown(w, ...PE)).toBe(9);
  });
});
