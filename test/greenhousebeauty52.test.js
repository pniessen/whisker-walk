// Greenhouse beauty pass 52: a rare chain of four soap bubbles floating up off the fountain. Dots in the existing Points: no new mesh, triangle, caster, sound.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const UA = [L.BUB_AT, L.BUB_END], B = L.BUBBLE;
const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0 };
const mk = (o = {}) => L.createLiving({ hour: 12, force: { bubble: 1, ...OFF }, ...o });
const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
const at = (w, k) => w.get(L.BUB_AT + k);

describe('pass 52 frame', () => {
  it('ends the frame; no clock, random number, playTune or banned word', () => {
    expect(UA[0]).toBe(L.BOAT_END); expect(UA[1]).toBe(L.LIVING_COUNT); expect(L.BUB_DOTS).toBe(8);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the soap bubbles', () => {
  it('rise off the fountain in a staggered chain, each with a glint', () => {
    const w = S(4);
    const ys = [0, 1, 2, 3].map((q) => L.bubbleAt(4, q).y); expect(new Set(ys.map((y) => y.toFixed(2))).size).toBe(4);
    for (const q of [0, 1, 2, 3]) { const b = L.bubbleAt(4, q); if (b.vis) { expect(b.y).toBeGreaterThan(B.y - 0.2); expect(b.y).toBeLessThan(B.y + B.rise + 0.3); expect(Math.hypot(b.x - B.x, b.z - B.z)).toBeLessThan(B.reach + 0.5); } }
    const b0 = at(w, 0), g0 = at(w, 1); expect(b0[3]).toBeGreaterThan(0.3); expect(b0[3]).toBeLessThan(0.9); expect(g0[3]).toBeGreaterThan(0.8); expect(g0[1]).toBeGreaterThan(b0[1]);
    expect(L.bubbleAt(0.5, 0).y).toBeLessThan(L.bubbleAt(3, 0).y);
  });
  it('swell, then pop and are gone until the next round', () => {
    expect(L.bubbleAt(3, 0).s).toBeGreaterThan(L.bubbleAt(0.1, 0).s); expect(L.bubbleAt(5.8, 0).a).toBeLessThan(0.5); expect(L.bubbleAt(5.8, 0).s).toBeGreaterThan(L.bubbleAt(5, 0).s);
    expect(L.bubbleAt(B.life + 1, 0).vis).toBe(0); expect(L.bubbleAt(B.cycle + 2, 0).vis).toBe(1); expect(shown(S(B.life + 1.5, {}), ...UA)).toBeGreaterThan(0);
  });
  it('is by day, not in rain, rare by the walk; no glints on lite', () => {
    expect(shown(S(4, { hour: 23 }), ...UA)).toBe(0); expect(shown(S(4, {}, { rain: 1 }), ...UA)).toBe(0); expect(shown(S(4, { force: { bubble: 0 } }), ...UA)).toBe(0);
    let r = 0; for (let v = 0; v < 400; v++) if (L.createLiving({ visits: v }).state.bubble) r++; expect(r).toBeGreaterThan(70); expect(r).toBeLessThan(170);
    const l = S(4, { lite: true }); for (const q of [0, 1, 2, 3]) expect(at(l, 2 * q + 1)).toBeNull();
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.BUB_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.bubbleAt(1, 2, true)).toEqual(L.bubbleAt(99, 2, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...UA)).toBe(L.BUB_DOTS);
  });
});
