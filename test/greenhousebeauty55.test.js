// Greenhouse beauty pass 55: a rare red-and-yellow kite on a string over the south lawn (20 dots in the existing Points: no new mesh, triangle, caster, sound).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0, plane: 0 };
const run = (clock, o = {}, x = {}) => { const w = new Map(); L.createLiving({ hour: 12, force: { kite: 1, ...OFF }, ...o }).dots({ put: (j, px, y, z, c, a, sz) => w.set(j, { x: px, y, z, c, a, sz }), hide: (j) => w.set(j, null), j0: 0, clock, ...x }); return w; };
const at = (w, k) => w.get(L.KITE_AT + k);

describe('pass 55 kite', () => {
  it('flies a diamond high over the lawn with a tail below it and a string down to the peg', () => {
    const w = run(12), d = [...Array(13).keys()].map((k) => at(w, k)), tail = [13, 14, 15, 16].map((k) => at(w, k)), str = [17, 18, 19, 20, 21, 22].map((k) => at(w, k));
    for (const p of [...d, ...tail, ...str]) { expect(p).not.toBeNull(); expect(p.a).toBeGreaterThan(0.3); }
    expect(d[0].y).toBeGreaterThan(d[1].y + 1); // top above bottom
    expect(d[3].x).toBeGreaterThan(d[2].x + 0.8); // right wider than left
    expect(Math.max(...tail.map((p) => p.y))).toBeLessThan(d[1].y); // the tail hangs below the diamond
    expect(Math.max(...str.map((p) => p.y))).toBeLessThan(d[1].y);
    expect(Math.min(...str.map((p) => p.y))).toBeGreaterThan(0);
  });
  it('is gone in rain, with her close, or when not rolled; and flies only by day', () => {
    expect(at(run(12, {}, { rain: 1 }), 0)).toBeNull();
    expect(at(run(12, {}, { cat: { x: L.KITE.px, z: L.KITE.pz } }), 0)).toBeNull();
    expect(at(run(12, { force: { kite: 0, ...OFF } }), 0)).toBeNull();
    expect(at(run(12, { hour: 2 }), 0)).toBeNull();
  });
  it('rests as one still picture under reduced motion at any hour', () => {
    const pic = (h, c) => JSON.stringify([...run(c, { reducedMotion: true, hour: h, visits: 1 }).entries()].filter(([j]) => j >= L.KITE_AT));
    expect(pic(12, 1)).toBe(pic(3, 99));
  });
  it('keeps the frame, with no clock, random number, playTune or banned word', () => {
    expect(L.KITE_END).toBe(L.SLUG_AT); expect(L.KITE_AT).toBe(L.PLANE_END); expect(L.KITE_DOTS).toBe(23);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});
