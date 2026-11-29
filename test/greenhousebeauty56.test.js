// Greenhouse beauty pass 56: the kite diamond straightened with a 6-dot string; a rare garden slug on the south lawn (dots in the existing Points: no new mesh, triangle, caster, sound).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0, plane: 0, kite: 0 };
const run = (clock, o = {}, x = {}) => { const w = new Map(); L.createLiving({ hour: 12, force: { slug: 1, ...OFF }, ...o }).dots({ put: (j, px, y, z, c, a, sz) => w.set(j, { x: px, y, z, c, a, sz }), hide: (j) => w.set(j, null), j0: 0, clock, ...x }); return w; };
const at = (w, k) => w.get(L.SLUG_AT + k);

describe('pass 56 slug and straight kite', () => {
  it('draws the kite diamond symmetric about its centre with a six-dot string', () => {
    const w = run(12, { force: { kite: 1, slug: 0, ...OFF, kite: 1 } }, { }), k = (i) => w.get(L.KITE_AT + i);
    const cx = (k(2).x + k(3).x) / 2, cyy = (k(0).y + k(1).y) / 2;
    expect(Math.abs(k(12).x - cx)).toBeLessThan(0.02); expect(Math.abs(k(12).y - cyy)).toBeLessThan(0.02);
    expect(Math.abs((k(4).y + k(11).y) / 2 - cyy)).toBeLessThan(0.02);
    expect(L.KITE_DOTS).toBe(23); for (let i = 17; i < 23; i++) expect(k(i)).not.toBeNull();
  });
  it('crawls a body with feelers and a trail east across the lawn, gone with her close or unrolled', () => {
    const a = run(5), b = run(40);
    for (let k = 0; k < L.SLUG_DOTS; k++) expect(at(a, k)).not.toBeNull();
    expect(at(a, 0).x).toBeGreaterThan(at(a, 1).x); expect(at(a, 1).x).toBeGreaterThan(at(a, 2).x);
    expect(at(a, 3).y).toBeGreaterThan(at(a, 0).y); expect(at(a, 5).x).toBeLessThan(at(a, 2).x);
    expect(at(b, 0).x).toBeGreaterThan(at(a, 0).x);
    expect(at(run(5, {}, { cat: { x: at(a, 0).x, z: L.SLUG.z } }), 0)).toBeNull();
    expect(at(run(5, { force: { slug: 0, ...OFF } }), 0)).toBeNull();
    expect(at(run(5, { hour: 2 }), 0)).toBeNull();
  });
  it('rests as one still picture under reduced motion at any hour', () => {
    const pic = (h, c) => JSON.stringify([...run(c, { reducedMotion: true, hour: h, visits: 1 }).entries()].filter(([j]) => j >= L.KITE_AT));
    expect(pic(12, 1)).toBe(pic(3, 99));
  });
  it('keeps the frame, with no clock, random number, playTune or banned word', () => {
    expect(L.SLUG_END).toBe(L.LIVING_COUNT); expect(L.SLUG_AT).toBe(L.KITE_END); expect(L.SLUG_DOTS).toBe(7);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});
