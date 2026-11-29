// Greenhouse beauty pass 24: crisper frost ferns, moths at the court lamps, a rare dung beetle, a rare owl pellet on the shed roof.
// Dots in the existing Points: net zero frame. Clocks, seasons and dates are handed in; the file also runs under TZ=UTC.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const P = await import('../src/world/greenhouseplan.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const FROST = [334, 406], MOTH = [406, 414], BEETLE = [414, 419], PELLET = [419, 423];

describe('pass 24 frame', () => {
  it('71 more dots, filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(423);
    const w = []; L.createLiving({ hour: 8, season: 'winter', force: { beetle: 1, pellet: 1, frost: 1 } }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('frost ferns are crisp fronds, not a haze', () => {
  const F = (o = {}, c = 1) => collect(L.createLiving({ hour: 7, season: 'winter', ...o }), c);
  it('each fern is 24 small dots: an eight-dot stem and three pairs of slanting fronds that shorten toward the tip', () => {
    const w = F(); expect(shown(w, ...FROST)).toBe(72);
    const fern = [...w.entries()].filter(([j]) => j >= 334 && j < 358).map(([, v]) => v);
    for (const v of fern) expect(v[4]).toBeLessThanOrEqual(0.3); // small dots
    const stem = fern.slice(0, 8), cx = stem[0][0]; for (const v of stem) expect(v[0]).toBeCloseTo(cx, 6);
    for (let k = 1; k < 8; k++) expect(stem[k][1] - stem[k - 1][1]).toBeLessThan(0.12); // a continuous line
    const left = fern.slice(8).filter((v) => v[0] < cx - 0.05), right = fern.slice(8).filter((v) => v[0] > cx + 0.05); expect(left.length).toBe(8); expect(right.length).toBe(8);
    for (const v of fern.slice(8)) expect(Math.abs(v[0] - cx)).toBeLessThan(0.4); // fronds stay close to their stem
    expect(Math.max(...fern.map((v) => v[1]))).toBeLessThan(stem[0][1] + 0.95);
    for (const v of fern) expect(v[5][0]).toBeLessThan(0.9); // a pale blue tint, never pure white
  });
  it('appear on winter mornings only, melt, and keep the stems on lite', () => {
    expect(shown(F({ season: 'summer' }), ...FROST)).toBe(0); expect(shown(F({ hour: 14 }), ...FROST)).toBe(0);
    expect(F({}, 1000).get(334)[3]).toBeLessThan(F().get(334)[3]); expect(shown(F({ lite: true }), ...FROST)).toBe(24);
  });
});

describe('moths at the court lamps', () => {
  it('flutter round both lamps after dark only, wings beating; one each on lite', () => {
    const M = (hour, c, o = {}) => collect(L.createLiving({ hour, ...o }), c);
    expect(shown(M(22, 3), ...MOTH)).toBe(8); expect(shown(M(12, 3), ...MOTH)).toBe(0); expect(shown(M(22, 3, { lite: true }), ...MOTH)).toBe(4);
    const w = M(22, 3); for (let q = 0; q < 8; q++) { const v = w.get(MOTH[0] + q), lp = P.COURT_LAMPS[q < 4 ? 0 : 1]; expect(Math.hypot(v[0] - lp.x, v[2] - lp.z)).toBeLessThan(0.8); expect(v[1]).toBeGreaterThan(2.3); expect(v[1]).toBeLessThan(3.1); }
    const gap = (c) => { const m = M(22, c); return Math.hypot(m.get(MOTH[0])[0] - m.get(MOTH[0] + 1)[0], m.get(MOTH[0])[2] - m.get(MOTH[0] + 1)[2]); };
    let lo = 9, hi = 0; for (let t = 0; t < 2; t += 0.01) { const g = gap(t); lo = Math.min(lo, g); hi = Math.max(hi, g); } expect(hi - lo).toBeGreaterThan(0.04);
  });
});

describe('the rare dung beetle', () => {
  it('is rare, by day only, shoving its seed west and starting over', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.beetle) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    const W = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { beetle: 1 }, ...o }), c);
    expect(shown(W(5), ...BEETLE)).toBe(5); expect(shown(W(5, { force: { beetle: 0 } }), ...BEETLE)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 23, force: { beetle: 1 } }), 5), ...BEETLE)).toBe(0);
    expect(W(30).get(BEETLE[0])[0]).toBeLessThan(W(5).get(BEETLE[0])[0]);
    const seed = W(5).get(BEETLE[0]), body = W(5).get(BEETLE[0] + 2); expect(body[0]).toBeGreaterThan(seed[0]); expect(seed[4]).toBeGreaterThan(body[4] * 1.1); // the seed is bigger than the beetle
    const per = (L.BEETLE.x1 - L.BEETLE.x0) / L.BEETLE.speed; expect(W(5 + per).get(BEETLE[0])[0]).toBeCloseTo(W(5).get(BEETLE[0])[0], 6);
  });
});

describe('the rare owl pellet', () => {
  it('is rare and sits on the shed roof', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.pellet) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    const w = collect(L.createLiving({ hour: 12, force: { pellet: 1 } }), 3); expect(shown(w, ...PELLET)).toBe(4);
    const v = w.get(PELLET[0]); expect(v[1]).toBeGreaterThan(P.SHED.roof); expect(Math.abs(v[0] - P.SHED.x)).toBeLessThan(P.SHED.w / 2); expect(Math.abs(v[2] - P.SHED.z)).toBeLessThan(P.SHED.d / 2);
    expect(shown(collect(L.createLiving({ hour: 12, force: { pellet: 0 } }), 3), ...PELLET)).toBe(0);
  });
});

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, season and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { beetle: 1, pellet: 1, race: 1, tabby: 1, gnome: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { beetle: 1, pellet: 1 } }), 8).size).toBe(L.LIVING_COUNT); });
});
