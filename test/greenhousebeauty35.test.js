// Greenhouse beauty pass 35: a rare hummingbird at the lavender, a pond skater on the fountain. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const HUM = [L.HUMMING_AT, L.HUMMING_AT + L.HUMMING_DOTS], SK = [L.SKATER_AT, L.SKATER_AT + L.SKATER_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { hummer: 1 }, ...o });

describe('pass 35 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(SK[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the hummingbird', () => {
  it('darts in, hovers at a spike, hops to the next, zips off; rare; by day only; not in winter, rain or with her close', () => {
    const H = (c, o = {}, x = {}) => collect(mk(o), c, x);
    expect(shown(H(3), ...HUM)).toBeGreaterThanOrEqual(8); expect(shown(H(3, { hour: 23 }), ...HUM)).toBe(0); expect(shown(H(3, { season: 'winter' }), ...HUM)).toBe(0);
    expect(shown(H(3, {}, { rain: 1 }), ...HUM)).toBe(0); expect(shown(H(15), ...HUM)).toBe(0); // away between visits
    expect(shown(H(3, {}, { cat: { x: L.lavenderSprig(0).x + 1, z: L.lavenderSprig(0).z } }), ...HUM)).toBe(0);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.hummer) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(90);
    const body = (c) => H(c).get(HUM[0]); expect(body(0.2)[0]).toBeGreaterThan(body(3)[0] + 1); expect(body(0.2)[1]).toBeGreaterThan(body(3)[1] + 0.4); // flies in from the east and above
    expect(Math.abs(body(7)[0] - body(3)[0])).toBeGreaterThan(0.1); // it hops to the next spike
    const g = H(3); expect(Math.min(...g.get(HUM[0] + 1)[5].slice(1)) < 0.2 && g.get(HUM[0] + 1)[5][0] > 0.8).toBe(true); // the red throat
    expect(g.get(HUM[0] + 4)[0]).toBeLessThan(g.get(HUM[0])[0] - 0.2); // the beak points west at the spike
    expect(L.hummerAt(1.2, true)).toEqual(L.hummerAt(77, true));
    const wa = (c) => H(c).get(HUM[0] + 8)[1]; expect(Math.abs(wa(3.0) - wa(3.01))).toBeGreaterThan(0.02); // the wings beat in turns
    const lite = collect(mk({ lite: true }), 3); expect(shown(lite, ...HUM)).toBe(10);
  });
});

describe('the pond skater', () => {
  it('darts and leaves a ring on the water by day; gone at night, in winter and heavy rain', () => {
    const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
    expect(shown(S(1.5), ...SK)).toBe(7); expect(shown(S(0.2), ...SK)).toBe(6); // the ring only once it has landed
    expect(shown(S(1.5, { hour: 23 }), ...SK)).toBe(0); expect(shown(S(1.5, { season: 'winter' }), ...SK)).toBe(0); expect(shown(S(1.5, {}, { rain: 1 }), ...SK)).toBe(0);
    expect(S(0.1).get(SK[0])[0]).not.toBeCloseTo(S(0.4).get(SK[0])[0], 2); // it darts
    expect(S(1.5).get(SK[0])[0]).toBeCloseTo(S(2.5).get(SK[0])[0], 5); // and rests between
    const g = S(1.5); for (let q = SK[0]; q < SK[1]; q++) expect(g.get(q)[1]).toBeLessThan(0.75); // on the water
    expect(g.get(SK[1] - 1)[4]).toBeGreaterThan(S(0.9).get(SK[1] - 1)[4]); // the ring spreads
    expect(L.skaterAt(3, true)).toEqual(L.skaterAt(99, true));
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HUM)).toBe(L.HUMMING_DOTS); expect(shown(collect(mk({ reducedMotion: true }), 5), ...SK)).toBe(7);
  });
});
