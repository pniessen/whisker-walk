// Greenhouse beauty pass 37: the darker, bigger chrysalis pod; gardener's gloves with a mouse in one cuff; a rare dragonfly perched on the seed packet's stick. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const GL = [L.GLOVES_AT, L.GLOVES_AT + L.GLOVES_DOTS], PE = [L.PERCH_AT, L.PERCH_AT + L.PERCH_DOTS], CH = [L.CHRY_AT, L.CHRY_AT + L.CHRY_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { gloves: 1, perch: 1, emerge: 1 }, ...o });

describe('pass 37 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(PE[1]).toBe(L.MANTIS_AT); expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(L.SNAKE_AT); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the chrysalis pod', () => {
  it('is olive-green, darker as it ripens, with a gold band, and 1.3x bigger', () => {
    const p = (c) => collect(mk(), c).get(CH[0] + 3), g = collect(mk(), 3).get(CH[0] + 5);
    expect(p(3)[4]).toBeGreaterThan(0.27 * 2 * 1.25); const c = p(3)[5]; expect(c[1]).toBeGreaterThan(c[2] + 0.2); expect(c[0]).toBeGreaterThan(c[2]); // olive: green and red above blue
    expect(p(8)[5][1]).toBeLessThan(c[1] - 0.1); expect(g[5][0]).toBeGreaterThan(0.9); expect(g[5][2]).toBeLessThan(0.3); // gold
  });
});

describe('the gloves', () => {
  const G = (c, o = {}, x = {}) => collect(mk(o), c, x);
  it('lie on the grass, a mouse pops out of the cuff, peers, twitches and ducks back; by day; ducks if she is close', () => {
    expect(shown(G(1), ...GL)).toBe(14); expect(shown(G(1, { lite: true }), ...GL)).toBe(12);
    expect(shown(G(6), ...GL)).toBe(20); // head, ears, nose, eyes
    const head = (c) => G(c).get(GL[0] + 14); expect(head(6)[1]).toBeGreaterThan(0.2); expect(G(1).get(GL[0] + 14)).toBeNull();
    expect(Math.abs(head(5)[0] - head(7)[0])).toBeGreaterThan(0.01); // peers about
    expect(shown(G(14), ...GL)).toBe(14);
    expect(shown(G(6, { hour: 23 }), ...GL)).toBe(0); expect(shown(G(6, {}, { rain: 1 }), ...GL)).toBe(0);
    expect(shown(G(6, {}, { cat: { x: L.GLOVES.x, z: L.GLOVES.z } }), ...GL)).toBe(14);
    expect(L.gloveMouseAt(1, true)).toEqual(L.gloveMouseAt(77, true));
    expect(shown(G(6, { force: { gloves: 0 } }), ...GL)).toBe(0);
  });
});

describe('the dragonfly on the stick', () => {
  const D = (c, o = {}, x = {}) => collect(mk(o), c, x);
  it('perches with wings flat, blurs off and comes back; rare; by day; not winter, rain or close', () => {
    expect(shown(D(2), ...PE)).toBe(9); expect(shown(D(2, { lite: true }), ...PE)).toBe(7);
    const x = (c) => D(c).get(PE[0] + 1)[0]; expect(x(15.7)).toBeGreaterThan(x(2) + 0.2); // it moves off east
    expect(shown(D(19), ...PE)).toBe(0); expect(shown(D(25.5), ...PE)).toBe(9); // gone, then returning
    expect(Math.abs(D(8.2).get(PE[0] + 5)[1] - D(2).get(PE[0] + 5)[1])).toBeGreaterThan(0.01); // the flick
    expect(shown(D(2, { hour: 23 }), ...PE)).toBe(0); expect(shown(D(2, { season: 'winter' }), ...PE)).toBe(0); expect(shown(D(2, {}, { rain: 1 }), ...PE)).toBe(0);
    expect(shown(D(2, {}, { cat: { x: L.PACKET.x, z: L.PACKET.z } }), ...PE)).toBe(0);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.perch) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(90);
    expect(L.perchAt(1, true)).toEqual(L.perchAt(77, true));
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...GL)).toBe(20); expect(shown(w, ...PE)).toBe(9);
  });
});
