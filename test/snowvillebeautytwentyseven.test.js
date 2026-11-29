// Snowville beauty pass 27: a fox mousing in the snow (snowvillesmall27.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall27.js');
const S26 = await import('../src/world/snowvillesmall26.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count - n.small27.count + n.small27.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 27: the fox mousing in the snow', () => {
  it('the whole path is open snow, clear of cottages, lamps and the keep-out spots', () => {
    const K = S.SMALL27;
    for (let x = K.ax; x <= K.bx; x += 0.5) { expect(P.clearOf(x, K.z, 0.5)).toBe(true); for (const L of P.LAMPS) expect(Math.hypot(x - L.x, K.z - L.z)).toBeGreaterThan(1.5); }
    expect(K.ax).toBeLessThan(K.sx); expect(K.sx).toBeLessThan(K.hx); expect(K.hx).toBeLessThan(K.bx);
  });
  it('no new object; slots of the one night Points (fewer on lite); three cells after pass 26', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small27.count).toBe(S.small27Count(rung)); expect(S.small27Count(rung)).toBe(3 + (rung === 'lite' ? S.SMALL27.litePuffs : S.SMALL27.puffs)); }
    expect(S.TROTA).toBe(S26.CELLS); expect(S.CELLS).toBe(S.DIVE + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall27Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('the fox trots in, listens, leaps in an arc, dives, backs out, trots on and fades; then it begins again', () => {
    const K = S.SMALL27; expect(S.foxAt(0).a).toBe(0); expect(S.foxAt(K.stop - 0.1).x).toBeCloseTo(K.sx, 1);
    expect(S.foxAt(K.stop + 1).pose).toBe(2); expect(S.foxAt((K.leap + K.land) / 2).lift).toBeGreaterThan(K.arc * 0.9); expect(S.foxAt(K.land + 1).pose).toBe(4); expect(S.foxAt(K.land + 1).x).toBe(K.hx);
    expect(S.foxAt(K.out + 1).pose).toBe(0); expect(S.foxAt(K.gone).a).toBeCloseTo(0, 3); expect(S.foxAt(K.every - 1).a).toBe(0); expect(S.foxAt(K.every + K.stop - 0.1).x).toBeCloseTo(K.sx, 1);
    const { n } = mk(12); const seen = new Set(); let dent = 0; let puffs = 0;
    for (let t = 0; t < K.every; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); seen.add(Math.abs(A(n, 'aK', slot(n, 0)))); dent = Math.max(dent, A(n, 'color', slot(n, 2) * 4 + 3)); for (let j = 0; j < K.puffs; j++) puffs = Math.max(puffs, A(n, 'color', slot(n, 3 + j) * 4 + 3)); }
    for (const c of [S.TROTA, S.TROTB, S.DIVE]) expect(seen.has(c)).toBe(true); expect(dent).toBeGreaterThan(0.3); expect(puffs).toBeGreaterThan(0.3);
  });
  it('the fox is orange against the snow, with a white tip to its tail', () => {
    const { n } = mk(12); run(n, 1, 8); const c = slot(n, 0) * 4; const col = n.points.geometry.attributes.color.array; expect(col[c]).toBeGreaterThan(col[c + 2] * 4);
    const t = slot(n, 1) * 4; expect(col[t]).toBeGreaterThan(0.9); expect(col[t + 2]).toBeGreaterThan(0.9);
  });
  it('reduced motion is the fox standing and listening, still, identical at every hour and date; bare draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const s = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(s); expect(n.small27.state.vis[0]).toBe(1); expect(n.small27.state.vis[2]).toBe(0); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small27.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
