// Snowville beauty pass 21: the shared-helper trim (snowvillesmallkit.js) and a bird feeder under an eave (snowvillesmall21.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const SMALL = await import('../src/world/snowvillesmall21.js');

const S = await import('../src/world/snowvillesmall21.js');
const S20 = await import('../src/world/snowvillesmall20.js');
const K = await import('../src/world/snowvillesmallkit.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.small21.offsets.all + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 21: the shared kit', () => {
  it('smoothstep, the slot writer and its tint behave as the five copies did', () => {
    expect(K.sm(-1)).toBe(0); expect(K.sm(2)).toBe(1); expect(K.sm(0.5)).toBe(0.5);
    const st = { count: 3, shown: { g: 0 } }; const log = []; const kit = K.slotKit(st, (...a) => log.push(a));
    kit.P_(1, 4, 0, 0, 0, [1, 1, 1], 0.5, 1); kit.P_(2, 4, 0, 0, 0, [1, 1, 1], 0, 1); kit.cnt('g', 0, 3);
    expect(st.vis).toEqual(new Uint8Array([0, 1, 0])); expect(st.shown.g).toBe(1); expect(log).toHaveLength(2);
    const c = kit.rcol([0.5, 0.5, 0.5], 1); expect(c[0]).toBeCloseTo(0.5); expect(c[2]).toBeCloseTo(0.5 * 1);
  });
  it('the pen draws into a clipped cell', () => {
    const calls = []; const g = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, a]), set: () => true }); const pen = K.cellPen(g); pen.at(2, () => pen.E(1, 1, 2, 2, 100)); expect(calls.some((c) => c[0] === 'translate' && c[1][0] === 128)).toBe(true);
  });
});

describe('snowville beauty pass 21: the bird feeder', () => {
  it('it hangs at the east cottage\'s front, off the wall and between the ground and the eave', () => {
    const f = S.feederSpot(); const c = P.COTTAGES.find((k) => k.id === S.SMALL21.id); expect(Math.hypot(f.x - c.x, f.z - c.z)).toBeGreaterThan(c.d / 2); expect(f.y).toBeGreaterThan(P.snowY(c.x, c.z) + 0.8); expect(f.y).toBeLessThan(P.snowY(c.x, c.z) + c.h);
  });
  it('no new object; slots of the one night Points; one cell after pass 20; lite has fewer slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small21.count).toBe(S.small21Count(rung)); }
    expect(S.small21Count('lite')).toBeLessThan(S.small21Count('high')); expect(S.FEEDER).toBe(S20.CELLS); expect(S.CELLS).toBe(S.FEEDER + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall21Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * SMALL.CELLS);
  });
  it('the feeder shows day and night, sways, and seeds fall from it over time', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 1, 2); expect(A(n, 'aS', slot(n, 0))).toBeGreaterThan(0); expect(Math.abs(A(n, 'aK', slot(n, 0)))).toBe(S.FEEDER); }
    const { n } = mk(12); const xs = new Set(); let seen = 0; for (let t = 1; t < 30; t += 0.2) { n.step(0.2, t, { x: 0, y: 0, z: 30 }, null); xs.add(A(n, 'position', slot(n, 0) * 3).toFixed(3)); if (A(n, 'aS', slot(n, 1)) > 0) seen++; }
    expect(xs.size).toBeGreaterThan(3); expect(seen).toBeGreaterThan(2); expect(seen).toBeLessThan(150);
  });
  it('reduced motion is still and identical at every hour and date; the bare rung draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); expect(A(n, 'aS', slot(n, 1))).toBe(0); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small21.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
