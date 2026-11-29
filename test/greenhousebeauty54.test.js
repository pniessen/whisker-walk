// Greenhouse beauty pass 54: the paper plane is a clear folded triangle (4 white dots plus a navy fold line), 1.4x bigger; trimmed shared helpers. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0 };
const run = (clock, o = {}, x = {}) => { const w = new Map(); L.createLiving({ hour: 12, force: { plane: 1, ...OFF }, ...o }).dots({ put: (j, px, y, z, c, a, sz) => w.set(j, { x: px, y, z, c, a, sz }), hide: (j) => w.set(j, null), j0: 0, clock, ...x }); return w; };
const at = (w, k) => w.get(L.PLANE_AT + k);

describe('pass 54 paper plane', () => {
  it('has a white triangle of four dots and a darker centre fold line', () => {
    const w = run(4), bright = (c) => Math.min(...c);
    const tri = [0, 1, 2, 3].map((k) => at(w, k)), fold = [4, 5].map((k) => at(w, k));
    for (const d of tri) { expect(d.a).toBeGreaterThan(0.5); expect(bright(d.c)).toBeGreaterThan(0.9); }
    for (const d of fold) expect(Math.max(...d.c)).toBeLessThan(0.6);
    expect(tri[2].z).not.toBeCloseTo(tri[3].z, 2); // the two wings spread either side of the fold
    expect(Math.abs(tri[2].z - tri[3].z)).toBeGreaterThan(1); // ~1.4x pass 53's spread (0.64)
    expect(tri[0].x).toBeGreaterThan(tri[1].x);
  });
  it('rests as one still picture under reduced motion at any hour', () => {
    const pic = (h, c) => JSON.stringify([...run(c, { reducedMotion: true, hour: h, visits: 1 }).entries()].filter(([j]) => j >= L.PLANE_AT));
    expect(pic(12, 1)).toBe(pic(3, 99));
  });
  it('keeps the frame, with no clock, random number, playTune or banned word', () => {
    expect(L.PLANE_END).toBe(L.LIVING_COUNT); expect(L.PLANE_DOTS).toBe(8);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});
