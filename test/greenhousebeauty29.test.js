// Greenhouse beauty pass 29: a spider spinning an orb web on the north hedge, a rare stream of bats from the shed roof at dusk, a rare rabbit at the clover. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = L.LIVING_COUNT, B0 = 569, WEB = [B0, B0 + 64], BAT = [B0 + 64, B0 + 89], RAB = [B0 + 89, B0 + 97];
const mk = (o = {}) => L.createLiving({ hour: 12, ...o });
const rate = (key) => { let n = 0; for (let v = 0; v < 200; v++) if (mk({ visits: v }).state[key]) n++; return n; };

describe('pass 29 frame', () => {
  it('666 dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(E).toBeGreaterThanOrEqual(727); // the frame total is LIVING_COUNT, never a literal (pass 29 owns the first 666 slots, B0 = 569 + 97); later passes append
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the spider spinning its web', () => {
  it('lays spokes one by one, then rings, rests, fades and starts over', () => {
    const W = (c, o = {}) => collect(mk(o), c);
    const n = (c) => shown(W(c), ...WEB);
    expect(L.spinAt(0).spokes).toBe(0); expect(L.spinAt(L.SPIN.cycle * 0.2).spokes).toBeGreaterThan(0.5); expect(L.spinAt(L.SPIN.cycle * 0.2).rings).toBe(0);
    expect(n(1)).toBeLessThan(n(L.SPIN.cycle * 0.2)); expect(n(L.SPIN.cycle * 0.2)).toBeLessThan(n(L.SPIN.cycle * 0.6)); expect(n(L.SPIN.cycle * 0.6)).toBeLessThan(n(L.SPIN.cycle * 0.84));
    expect(n(L.SPIN.cycle * 0.84)).toBeGreaterThanOrEqual(60); // finished: spokes, rings, spider, dew
    expect(n(L.SPIN.cycle * 0.99)).toBeLessThan(n(L.SPIN.cycle * 0.84)); // fading
    expect(n(L.SPIN.cycle + 1)).toBe(n(1)); // starts over
    expect(shown(W(L.SPIN.cycle * 0.84, { hour: 22 }), ...WEB)).toBe(0); // by day
    const w = W(L.SPIN.cycle * 0.84); for (let j = WEB[0]; j < WEB[1]; j++) { const v = w.get(j); if (v) { expect(Math.abs(v[0] - L.SPIN.x)).toBeLessThan(0.7); expect(v[2]).toBeCloseTo(L.SPIN.z, 1); } }
  });
});

describe('the rare bat stream', () => {
  it('is rare, at dusk only, and pours from the shed roof one bat after another', () => {
    expect(rate('bats')).toBeGreaterThan(30); expect(rate('bats')).toBeLessThan(100);
    const V = (c, o = {}) => collect(mk({ hour: 19, dusk: true, force: { bats: 1 }, ...o }), c);
    expect(shown(V(0.5), ...BAT)).toBe(5); // the first bat only: body and four wing dots
    expect(shown(V(0.5 + 3 * L.BATS.gap), ...BAT)).toBe(20);
    expect(shown(V(30), ...BAT)).toBe(0); // the stream is over till the next round
    expect(shown(V(3, { hour: 12, dusk: false }), ...BAT)).toBe(0); expect(shown(collect(mk({ hour: 19, dusk: true, force: { bats: 0 } }), 3), ...BAT)).toBe(0);
    const a = V(0.5).get(BAT[0]), b = V(5).get(BAT[0]);
    expect(a[0]).toBeLessThan(L.BATS.x + 1); expect(a[1]).toBeGreaterThan(L.BATS.y); expect(b[0]).toBeLessThan(a[0] - 3); expect(b[1]).toBeGreaterThan(a[1]);
    const ys = []; for (let t = 1; t < 2; t += 0.05) ys.push(V(t).get(BAT[0] + 2)[1] - V(t).get(BAT[0] + 1)[1]); expect(Math.max(...ys)).toBeGreaterThan(Math.min(...ys) + 0.1); // wings flap
  });
});

describe('the rare rabbit at the clover', () => {
  it('is rare, by day, nibbles, sits up, hops off at the end and when she comes close', () => {
    expect(rate('rabbit')).toBeGreaterThan(30); expect(rate('rabbit')).toBeLessThan(100);
    const R = (c, o = {}, x = {}) => collect(mk({ force: { rabbit: 1 }, ...o }), c, x);
    expect(shown(R(3), ...RAB)).toBe(8); expect(shown(R(3, { hour: 22 }), ...RAB)).toBe(0); expect(shown(collect(mk({ force: { rabbit: 0 } }), 3), ...RAB)).toBe(0);
    expect(R(3).get(RAB[0] + 5)[1]).toBeGreaterThan(R(3).get(RAB[0] + 2)[1]); // an ear above the head
    const up = R(8).get(RAB[0] + 5)[1], down = R(5).get(RAB[0] + 5)[1]; expect(up).toBeGreaterThan(down - 0.01);
    expect(shown(R(L.RABBIT.stay + 0.7), ...RAB)).toBe(8); expect(R(L.RABBIT.stay + 0.7).get(RAB[0])[0]).toBeLessThan(L.RABBIT.x - 1); // hopping off
    expect(shown(R(L.RABBIT.stay + 2), ...RAB)).toBe(0);
    const g = mk({ force: { rabbit: 1 } }); let last; for (let t = 2; t < 5; t += 0.1) last = collect(g, t, { cat: { x: L.RABBIT.x + 1, z: L.RABBIT.z } });
    expect(shown(last, ...RAB)).toBe(0);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, nibble: 1, swallow: 1, rainbow: 1, sunflower: 1, pad: 1, squirrel: 1, bats: 1, rabbit: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    const w = collect(mk({ reducedMotion: true, force: { bats: 1, rabbit: 1 } }), 5); expect(shown(w, ...WEB)).toBeGreaterThanOrEqual(60); expect(shown(w, ...BAT)).toBe(25); expect(shown(w, ...RAB)).toBe(8);
  });
});
