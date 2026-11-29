// Greenhouse beauty pass 20: the gnome redrawn, a pinwheel, a mole hill with a rare mole, and a rare hedgehog.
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
const GNO = [192, 210], PIN = [216, 228], MOL = [228, 237], HED = [237, 249];

describe('pass 20: the frame stays net zero', () => {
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
    const w = []; const g = L.createLiving({ hour: 22, visits: 3, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(HED[1]); // later passes append after the hedgehog
  });
});

describe('the gnome has a silhouette', () => {
  it('stands day and night with boots, coat, arms, face, nose, beard, a four-part hat and a lantern; the hat is above the face, the beard below it', () => {
    const day = collect(L.createLiving({ hour: 12, force: { gnome: 1 } }), 4), nt = collect(L.createLiving({ hour: 22, force: { gnome: 1 } }), 4);
    expect(shown(day, ...GNO)).toBe(17); expect(shown(nt, ...GNO)).toBe(18);
    const at = (k) => day.get(GNO[0] + k);
    const face = at(6), beard = at(8), hat = at(12), tip = at(15), boot = at(0), lantern = at(16);
    expect(hat[1]).toBeGreaterThan(face[1]); expect(tip[1]).toBeGreaterThan(hat[1]); expect(beard[1]).toBeLessThan(face[1]); expect(boot[1]).toBeLessThan(beard[1]);
    expect(lantern[0]).toBeGreaterThan(face[0] + 0.2); // held out to the side
    expect(shown(collect(L.createLiving({ hour: 12, force: { gnome: 0 } }), 4), ...GNO)).toBe(0);
  });
});

describe('the pinwheel', () => {
  it('always stands, spins with the wind, and is one still picture in reduced motion', () => {
    expect(shown(collect(L.createLiving({ hour: 3 }), 1), ...PIN)).toBe(12);
    const turn = (wind) => { const g = L.createLiving({ hour: 12 }); let w; for (let i = 0; i < 30; i++) w = collect(g, i / 30, { wind }); return w.get(PIN[0] + 5)[1]; };
    const calm = L.createLiving({ hour: 12 }); let a = collect(calm, 0, { wind: 0 }).get(PIN[0] + 5).slice(); for (let i = 1; i < 10; i++) collect(calm, i / 10, { wind: 0 });
    const b = collect(calm, 1, { wind: 0 }).get(PIN[0] + 5); expect(Math.abs(b[1] - a[1]) + Math.abs(b[0] - a[0])).toBeGreaterThan(0);
    expect(turn(1)).not.toBe(turn(0));
    const still = (c, wnd) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true }), c, { wind: wnd }).entries()].filter(([j]) => j >= PIN[0] && j < PIN[1]));
    expect(still(1, 0)).toBe(still(50, 1));
  });
});

describe('the mole hill and the rare mole', () => {
  it('the hill is always there; the mole is rare, pops up while she is a little way off, and ducks when she is close', () => {
    for (let v = 0, n = 0; v < 200; v++) { if (L.createLiving({ visits: v }).state.mole) n++; if (v === 199) { expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110); } }
    const at = (dist, o = {}) => { const g = L.createLiving({ hour: 12, force: { mole: 1 }, ...o }); let w; for (let i = 0; i < 90; i++) w = collect(g, 1 + i / 30, { cat: { x: L.MOLE.x + dist, z: L.MOLE.z } }); return shown(w, ...MOL); };
    expect(at(5)).toBe(9); expect(at(1)).toBe(4); expect(at(30)).toBe(4);
    expect(shown(collect(L.createLiving({ hour: 12, force: { mole: 0 } }), 1, { cat: { x: L.MOLE.x + 5, z: L.MOLE.z } }), ...MOL)).toBe(4);
    const g = L.createLiving({ hour: 12, force: { mole: 1 } }); let w; for (let i = 0; i < 90; i++) w = collect(g, 1 + i / 30, { cat: { x: L.MOLE.x + 5, z: L.MOLE.z } }); // later in the period she is gone below again
    for (let i = 0; i < 120; i++) w = collect(g, 1 + L.MOLE.show + i / 30, { cat: { x: L.MOLE.x + 5, z: L.MOLE.z } }); expect(shown(w, ...MOL)).toBe(4);
  });
});

describe('the rare hedgehog', () => {
  it('is rare by the hash, forceable, out at dusk and night only, and rolls into a ball when she comes close', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.hedge) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    expect(shown(collect(L.createLiving({ hour: 22, force: { hedgehog: 1 } }), 4), ...HED)).toBe(12);
    expect(shown(collect(L.createLiving({ hour: 18.5, dusk: true, force: { hedgehog: 1 } }), 4), ...HED)).toBe(12);
    expect(shown(collect(L.createLiving({ hour: 12, force: { hedgehog: 1 } }), 4), ...HED)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 22, force: { hedgehog: 0 } }), 4), ...HED)).toBe(0);
    const g = L.createLiving({ hour: 22, force: { hedgehog: 1 } }); let w; for (let i = 0; i < 120; i++) w = collect(g, i / 30, { cat: { x: 20, z: L.HEDGEHOG.z + 1 } });
    expect(g.state.curl).toBeGreaterThan(0.9); expect(shown(w, ...HED)).toBe(7); // spines and body only
    for (let i = 0; i < 120; i++) w = collect(g, 4 + i / 30, { cat: { x: -30, z: 40 } }); expect(g.state.curl).toBeLessThan(0.1); expect(shown(w, ...HED)).toBe(12);
    const x0 = L.createLiving({ hour: 22, force: { hedgehog: 1 } }); let c1 = 0, w1; for (let i = 0; i < 600; i++) { c1 += 0.1; w1 = collect(x0, c1); } expect(x0.state.hwalked).toBeGreaterThan(1);
    for (const [k, p] of w1.entries()) if (p && k >= HED[0] && k < HED[1]) { expect(p[0]).toBeGreaterThan(L.HEDGEHOG.x0 - 1); expect(p[0]).toBeLessThan(L.HEDGEHOG.x1 + 1); }
  });
});

describe('reduced motion and lite', () => {
  it('reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1 } }), c, { rain, wind, cat: { x: L.MOLE.x + 4, z: L.MOLE.z } }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { gnome: 1, hedgehog: 1, mole: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); });
});
