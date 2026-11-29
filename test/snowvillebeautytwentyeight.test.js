// Snowville beauty pass 28: a woodpecker drumming on a birch (snowvillesmall28.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall28.js');
const S27 = await import('../src/world/snowvillesmall27.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const D = await import('../src/world/snowvilledetailplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const DT = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? DT(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count - n.small27.count - n.small28.count + n.small28.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 28: the woodpecker on the birch', () => {
  it('it works on a real birch of the plan, in reach of the fox\'s field', () => {
    const b = D.birches()[2]; expect(b.x).toBeCloseTo(S.SMALL28.bx, 2); expect(b.z).toBeCloseTo(S.SMALL28.bz, 2); expect(Math.hypot(b.x - S27.SMALL27.ax, b.z - S27.SMALL27.z)).toBeLessThan(8);
  });
  it('no new object; slots of the one night Points (fewer on lite); three cells after pass 27', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small28.count).toBe(S.small28Count(rung)); expect(S.small28Count(rung)).toBe(3 + (rung === 'lite' ? 2 : 4)); }
    expect(S.PECKA).toBe(S27.CELLS); expect(S.CELLS).toBe(S.WHITE + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall28Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('it fades in, climbs in hitches, drums in three bursts, looks about, flies off and fades; then it begins again', () => {
    const K = S.SMALL28; expect(S.peckerAt(0).a).toBe(0); expect(S.peckerAt(K.gl / 2).a).toBeCloseTo(0.5, 5); expect(S.peckerAt(K.gl + 0.1).x).toBeCloseTo(0, 5);
    expect(S.peckerAt(K.cl).y).toBe(0); expect(S.peckerAt(K.f1 - 0.5).y).toBeCloseTo(K.rs, 2); expect(S.peckerAt(K.cl + 1.0).y).toBeGreaterThan(0); expect(S.peckerAt(K.cl + 1.0).y).toBeLessThan(K.rs);
    for (let i = 0; i < K.rd; i++) { const b = K.f1 + K.gp * i; const seen = new Set(); for (let u = b; u < b + 0.5; u += 0.02) seen.add(S.peckerAt(u).peck); expect(seen.size).toBe(2); expect(S.peckerAt(b - 0.5).peck).toBe(0); }
    expect(S.peckerAt(K.ot + 0.3).x).toBeLessThan(0); expect(S.peckerAt(K.gn).a).toBe(0); expect(S.peckerAt(K.ev - 1).a).toBe(0); expect(S.peckerAt(K.ev + K.cl)).toEqual(S.peckerAt(K.cl));
    const { n } = mk(12); const seen = new Set(); let chip = 0; const g0 = P.snowY(D.birches()[2].x, D.birches()[2].z);
    for (let t = 0; t < K.ev; t += 0.05) { n.step(0.05, t, { x: 0, y: 0, z: 30 }, null); seen.add(Math.abs(A(n, 'aK', slot(n, 0)))); for (let j = 0; j < 4; j++) { chip = Math.max(chip, A(n, 'color', slot(n, 3 + j) * 4 + 3)); if (A(n, 'color', slot(n, 3 + j) * 4 + 3) > 0.01) expect(A(n, 'position', slot(n, 3 + j) * 3 + 1)).toBeGreaterThan(g0 - 0.1); } }
    for (const c of [S.PECKA, S.PECKB]) expect(seen.has(c)).toBe(true); expect(chip).toBeGreaterThan(0.3);
  });
  it('it is black with a red crest and white belly, and sleeps at night', () => {
    const { n } = mk(12); run(n, 8, 9); const col = n.points.geometry.attributes.color.array; const c = slot(n, 0) * 4; expect(col[c]).toBeLessThan(0.1); expect(col[c + 3]).toBeGreaterThan(0.5);
    const w = slot(n, 1) * 4; expect(col[w]).toBeGreaterThan(0.9); const r = slot(n, 2) * 4; expect(col[r]).toBeGreaterThan(col[r + 1] * 4);
    const nt = mk(23); run(nt.n, 8, 9); expect(A(nt.n, 'aS', slot(nt.n, 0))).toBe(0);
  });
  it('reduced motion is the bird clinging, head up, still, identical at every hour and date; bare draws nothing; dispose clears', () => {
    for (const now of [DT(5, 10, 12), DT(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const s = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(s); expect(n.small28.state.vis[0]).toBe(1); expect(n.small28.state.vis[3]).toBe(0); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small28.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
