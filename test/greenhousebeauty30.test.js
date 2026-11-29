// Greenhouse beauty pass 30: a bee skep with streaming bees, a rare toad by the can's hook, a rare robin's nest with a chick. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = L.LIVING_COUNT, B0 = 666, HIVE = [B0, B0 + 20], TOAD = [B0 + 20, B0 + 35], NEST = [B0 + 35, B0 + 54];
const mk = (o = {}) => L.createLiving({ hour: 12, ...o });
const rate = (key) => { let n = 0; for (let v = 0; v < 200; v++) if (mk({ visits: v }).state[key]) n++; return n; };

describe('pass 30 frame', () => {
  it('712 dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(E).toBeGreaterThanOrEqual(727); // the frame total is LIVING_COUNT, never a literal (pass 30 owns slots 666-717); later passes append
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the bee skep', () => {
  it('stands by day with bees leaving and returning; asleep in winter and rain; nothing at night', () => {
    const H = (c, o = {}, x = {}) => collect(mk(o), c, x);
    expect(shown(H(3), ...HIVE)).toBeGreaterThanOrEqual(17); // board, coils, door, landing board, bees
    expect(shown(H(3, { hour: 22 }), ...HIVE)).toBe(13); // the skep alone (board, coils, door, landing board, arch, knob, three seams)
    expect(shown(H(3, { season: 'winter' }), ...HIVE)).toBe(14); // one dozing at the door
    expect(shown(H(3), ...HIVE)).toBeGreaterThan(shown(H(3, {}, { rain: 1 }), ...HIVE));
    expect(shown(H(3, { lite: true }), ...HIVE)).toBeLessThan(shown(H(3), ...HIVE));
    for (let i = 0; i < L.HIVE.bees; i++) {
      const a = L.hiveBee(i, 0.01), mid = L.hiveBee(i, 3.2 * (1 + 0.186 * i)), far = Math.max(...[...Array(40)].map((_, q) => Math.hypot(L.hiveBee(i, q * 0.4).x - L.HIVE.x, L.hiveBee(i, q * 0.4).z - L.HIVE.z)));
      expect(far).toBeGreaterThan(0.8); expect(far).toBeLessThan(4);
      expect(mid.y).toBeGreaterThan(0.1);
    }
    let atDoor = 0; for (let q = 0; q < 400; q++) if (L.hiveBee(0, q * 0.1).al < 0.05) atDoor++; expect(atDoor).toBeGreaterThan(0); expect(atDoor).toBeLessThan(40); // in and out of the door
    expect(L.hiveBee(1, 5, true)).toEqual(L.hiveBee(1, 99, true));
  });
});

describe('the rare toad by the can', () => {
  it('is rare, at dusk and morning, sits, flicks its tongue at a gnat and gulps; goes when the can is carried', () => {
    expect(rate('toad')).toBeGreaterThan(30); expect(rate('toad')).toBeLessThan(100);
    const T = (c, o = {}, x = {}) => collect(mk({ hour: 19, dusk: true, force: { toad: 1 }, ...o }), c, x);
    expect(shown(T(1), ...TOAD)).toBe(12); // sitting: no tongue, no gnat
    expect(shown(T(5), ...TOAD)).toBe(13); // a gnat hovers
    expect(shown(T(6.1), ...TOAD)).toBe(15); // tongue out, the gnat still there
    expect(shown(T(7), ...TOAD)).toBe(12); // gulp
    const out = T(6.1); const tipx = out.get(TOAD[0] + 10)[0]; expect(tipx).toBeLessThan(L.TOAD.x - 0.6); // the tip reaches toward the gnat
    expect(T(7).get(TOAD[0] + 6)[4]).toBeGreaterThan(T(1).get(TOAD[0] + 6)[4] - 0.2); // the throat swells at the gulp
    expect(shown(T(1, { hour: 13, dusk: false }), ...TOAD)).toBe(0);
    expect(shown(T(1, { hour: 13, dusk: false }, { rain: 1 }), ...TOAD)).toBe(12);
    expect(shown(T(1, {}, { canHome: false }), ...TOAD)).toBe(0); expect(shown(collect(mk({ hour: 19, dusk: true, force: { toad: 0 } }), 1), ...TOAD)).toBe(0);
  });
});

describe('the rare robin nest', () => {
  it('is rare, by day, with a chick that gapes, a mother who lands with a worm, feeds and leaves', () => {
    expect(rate('nest')).toBeGreaterThan(30); expect(rate('nest')).toBeLessThan(100);
    const N = (c, o = {}) => collect(mk({ force: { nest: 1 }, ...o }), c);
    expect(shown(N(2), ...NEST)).toBe(11); // cup, eggs, shell, chick (no gape): the mother away
    expect(shown(N(16.5), ...NEST)).toBe(19); // she feeds it, worm in her beak
    expect(shown(N(L.NEST.cycle * 0.75), ...NEST)).toBe(11);
    expect(shown(N(12), ...NEST)).toBe(12); // the gape opens
    expect(shown(N(2, { hour: 22 }), ...NEST)).toBe(0); expect(shown(collect(mk({ force: { nest: 0 } }), 16.5), ...NEST)).toBe(0);
    expect(L.nestAt(14.2).mom).toBeGreaterThan(0); expect(L.nestAt(14.2).mom).toBeLessThan(1); expect(L.nestAt(19.8).mom).toBeLessThan(0); expect(L.nestAt(21).mom).toBe(0);
    const a = N(14).get(NEST[0] + 12), b = N(16.5).get(NEST[0] + 12); expect(a[0]).toBeGreaterThan(b[0] + 0.5); expect(a[1]).toBeGreaterThan(b[1]); // she glides in from up and out
    const cup = N(2).get(NEST[0]); expect(Math.abs(cup[0] - L.NEST.x)).toBeLessThan(0.5);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { toad: 1, nest: 1, bats: 1, rabbit: 1, hedgehog: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    const w = collect(mk({ reducedMotion: true, force: { toad: 1, nest: 1 } }), 5); expect(shown(w, ...HIVE)).toBe(20); expect(shown(w, ...TOAD)).toBe(12); expect(shown(w, ...NEST)).toBe(19);
  });
});
