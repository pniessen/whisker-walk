// Snowville beauty pass 24: a child makes a snow angel (snowvillesmall24.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall24.js');
const S23 = await import('../src/world/snowvillesmall23.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count + n.small24.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 24: the snow angel', () => {
  it('the angel lies on open snow near the hearth, clear of the fir', () => {
    const a = S.angelSpot(); expect(Math.hypot(a.x - P.HEARTH.x, a.z - P.HEARTH.z)).toBeLessThan(6); expect(a.y).toBeCloseTo(P.snowY(a.x, a.z), 5);
    expect(Math.hypot(a.x - P.SQUARE_FIR.x, a.z - P.SQUARE_FIR.z)).toBeGreaterThan(2);
  });
  it('no new object; two slots of the one night Points; four cells after pass 23; lite has the same slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small24.count).toBe(S.small24Count(rung)); }
    expect(S.LIEA).toBe(S23.CELLS); expect(S.CELLS).toBe(S.ANGEL + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall24Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('the child falls, sweeps, stands and leaves; the print grows, stays, then fades and the play begins again', () => {
    const { n } = mk(12); const K = S.SMALL24; const cells = new Set(); const ph = new Set(); let printMax = 0; const kidXs = new Set(); let printAtEnd = 1;
    for (let t = 0; t < K.every * 2; t += 0.25) {
      n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); const u = t % K.every; ph.add(n.small24.state.phase);
      const pa = A(n, 'color', slot(n, 0) * 4 + 3); const ka = A(n, 'color', slot(n, 1) * 4 + 3); printMax = Math.max(printMax, pa);
      if (ka > 0.3) { cells.add(A(n, 'aK', slot(n, 1))); kidXs.add(A(n, 'position', slot(n, 1) * 3).toFixed(3)); }
      if (u > 0 && u < K.fall) expect(pa).toBeLessThan(0.1); if (u > K.every - 1) printAtEnd = Math.min(printAtEnd, pa);
    }
    expect(cells.has(S.LIEA)).toBe(true); expect(cells.has(S.LIEB)).toBe(true); expect(cells.has(S.KID)).toBe(true); expect(kidXs.size).toBeGreaterThan(4);
    expect(printMax).toBeGreaterThan(0.5); expect(printAtEnd).toBeLessThan(0.2); expect([...ph].sort()).toEqual([1, 2, 3]);
    const lite = mk(12, { rung: 'lite' }); const lc = new Set(); for (let t = 0; t < K.sweep; t += 0.25) { lite.n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); lc.add(A(lite.n, 'aK', slot(lite.n, 1))); } expect(lc.has(S.LIEB)).toBe(false);
  });
  it('reduced motion is the print alone, still and identical at every hour and date; the bare rung draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); expect(n.small24.state.vis[0]).toBe(1); expect(n.small24.state.vis[1]).toBe(0); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small24.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
