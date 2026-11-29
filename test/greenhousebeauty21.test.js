// Greenhouse beauty pass 21: the gnome's beard is a narrow wedge, a scarecrow, a rare crow on its arm, a rare bat.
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
const GNO = [192, 210], SCA = [249, 266], CRO = [266, 273], BAT = [273, 283];

describe('pass 21: the frame stays net zero', () => {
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
    const w = []; const g = L.createLiving({ hour: 22, visits: 3, force: { gnome: 1, crow: 1, bat: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(BAT[1]);
  });
});

describe('the gnome\'s beard is a narrow white wedge below the face', () => {
  it('four dots on the centre line, each smaller and lower than the one above, all below the face and not wider than it', () => {
    const w = collect(L.createLiving({ hour: 12, force: { gnome: 1 } }), 4), at = (k) => w.get(GNO[0] + k), face = at(6);
    for (let q = 0; q < 4; q++) {
      const b = at(8 + q); expect(b[0]).toBeCloseTo(face[0], 5); expect(b[1]).toBeLessThan(face[1]);
      if (q) { expect(b[1]).toBeLessThan(at(7 + q)[1]); expect(b[4]).toBeLessThan(at(7 + q)[4]); }
    }
    expect(at(8)[4]).toBeLessThan(face[4]);
    expect(shown(w, ...GNO)).toBe(17);
  });
});

describe('the scarecrow', () => {
  it('always stands: pole, crossbar, hands, shirt, head, hat above the head; the hat tips more in wind; one still picture in reduced motion', () => {
    const w = collect(L.createLiving({ hour: 3 }), 1); expect(shown(w, ...SCA)).toBe(17);
    const at = (k) => w.get(SCA[0] + k); expect(at(16)[1]).toBeGreaterThan(at(12)[1]); expect(at(12)[1]).toBeGreaterThan(at(6)[1]); expect(at(6)[2]).toBeLessThan(at(0)[2]); expect(at(8)[2]).toBeGreaterThan(at(0)[2]); // the crossbar runs north to south
    const lean = (wind) => { const g = L.createLiving({ hour: 12 }); let m = 0; for (let i = 0; i < 300; i++) { const v = collect(g, i / 10, { wind }).get(SCA[0] + 16); m = Math.max(m, Math.abs(v[0] - L.SCARECROW.x)); } return m; };
    expect(lean(1)).toBeGreaterThan(lean(0));
    const still = (c, wnd) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true }), c, { wind: wnd }).entries()].filter(([j]) => j >= SCA[0] && j < SCA[1]));
    expect(still(1, 0)).toBe(still(50, 1));
  });
});

describe('the rare crow', () => {
  it('is rare by the hash, forceable, on the scarecrow\'s arm by day only, and flies off early when she comes close', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.crow) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    const run = (o, c, cat) => { const g = L.createLiving({ force: { crow: 1 }, ...o }); let w; for (let t = 0; t <= c; t += 0.1) w = collect(g, t, cat ? { cat } : {}); return { g, w }; };
    const perched = L.CROW.land + 4;
    expect(shown(run({ hour: 12 }, perched).w, ...CRO)).toBe(7);
    expect(shown(run({ hour: 22 }, perched).w, ...CRO)).toBe(0);
    expect(shown(run({ hour: 12 }, 1).w, ...CRO)).toBe(7); // arriving
    expect(shown(collect(L.createLiving({ hour: 12, force: { crow: 0 } }), perched), ...CRO)).toBe(0);
    expect(shown(run({ hour: 12 }, L.CROW.cycle - 1).w, ...CRO)).toBe(0); // away between visits
    const near = run({ hour: 12 }, perched + 3, { x: L.SCARECROW.x + 2, z: L.SCARECROW.z + 1 }); expect(near.g.state.cflee).toBeGreaterThan(0.5);
    expect(shown(near.w, ...CRO)).toBe(0);
  });
});

describe('the rare bat', () => {
  it('is rare by the hash, out at dusk and night only, flaps its wings, and is a still picture in reduced motion', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.bat) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    expect(shown(collect(L.createLiving({ hour: 22, force: { bat: 1 } }), 4), ...BAT)).toBe(10);
    expect(shown(collect(L.createLiving({ hour: 18.5, dusk: true, force: { bat: 1 } }), 4), ...BAT)).toBe(10);
    expect(shown(collect(L.createLiving({ hour: 12, force: { bat: 1 } }), 4), ...BAT)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 22, force: { bat: 0 } }), 4), ...BAT)).toBe(0);
    const g = L.createLiving({ hour: 22, force: { bat: 1 } }); const ys = new Set(); let minx = 1e9, maxx = -1e9;
    for (let i = 0; i < 200; i++) { const w = collect(g, i / 10), v = w.get(BAT[0] + 4); ys.add(v[1].toFixed(3)); minx = Math.min(minx, w.get(BAT[0])[0]); maxx = Math.max(maxx, w.get(BAT[0])[0]); }
    expect(ys.size).toBeGreaterThan(10); expect(minx).toBeGreaterThan(L.BAT.x - L.BAT.r - 0.5); expect(maxx).toBeLessThan(L.BAT.x + L.BAT.r + 0.5);
  });
});

describe('reduced motion and lite', () => {
  it('reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1, crow: 1, bat: 1 } }), c, { rain, wind, cat: { x: L.MOLE.x + 4, z: L.MOLE.z } }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { crow: 1, bat: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); });
});
