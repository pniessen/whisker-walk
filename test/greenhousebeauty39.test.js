// Greenhouse beauty pass 39: the praying mantis moved onto the lavender (two more dots); a rare grass snake on the south lawn. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const SA = [L.SNAKE_AT, L.SNAKE_AT + L.SNAKE_DOTS], MA = [L.MANTIS_AT, L.MANTIS_AT + L.MANTIS_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { snake: 1, mantis: 1 }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);

describe('pass 39 frame', () => {
  it('fills the frame exactly; no clock, random number, playTune or banned word', () => {
    expect(SA[1] + 21).toBe(L.LIVING_COUNT);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the mantis on the lavender', () => {
  it('stands beside the lavender, in front of purple, with a upper arm and a claw tip (ten dots)', () => {
    const w = S(2), sp = L.lavenderSprig(2);
    expect(shown(w, ...MA)).toBe(10); expect(shown(S(2, { lite: true }), ...MA)).toBe(9);
    expect(Math.hypot(L.MANTIS.x - sp.x, L.MANTIS.z - sp.z)).toBeLessThan(0.6);
    expect(w.get(MA[0])[5][1]).toBeGreaterThan(0.9); // lime head
    expect(w.get(MA[0] + 9)[0]).toBeLessThan(w.get(MA[0] + 6)[0]); // the tip is beyond the claw, to the west
    expect(S(9.24).get(MA[0] + 9)[0]).toBeLessThan(w.get(MA[0] + 9)[0] - 0.2); // and snaps out in the strike
    expect(shown(S(2, {}, { cat: { x: L.MANTIS.x, z: L.MANTIS.z } }), ...MA)).toBe(10);
  });
});

describe('the grass snake', () => {
  it('is a line of dots, head leading east, that follows an S path and flicks its tongue; fades off the lawn', () => {
    const w = S(5.6), pts = []; for (let q = 0; q < L.SNAKE_DOTS; q++) { const v = w.get(SA[0] + q); if (v && v[3] > 0.05) pts.push([q, v]); }
    expect(pts.length).toBeGreaterThanOrEqual(11);
    const body = pts.filter(([q]) => q >= 3).map(([, v]) => v);
    for (let i = 1; i < body.length; i++) expect(body[i][0]).toBeLessThan(body[i - 1][0]); // the body trails west of the head
    const zs = body.map((v) => v[2]); expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(0.25); // an S, not a line
    for (const v of body) expect(Math.abs(v[2] - L.snakeZ(v[0]))).toBeLessThan(1e-6); // each dot on the path
    expect(w.get(SA[0])[0]).toBeGreaterThan(w.get(SA[0] + 3)[0]); // head east of the collar
    const heads = [5.6, 6.6].map((c) => S(c).get(SA[0])); expect(heads[1][0]).toBeGreaterThan(heads[0][0] + 0.2); // it moves
    expect(w.get(SA[0] + 3)[5][0]).toBeGreaterThan(0.9); // the yellow collar (dot 3 follows the head, eye, tongue)
    expect(shown(S(0.2), ...SA)).toBeLessThan(shown(w, ...SA)); // still sliding in at the start
    expect(shown(S(L.SNAKE.go + 3), ...SA)).toBe(0); // out of sight for the rest of the cycle
    let tongues = 0; for (let k = 0; k < 40; k++) { const v = S(4 + k * 0.1).get(SA[0] + 2); if (v && v[3] > 0.05) tongues++; } expect(tongues).toBeGreaterThan(3); expect(tongues).toBeLessThan(37);
  });
  it('is rare, by day, and not in winter, heavy rain or with her close; lite drops the eye and tongue', () => {
    expect(shown(S(5.6, { hour: 23 }), ...SA)).toBe(0); expect(shown(S(5.6, { season: 'winter' }), ...SA)).toBe(0); expect(shown(S(5.6, {}, { rain: 1 }), ...SA)).toBe(0);
    expect(shown(S(5.6, {}, { cat: { x: 29, z: 23 } }), ...SA)).toBe(0); expect(shown(S(5.6, { force: { snake: 0 } }), ...SA)).toBe(0);
    expect(shown(S(5.6, { lite: true }), ...SA)).toBeLessThan(shown(S(5.6), ...SA));
    let n = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.snake) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 29, z: 23 } }).entries()].filter(([j]) => j >= L.MANTIS_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...SA)).toBe(13); expect(shown(w, ...MA)).toBe(10);
    expect(L.snakeAt(1, true)).toEqual(L.snakeAt(99, true));
  });
});
