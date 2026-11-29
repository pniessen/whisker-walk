// Greenhouse beauty pass 36: hummingbird wing arcs, a rare chrysalis and butterfly, a chick at the birdhouse door. Dots in the existing Points: no new mesh, triangle, caster or sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const CH = [L.CHRY_AT, L.CHRY_AT + L.CHRY_DOTS], CK = [L.CHICK_AT, L.CHICK_AT + L.CHICK_DOTS], HUM = [L.HUMMING_AT, L.HUMMING_AT + L.HUMMING_DOTS];
const mk = (o = {}) => L.createLiving({ hour: 12, force: { emerge: 1, wren: 1, hummer: 1 }, ...o });

describe('pass 36 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(CK[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the hummingbird wings', () => {
  it('are two arcs of three dots that sweep in turns; lite keeps one', () => {
    const h = (c, o) => collect(mk(o), c, {}); const a = (c, q) => h(c).get(HUM[0] + q);
    expect(shown(h(3), HUM[0] + 7, HUM[1])).toBe(6); expect(shown(h(3, { lite: true }), HUM[0] + 7, HUM[1])).toBe(3);
    expect(Math.abs(a(3, 8)[1] - a(3.01, 8)[1])).toBeGreaterThan(0.01); expect(a(3, 8)[3]).toBeGreaterThan(0.8); // bright
    expect(a(3, 8)[1] - a(3, 7)[1]).not.toBe(0);
  });
});

describe('the chrysalis', () => {
  const C = (c, o = {}, x = {}) => collect(mk(o), c, x);
  it('hangs, darkens, splits; a butterfly crawls out, expands, flies off; the husk stays; rare; by day only', () => {
    expect(shown(C(3), ...CH)).toBe(6); expect(shown(C(3, { lite: true }), ...CH)).toBe(5); // stem, twig, pod, gold stud
    const pod = (c) => C(c).get(CH[0] + 3); expect(pod(3)[5][0]).toBeGreaterThan(pod(8)[5][0] + 0.1); // it darkens
    expect(shown(C(12), ...CH)).toBe(11); expect(shown(C(25), ...CH)).toBe(13); expect(shown(C(40), ...CH)).toBe(5); // butterfly out; later only the husk
    const wing = (c) => C(c).get(CH[0] + 8); expect(wing(12)[4]).toBeLessThan(wing(25)[4] - 0.3); // wings swell
    expect(C(12).get(CH[0] + 6)[1]).toBeLessThan(C(9.5).get(CH[0] + 6)[1] + 0.01); // it hangs lower
    expect(C(33).get(CH[0] + 6)[1]).toBeGreaterThan(C(25).get(CH[0] + 6)[1] + 0.3); // flies up
    expect(shown(C(3, { hour: 23 }), ...CH)).toBe(0); expect(shown(C(3, { season: 'winter' }), ...CH)).toBe(0); expect(shown(C(3, {}, { rain: 1 }), ...CH)).toBe(0);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.emerge) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(90);
    expect(L.emergeAt(1, true)).toEqual(L.emergeAt(77, true));
  });
});

describe('the chick at the door', () => {
  const K = (c, o = {}, x = {}) => collect(mk(o), c, x);
  it('peeks, gapes when the wren lands at the doorway with a bug; gone with her', () => {
    expect(shown(K(0.5), ...CK)).toBe(2); expect(shown(K(4.5), ...CK)).toBe(3); // the bug while she carries it
    expect(K(4.5).get(CK[0] + 1)[3]).toBeGreaterThan(K(0.5).get(CK[0] + 1)[3] + 0.2); // the gape opens
    expect(L.feedAt(4.5).fd).toBe(1); expect(L.feedAt(0.5).fd).toBe(0);
    expect(shown(K(4.5, { hour: 23 }), ...CK)).toBe(0); expect(shown(K(4.5, { force: { wren: 0 } }), ...CK)).toBe(0);
    expect(shown(K(4.5, {}, { cat: { x: L.BIRDHOUSE.x - 1, z: L.BIRDHOUSE.z } }), ...CK)).toBe(0);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...CH)).toBe(13); expect(shown(w, ...CK)).toBe(2);
  });
});
