// Greenhouse beauty pass 27: ladybirds on the cane, a pumpkin vine by season, a rare packet mouse, a rare swallowtail, a waggle dance, a rare can rainbow. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = L.LIVING_COUNT, LADY = [E - 42, E - 36], VINE = [E - 36, E - 27], MOUSE = [E - 27, E - 21], SWAL = [E - 21, E - 14], DANCE = [E - 14, E - 9], RAIN = [E - 9, E];
const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

describe('pass 27 frame', () => {
  it('42 more dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(E).toBe(539);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('ladybirds on the cane', () => {
  it('three climb the cane, always, and wrap round', () => {
    const c = (t) => collect(mk(), t);
    expect(shown(c(12), ...LADY)).toBeGreaterThanOrEqual(4);
    expect(c(20).get(LADY[0])[1]).toBeGreaterThan(c(10).get(LADY[0])[1]);
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...LADY)).toBe(6);
  });
});

describe('pumpkin vine', () => {
  it('grows across the seasons: sprout, green pumpkin, orange pumpkin, dry stub', () => {
    const v = (s) => collect(mk({ season: s }), 5);
    const n = (s) => shown(v(s), ...VINE);
    expect(n('spring')).toBeLessThan(n('summer')); expect(n('summer')).toBeLessThanOrEqual(n('autumn')); expect(n('autumn')).toBe(9); expect(n('winter')).toBeLessThan(n('spring'));
    expect(L.vineAt('summer').ripe).toBe(0.5); expect(L.vineAt('autumn').ripe).toBe(1); expect(L.vineAt('spring').ripe).toBe(0);
    expect(v('autumn').get(VINE[0] + 6)[5][0]).toBeGreaterThan(0.9); // orange
    expect(v('summer').get(VINE[0] + 6)[5][1]).toBeGreaterThan(v('summer').get(VINE[0] + 6)[5][0]); // green
  });
});

describe('rare mouse at the seed packet', () => {
  it('is rare, comes out after dark only, and the seed falls', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (mk({ visits: v }).state.nibble) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(100);
    const M = (c, o = {}) => collect(mk({ hour: 22, force: { nibble: 1 }, ...o }), c);
    expect(shown(M(4), ...MOUSE)).toBe(6); expect(shown(M(4, { hour: 12 }), ...MOUSE)).toBe(0); expect(shown(M(4, { force: { nibble: 0 } }), ...MOUSE)).toBe(0);
    expect(M(1.9).get(MOUSE[0] + 5)[1]).toBeLessThan(M(0.2).get(MOUSE[0] + 5)[1]);
  });
});

describe('rare swallowtail', () => {
  it('rests on a marigold by day and its wings open and fold', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (mk({ visits: v }).state.swallow) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(100);
    const S = (c, o = {}) => collect(mk({ force: { swallow: 1 }, ...o }), c);
    expect(shown(S(3), ...SWAL)).toBe(7); expect(shown(S(3, { hour: 22 }), ...SWAL)).toBe(0);
    const span = (t) => { const w = S(t); return w.get(SWAL[0] + 3)[0] - w.get(SWAL[0])[0]; };
    const spans = []; for (let t = 0; t < 40; t += 0.5) spans.push(span(t)); expect(Math.max(...spans)).toBeGreaterThan(Math.min(...spans) + 0.1);
  });
});

describe('waggle dance', () => {
  it('the dancer traces a figure of eight on the open sunflower while two bees watch', () => {
    const D = (c, o = {}) => collect(mk({ force: { sunflower: 1 }, ...o }), c, { cat: { x: 29.7, z: 10.6 } });
    const open = (c) => { const g = mk({ force: { sunflower: 1 } }); for (let t = 0; t <= 20; t += 0.5) collect(g, t, { cat: { x: 29.7, z: 10.6 } }); return collect(g, c, { cat: { x: 29.7, z: 10.6 } }); };
    const w = open(21); expect(shown(w, ...DANCE)).toBeGreaterThanOrEqual(4);
    const ys = [], xs = []; for (let t = 0; t < 3; t += 0.1) { const m = open(21 + t).get(DANCE[0]); xs.push(m[0]); ys.push(m[1]); } expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.05); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.15);
    expect(shown(D(2), ...DANCE)).toBeLessThanOrEqual(1); // the flower has not opened yet
    expect(shown(collect(mk({ reducedMotion: true, force: { sunflower: 1 } }), 1), ...DANCE)).toBe(5);
  });
});

describe('rare rainbow', () => {
  it('fades in and out in the can mist by day, not in rain, not with the can away', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (mk({ visits: v }).state.rainbow) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(100);
    const R = (c, o = {}, x = {}) => collect(mk({ force: { rainbow: 1 }, ...o }), c, x);
    expect(shown(R(8), ...RAIN)).toBe(9); expect(shown(R(24), ...RAIN)).toBe(0); expect(shown(R(8, { hour: 22 }), ...RAIN)).toBe(0);
    expect(shown(R(8, {}, { rain: 1 }), ...RAIN)).toBe(0); expect(shown(R(8, {}, { canHome: false }), ...RAIN)).toBe(0);
    expect(R(1).get(RAIN[0])[3]).toBeLessThan(R(8).get(RAIN[0])[3]);
    expect(L.rainbowAt(100, true)).toBe(1);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, hoglets: 1, crow: 1, fledge: 1, duck: 1, worm: 1, nibble: 1, swallow: 1, rainbow: 1, sunflower: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  });
});
