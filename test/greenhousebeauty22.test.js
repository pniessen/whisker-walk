// Greenhouse beauty pass 22: the bat redrawn with a clear wing outline, a birdhouse with a rare wren, a rare shooting star, a rare hot-air balloon.
// Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 87, triangles: 59981 };
afterEach(() => { vi.useRealTimers(); });

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const BAT = [273, 283], HOUSE = [283, 291], WREN = [291, 295], STAR = [295, 301], BAL = [301, 309];

describe('pass 22: the frame stays net zero', () => {
  it('no more meshes or triangles than before, at noon, 22:00 and Christmas Eve', () => {
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(when));
      const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 } });
      let m = 0, t = 0; scene.traverse((o) => { if (!o.isMesh) return; m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; });
      expect(m, when).toBeLessThanOrEqual(BEFORE.meshes); expect(t, when).toBeLessThanOrEqual(BEFORE.triangles);
      life.dispose(); vi.useRealTimers();
    }
  });
  it('no clock, no random number, no DataTexture, no banned words, no playTune', () => {
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
  it('the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 22, visits: 3, force: { gnome: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(BAL[1]); // later passes append after the balloon
  });
});

describe('the bat has a wing outline: three dots a side, raised elbow, drooping tip', () => {
  it('each wing is three overlapping dots, wider than before, and the elbow is higher than the tip', () => {
    const w = collect(L.createLiving({ hour: 22, force: { bat: 1 } }), 4), at = (k) => w.get(BAT[0] + k);
    expect(shown(w, ...BAT)).toBe(10);
    const body = at(0), sh = at(4), el = at(5), tip = at(6);
    expect(Math.abs(tip[0] - body[0])).toBeGreaterThan(0.5); expect(el[1] - body[1]).toBeGreaterThan(tip[1] - body[1]);
    // neighbours overlap (gap smaller than the dots' size) so the wing reads as one shape
    expect(Math.hypot(el[0] - sh[0], el[1] - sh[1])).toBeLessThan(el[4] + sh[4]); expect(Math.hypot(tip[0] - el[0], tip[1] - el[1])).toBeLessThan(tip[4] + el[4]);
    expect(at(7)[0] - body[0]).toBeGreaterThan(0);
  });
});

describe('the birdhouse and the rare wren', () => {
  it('the house always stands; the wren is rare, by day only, sits above the roof and hops off when she comes close', () => {
    for (const [h, d] of [[3, false], [12, false], [22, true]]) expect(shown(collect(L.createLiving({ hour: h, dusk: d }), 1), ...HOUSE)).toBe(8);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.wren) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    expect(shown(collect(L.createLiving({ hour: 12, force: { wren: 1 } }), 3), ...WREN)).toBe(4);
    expect(shown(collect(L.createLiving({ hour: 22, force: { wren: 1 } }), 3), ...WREN)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 12, force: { wren: 0 } }), 3), ...WREN)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 12, force: { wren: 1 } }), L.BIRDHOUSE.show + 2), ...WREN)).toBe(0); // away between visits
    const w = collect(L.createLiving({ hour: 12, force: { wren: 1 } }), 3); expect(w.get(WREN[0])[1]).toBeGreaterThan(w.get(HOUSE[0] + 5)[1]); // above the roof
    const g = L.createLiving({ hour: 12, force: { wren: 1 } }); let last; for (let t = 0; t < 4; t += 0.1) last = collect(g, t, { cat: { x: L.BIRDHOUSE.x - 1, z: L.BIRDHOUSE.z } });
    expect(shown(last, ...WREN)).toBe(0);
  });
});

describe('the rare shooting star', () => {
  it('is rare, at night only, streaks down the sky for a moment each cycle, and thins its tail on the lite rung', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.star) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    const W = (o, c) => collect(L.createLiving({ hour: 22, force: { star: 1 }, ...o }), c);
    const on = W({}, 0.9); expect(shown(on, ...STAR)).toBe(6); expect(on.get(STAR[0])[1]).toBeGreaterThan(on.get(STAR[0] + 1)[1] - 1); // the head leads
    expect(shown(W({}, 20), ...STAR)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 12, force: { star: 1 } }), 0.9), ...STAR)).toBe(0);
    expect(shown(W({ lite: true }, 0.9), ...STAR)).toBeLessThan(6);
    expect(W({}, 0.3).get(STAR[0])[0]).toBeLessThan(W({}, 1.2).get(STAR[0])[0]); // it travels
  });
});

describe('the rare hot-air balloon', () => {
  it('is rare, by day only, drifts east over the sky, with a basket under the envelope', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.balloon) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    const W = (h, c, o = {}) => collect(L.createLiving({ hour: h, force: { balloon: 1 }, ...o }), c);
    const a = W(12, 5); expect(shown(a, ...BAL)).toBe(8); expect(shown(W(22, 5), ...BAL)).toBe(0);
    expect(W(12, 60).get(BAL[0] + 1)[0]).toBeGreaterThan(a.get(BAL[0] + 1)[0]);
    expect(a.get(BAL[0] + 5)[1]).toBeLessThan(a.get(BAL[0] + 1)[1]); expect(shown(W(12, 5, { lite: true }), ...BAL)).toBeLessThan(8);
  });
});

describe('reduced motion and lite', () => {
  it('reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), c, { rain, wind, cat: { x: L.BIRDHOUSE.x - 1, z: L.BIRDHOUSE.z } }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); });
});
