// Snowville beauty pass 23: an ice-fisher's hole with a bobbing float and a line of drying mittens (snowvillesmall23.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall23.js');
const S22 = await import('../src/world/snowvillesmall22.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count + n.small23.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 23: the hole and the mitten line', () => {
  it('the hole is on the pond clear of the skaters\' loop; the line stands near the hearth; the cord sags', () => {
    const h = S.holeSpot(); expect(Math.hypot(h.x - P.POND.x, h.z - P.POND.z)).toBeLessThan(P.POND.r); expect(h.y).toBeCloseTo(P.snowY(h.x, h.z), 5);
    expect(((h.x - P.POND.x) / 4.6) ** 2 + ((h.z - P.POND.z) / 3.3) ** 2).toBeGreaterThan(1.8);
    const l = S.lineSpot(); expect(Math.hypot(l.x - P.HEARTH.x, l.z - P.HEARTH.z)).toBeLessThan(5);
    expect(S.cordAt(0.5)).toBeLessThan(S.cordAt(0.05)); expect(S.cordAt(-1)).toBe(S.cordAt(0)); expect(S.cordAt(2)).toBe(S.cordAt(1));
    for (const dx of S.SMALL23.mitDx) expect(Math.abs(dx)).toBeLessThan(S.SMALL23.lineSize / 2);
  });
  it('no new object; slots of the one night Points; six cells after pass 22; lite has fewer slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small23.count).toBe(S.small23Count(rung)); }
    expect(S.small23Count('lite')).toBeLessThan(S.small23Count('high')); expect(S.HOLE).toBe(S22.CELLS); expect(S.CELLS).toBe(S.MITT + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall23Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('they show day and night; the float dips and a ripple spreads; the mittens hang in three colours and sway', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 1, 2); for (const i of [0, 1, 2, 3, 4, 5, 6]) expect(A(n, 'aS', slot(n, i))).toBeGreaterThan(0); }
    const { n } = mk(12); let maxDip = 0; let rip = 0; const xs = new Set(); for (let t = 1; t < 70; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); maxDip = Math.max(maxDip, n.small23.state.dip); if (A(n, 'color', slot(n, 7) * 4 + 3) > 0.3) rip++; xs.add(A(n, 'position', slot(n, 4) * 3).toFixed(4)); }
    expect(maxDip).toBeGreaterThan(0.5); expect(rip).toBeGreaterThan(4); expect(xs.size).toBeGreaterThan(5);
    const c = (i) => [0, 1, 2].map((k) => A(n, 'color', slot(n, 4 + i) * 4 + k)); expect(c(0)[0]).toBeGreaterThan(c(0)[2]); expect(c(1)[2]).toBeGreaterThan(c(1)[0]); expect(c(2)[0]).toBeGreaterThan(c(2)[2]);
  });
  it('reduced motion is still and identical at every hour and date; the bare rung draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); expect(n.small23.state.dip).toBe(0); expect(n.small23.state.vis[7]).toBe(0); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small23.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
